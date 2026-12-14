import { NextResponse } from "next/server";
import { requireAuth } from "@/server/application/authService";
import { updateRewardStock } from "@/server/application/redemptionService";
import {
  AppError,
  adminApiLimiter,
  withApiHandler,
} from "@/server/infrastructure/http";

export const PATCH = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "rewards:write",
      request.headers.get("authorization")
    );
    const body = await request.json();
    const id = String(body.id || "").trim();
    const stockTotal = Number(body.stockTotal);
    const stockRemaining = Number(body.stockRemaining);

    if (!id || Number.isNaN(stockTotal) || Number.isNaN(stockRemaining)) {
      throw new AppError(
        400,
        "Dữ liệu tồn kho không hợp lệ",
        "Vui lòng nhập số lượng tổng và số lượng còn lại hợp lệ."
      );
    }

    const updated = updateRewardStock(
      id,
      stockTotal,
      stockRemaining,
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, reward: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_rewards" }
);
