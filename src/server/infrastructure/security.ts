/**
 * Security core:
 * - PBKDF2-SHA256 password hashing (310,000 iterations + 16-byte salt + constant-time verify)
 * - Password strength validation
 * - JWT HS256 access tokens & SHA-256 hashed refresh tokens
 * - LoginThrottle (brute-force lockout per username+IP)
 * - SlidingWindowRateLimiter (anti-spam per IP+route)
 */
import crypto from "node:crypto";

export const PBKDF2_ITERATIONS = 310_000;
const PBKDF2_KEYLEN = 32;
const MAX_TRACKED_KEYS = 10_000;

function toBase64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(str: string): Buffer {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Mật khẩu phải có tối thiểu 8 ký tự.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Mật khẩu cần có ít nhất 1 chữ cái viết hoa (A-Z).";
  }
  if (!/[a-z]/.test(password)) {
    return "Mật khẩu cần có ít nhất 1 chữ cái viết thường (a-z).";
  }
  if (!/[0-9]/.test(password)) {
    return "Mật khẩu cần có ít nhất 1 chữ số (0-9).";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Mật khẩu cần có ít nhất 1 ký tự đặc biệt (VD: @, #, !, $).";
  }
  return null;
}

export function hashPassword(
  password: string,
  iterations = PBKDF2_ITERATIONS
): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(
    password,
    salt,
    iterations,
    PBKDF2_KEYLEN,
    "sha256"
  );
  return `pbkdf2_sha256$${iterations}$${toBase64Url(salt)}$${toBase64Url(derived)}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  try {
    const parts = encoded.split("$");
    if (parts.length !== 4) return false;
    const [scheme, iterRaw, saltB64, expectedB64] = parts;
    if (scheme !== "pbkdf2_sha256") return false;
    const iterations = Number.parseInt(iterRaw, 10);
    if (!Number.isFinite(iterations) || iterations < 10_000) return false;
    const salt = fromBase64Url(saltB64);
    const expected = fromBase64Url(expectedB64);
    const actual = crypto.pbkdf2Sync(
      password,
      salt,
      iterations,
      expected.length,
      "sha256"
    );
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// Anti-enumeration dummy hash computed once at startup
export const DUMMY_PASSWORD_HASH = hashPassword(
  crypto.randomBytes(18).toString("base64url"),
  100_000
);

export interface JwtClaims {
  sub: string;
  role: "admin" | "staff" | "viewer";
  ver: number;
  iat: number;
  exp: number;
  jti: string;
}

export class TokenService {
  private readonly key: Buffer;
  public readonly accessMinutes: number;

  constructor(secret: string, accessMinutes = 60) {
    this.key = Buffer.from(secret, "utf8");
    this.accessMinutes = accessMinutes;
  }

  issueAccess(
    username: string,
    role: "admin" | "staff" | "viewer",
    version: number
  ): { token: string; expiresAt: number } {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + this.accessMinutes * 60;
    const header = { alg: "HS256", typ: "JWT" };
    const payload: JwtClaims = {
      sub: username,
      role,
      ver: version,
      iat: now,
      exp,
      jti: crypto.randomBytes(8).toString("hex"),
    };
    const signingInput =
      toBase64Url(Buffer.from(JSON.stringify(header))) +
      "." +
      toBase64Url(Buffer.from(JSON.stringify(payload)));
    const sig = crypto
      .createHmac("sha256", this.key)
      .update(signingInput)
      .digest();
    return { token: `${signingInput}.${toBase64Url(sig)}`, expiresAt: exp };
  }

  issueRefresh(days = 7): {
    rawToken: string;
    tokenHash: string;
    expiresAt: number;
  } {
    const rawToken = crypto.randomBytes(48).toString("base64url");
    const expiresAt = Math.floor(Date.now() / 1000) + Math.max(1, days) * 86400;
    return { rawToken, tokenHash: hashToken(rawToken), expiresAt };
  }

  verifyAccess(token: string): JwtClaims | null {
    if (!token || token.length > 4096) return null;
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const [hB64, pB64, sigB64] = parts;
      const expected = crypto
        .createHmac("sha256", this.key)
        .update(`${hB64}.${pB64}`)
        .digest();
      const actual = fromBase64Url(sigB64);
      if (
        actual.length !== expected.length ||
        !crypto.timingSafeEqual(expected, actual)
      ) {
        return null;
      }
      const header = JSON.parse(fromBase64Url(hB64).toString("utf8"));
      if (header?.alg !== "HS256" || header?.typ !== "JWT") return null;
      const claims = JSON.parse(
        fromBase64Url(pB64).toString("utf8")
      ) as Partial<JwtClaims>;
      if (
        typeof claims.sub !== "string" ||
        !claims.sub ||
        typeof claims.ver !== "number" ||
        typeof claims.exp !== "number" ||
        !["admin", "staff", "viewer"].includes(String(claims.role))
      ) {
        return null;
      }
      if (claims.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }
      return claims as JwtClaims;
    } catch {
      return null;
    }
  }
}

export class LoginThrottle {
  private readonly maxFailures: number;
  private readonly lockoutSeconds: number;
  private readonly entries = new Map<
    string,
    { failures: number; lockedUntil: number }
  >();

  constructor(maxFailures = 5, lockoutSeconds = 300) {
    this.maxFailures = maxFailures;
    this.lockoutSeconds = lockoutSeconds;
  }

  private key(username: string, ip: string): string {
    return `${username.trim().toLowerCase()}::${ip}`;
  }

  private prune() {
    if (this.entries.size <= MAX_TRACKED_KEYS) return;
    const now = Date.now();
    for (const [k, v] of this.entries) {
      if (v.lockedUntil < now) this.entries.delete(k);
    }
  }

  check(username: string, ip: string): { allowed: boolean; retryAfterSec: number } {
    const rec = this.entries.get(this.key(username, ip));
    if (!rec) return { allowed: true, retryAfterSec: 0 };
    const now = Date.now();
    if (rec.lockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  recordFailure(username: string, ip: string): { locked: boolean; retryAfterSec: number } {
    this.prune();
    const k = this.key(username, ip);
    const now = Date.now();
    const current = this.entries.get(k) || { failures: 0, lockedUntil: 0 };
    if (current.lockedUntil > 0 && current.lockedUntil <= now) {
      current.failures = 0;
      current.lockedUntil = 0;
    }
    current.failures += 1;
    if (current.failures >= this.maxFailures) {
      current.lockedUntil = now + this.lockoutSeconds * 1000;
      this.entries.set(k, current);
      return { locked: true, retryAfterSec: this.lockoutSeconds };
    }
    this.entries.set(k, current);
    return { locked: false, retryAfterSec: 0 };
  }

  reset(username: string, ip: string): void {
    this.entries.delete(this.key(username, ip));
  }
}

export class SlidingWindowRateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(limit = 60, windowSeconds = 60) {
    this.limit = limit;
    this.windowMs = windowSeconds * 1000;
  }

  check(key: string): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    if (this.buckets.size > MAX_TRACKED_KEYS) {
      this.buckets.clear();
    }
    const timestamps = (this.buckets.get(key) || []).filter((t) => t > cutoff);
    if (timestamps.length >= this.limit) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, timestamps);
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    timestamps.push(now);
    this.buckets.set(key, timestamps);
    return {
      allowed: true,
      remaining: Math.max(0, this.limit - timestamps.length),
      retryAfterSec: 0,
    };
  }
}
