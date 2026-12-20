import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { getAdminBoothDashboard } from "@backend/application/boothService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("booth:manage", request.headers.get("authorization"));
    const status = request.nextUrl.searchParams.get("status") || "all";
    return NextResponse.json(getAdminBoothDashboard(status));
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_booth" }
);
