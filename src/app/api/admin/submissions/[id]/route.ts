import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import {
  deleteAdminSubmission,
  updateAdminSubmission,
} from "@backend/application/redemptionService";
import {
  AppError,
  adminApiLimiter,
  withApiHandler,
} from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "submissions:write",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new AppError(400, "ID không hợp lệ", "Mã lượt chơi phải là số nguyên dương.");
    }
    const body = await request.json();

    const updated = updateAdminSubmission(
      numericId,
      {
        playerName: body.playerName !== undefined ? String(body.playerName) : undefined,
        studentId: body.studentId !== undefined ? String(body.studentId) : undefined,
        majorSlug: body.majorSlug !== undefined ? String(body.majorSlug) : undefined,
        score: body.score !== undefined ? Number(body.score) : undefined,
        durationSeconds:
          body.durationSeconds !== undefined ? Number(body.durationSeconds) : undefined,
      },
      actor,
      apiCtx
    );

    return NextResponse.json({ ok: true, submission: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_submissions" }
);

export const DELETE = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "submissions:write",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new AppError(400, "ID không hợp lệ", "Mã lượt chơi phải là số nguyên dương.");
    }

    const result = deleteAdminSubmission(numericId, actor, apiCtx);
    return NextResponse.json({ ok: true, ...result });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_submissions" }
);
