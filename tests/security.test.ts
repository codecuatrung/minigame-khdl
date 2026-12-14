import test from "node:test";
import assert from "node:assert/strict";
import {
  LoginThrottle,
  SlidingWindowRateLimiter,
  TokenService,
  hashPassword,
  hashToken,
  validatePasswordStrength,
  verifyPassword,
} from "../src/server/infrastructure/security.ts";

test("PBKDF2-SHA256 password hashing & constant-time verification", () => {
  const encoded = hashPassword("Huph@Noel#2026!", 50_000);
  assert.ok(encoded.startsWith("pbkdf2_sha256$50000$"));
  assert.equal(verifyPassword("Huph@Noel#2026!", encoded), true);
  assert.equal(verifyPassword("WrongPass@123", encoded), false);
  assert.equal(verifyPassword("Huph@Noel#2026!", "invalid$format"), false);
});

test("Password strength validation enforces uppercase, lowercase, digit, symbol, min length 8", () => {
  assert.ok(validatePasswordStrength("short1!"));
  assert.ok(validatePasswordStrength("lowercase123!"));
  assert.ok(validatePasswordStrength("UPPERCASE123!"));
  assert.ok(validatePasswordStrength("NoDigitsHere!"));
  assert.ok(validatePasswordStrength("NoSymbol1234"));
  assert.equal(validatePasswordStrength("Huph@Noel2026"), null);
});

test("JWT HS256 issue, verify, tamper rejection, and refresh token hashing", () => {
  const svc = new TokenService("super-secret-signing-key-2026", 30);
  const { token, expiresAt } = svc.issueAccess("admin", "admin", 1);
  assert.ok(expiresAt > Math.floor(Date.now() / 1000));

  const claims = svc.verifyAccess(token);
  assert.ok(claims);
  assert.equal(claims.sub, "admin");
  assert.equal(claims.role, "admin");
  assert.equal(claims.ver, 1);

  // Tamper signature
  const tampered = token.slice(0, -4) + "AAAA";
  assert.equal(svc.verifyAccess(tampered), null);

  // Wrong secret
  const otherSvc = new TokenService("wrong-secret-key", 30);
  assert.equal(otherSvc.verifyAccess(token), null);

  // Refresh token SHA-256 hash
  const refresh = svc.issueRefresh(7);
  assert.equal(refresh.tokenHash, hashToken(refresh.rawToken));
  assert.notEqual(refresh.tokenHash, refresh.rawToken);
});

test("LoginThrottle locks out after max failures and resets on success", () => {
  const throttle = new LoginThrottle(3, 60);
  assert.equal(throttle.check("admin", "10.0.0.1").allowed, true);

  assert.equal(throttle.recordFailure("admin", "10.0.0.1").locked, false);
  assert.equal(throttle.recordFailure("admin", "10.0.0.1").locked, false);
  assert.equal(throttle.recordFailure("admin", "10.0.0.1").locked, true);

  const blocked = throttle.check("admin", "10.0.0.1");
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);

  // Another IP is unaffected
  assert.equal(throttle.check("admin", "10.0.0.2").allowed, true);

  throttle.reset("admin", "10.0.0.1");
  assert.equal(throttle.check("admin", "10.0.0.1").allowed, true);
});

test("SlidingWindowRateLimiter enforces request cap per window", () => {
  const limiter = new SlidingWindowRateLimiter(3, 60);
  assert.equal(limiter.check("k1").allowed, true);
  assert.equal(limiter.check("k1").allowed, true);
  assert.equal(limiter.check("k1").allowed, true);
  const blocked = limiter.check("k1");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
});
