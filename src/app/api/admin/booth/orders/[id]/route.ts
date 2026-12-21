import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import {
  deleteBoothOrder,
  updateBoothOrderStatus,
  type BoothOrderStatus,
} from "@backend/application/boothService";
import {
  AppError,
  adminApiLimiter,
  withApiHandler,
} from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "booth:manage",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new AppError(400, "ID không hợp lệ", "Mã đơn hàng phải là số nguyên dương.");
    }
    const body = await request.json();
    const status = String(body.status || "") as BoothOrderStatus;
    if (!["pending", "completed", "cancelled"].includes(status)) {
      throw new AppError(400, "Trạng thái không hợp lệ", "Chỉ hỗ trợ pending, completed hoặc cancelled.");
    }

    const result = updateBoothOrderStatus(numericId, status, actor, apiCtx);
    return NextResponse.json({ ok: true, ...result });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_booth" }
);

export const DELETE = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "booth:manage",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new AppError(400, "ID không hợp lệ", "Mã đơn hàng phải là số nguyên dương.");
    }
    const result = deleteBoothOrder(numericId, actor, apiCtx);
    return NextResponse.json({ ok: true, ...result });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_booth" }
);
