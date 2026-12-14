import { NextResponse } from "next/server";
import {
  requireAuth,
  updateUser,
  type UserRole,
} from "@backend/application/authService";
import {
  AppError,
  adminApiLimiter,
  withApiHandler,
} from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "users:manage",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
      throw new AppError(400, "ID không hợp lệ", "Mã người dùng phải là số nguyên.");
    }

    const body = await request.json();
    const updated = updateUser(
      numericId,
      {
        displayName:
          typeof body.displayName === "string" ? body.displayName : undefined,
        role: typeof body.role === "string" ? (body.role as UserRole) : undefined,
        isActive:
          typeof body.isActive === "boolean" ? body.isActive : undefined,
        newPassword:
          typeof body.newPassword === "string" && body.newPassword.length > 0
            ? body.newPassword
            : undefined,
      },
      actor,
      apiCtx
    );

    return NextResponse.json({ ok: true, user: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_users" }
);
