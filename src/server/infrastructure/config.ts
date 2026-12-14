import crypto from "node:crypto";
import path from "node:path";

declare global {
  // eslint-disable-next-line no-var
  var __huphEphemeralSecret: string | undefined;
}

function getOrGenerateSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (!globalThis.__huphEphemeralSecret) {
    // Deterministic fallback per host if ADMIN_PASSWORD is set, otherwise random per process
    const seed = process.env.ADMIN_PASSWORD || "huph-winter-quest-2026-default-secret";
    globalThis.__huphEphemeralSecret = crypto
      .createHash("sha256")
      .update(`huph-jwt-key:${seed}`)
      .digest("hex");
  }
  return globalThis.__huphEphemeralSecret;
}

export const APP_CONFIG = {
  appName: "HUPH Winter Quest",
  version: "2.1.0",
  environment: process.env.APP_ENVIRONMENT || process.env.NODE_ENV || "development",
  get databasePath(): string {
    const configured = process.env.DATABASE_PATH;
    if (configured) {
      return path.isAbsolute(configured)
        ? configured
        : path.join(process.cwd(), configured);
    }
    if (process.env.VERCEL === "1") {
      return "/tmp/huph-christmas.db";
    }
    return path.join(process.cwd(), "data", "huph-christmas.db");
  },
  get authSecret(): string {
    return getOrGenerateSecret();
  },
  accessTokenMinutes: Number(process.env.ACCESS_TOKEN_MINUTES || 60),
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS || 7),
  defaultAdminUser: process.env.ADMIN_USER || "admin",
  defaultAdminPassword: process.env.ADMIN_PASSWORD || "Admin@12345",
  defaultStaffUser: process.env.STAFF_USER || "staff",
  defaultStaffPassword: process.env.STAFF_PASSWORD || "Staff@12345",
  loginMaxFailures: Number(process.env.LOGIN_MAX_FAILURES || 5),
  loginLockoutSeconds: Number(process.env.LOGIN_LOCKOUT_SECONDS || 300),
  slowRequestMs: 2000,
};
