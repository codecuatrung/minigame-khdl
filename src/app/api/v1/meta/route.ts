import { NextResponse } from "next/server";
import { ROLE_PERMISSIONS } from "@/server/application/authService";
import { APP_CONFIG } from "@/server/infrastructure/config";
import { getDatabaseHealth } from "@/server/infrastructure/database";
import { withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(async () => {
  return NextResponse.json({
    service: APP_CONFIG.appName,
    version: APP_CONFIG.version,
    environment: APP_CONFIG.environment,
    architecture: {
      layers: ["Web/API (RFC 9457)", "Application (RBAC + Quiz + Redemption)", "Infrastructure (SQLite WAL Migrations + PBKDF2/JWT HS256 + JSON Logger)"],
      security: {
        passwordHashing: "PBKDF2-SHA256 (310,000 iterations)",
        tokens: "JWT HS256 + SHA-256 Refresh Token Rotation",
        bruteForceProtection: true,
        rateLimiting: true,
        auditTrail: true,
      },
      roles: ROLE_PERMISSIONS,
    },
    endpoints: {
      liveness: "/api/health/live",
      readiness: "/api/health/ready",
      openApi: "/api/openapi",
    },
    database: getDatabaseHealth(),
  });
});
