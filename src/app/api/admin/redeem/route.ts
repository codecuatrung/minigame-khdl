import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { redeemGift } from "@backend/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const POST = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "redeem:execute",
      request.headers.get("authorization")
    );

    const body = await request.json();
    const code = String(body.code || "");
    const result = redeemGift(code, actor, apiCtx);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_redeem" }
);
