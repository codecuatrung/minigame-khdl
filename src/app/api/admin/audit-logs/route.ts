import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { listAuditLogs } from "@backend/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("audit:read", request.headers.get("authorization"));
    const limit = Number(request.nextUrl.searchParams.get("limit") || 100);
    return NextResponse.json({ logs: listAuditLogs(limit) });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_audit" }
);
