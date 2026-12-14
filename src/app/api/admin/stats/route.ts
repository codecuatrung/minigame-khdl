import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { getAdminStats } from "@backend/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("stats:read", request.headers.get("authorization"));

    const search = request.nextUrl.searchParams.get("search") || undefined;
    const major = request.nextUrl.searchParams.get("major") || undefined;
    const statusParam = request.nextUrl.searchParams.get("status") || "all";
    const status =
      statusParam === "redeemed" || statusParam === "pending"
        ? statusParam
        : "all";

    return NextResponse.json(getAdminStats({ search, major, status }));
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_stats" }
);
