import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { getRewards } from "@backend/application/quizService";
import { createReward, updateReward } from "@backend/application/redemptionService";
import {
  AppError,
  adminApiLimiter,
  withApiHandler,
} from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("stats:read", request.headers.get("authorization"));
    return NextResponse.json({ rewards: getRewards() });
  },
  { noStore: true }
);

export const POST = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "rewards:write",
      request.headers.get("authorization")
    );
    const body = await request.json();

    const created = createReward(
      {
        id: body.id ? String(body.id) : undefined,
        tierName: String(body.tierName || ""),
        minScore: Number(body.minScore),
        name: String(body.name || ""),
        shortName: String(body.shortName || ""),
        description: body.description !== undefined ? String(body.description) : "",
        emoji: body.emoji ? String(body.emoji) : "🎁",
        stockTotal: Number(body.stockTotal ?? 50),
        stockRemaining:
          body.stockRemaining !== undefined ? Number(body.stockRemaining) : undefined,
      },
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, reward: created }, { status: 201 });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_rewards" }
);

export const PATCH = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "rewards:write",
      request.headers.get("authorization")
    );
    const body = await request.json();
    const id = String(body.id || "").trim();

    if (!id) {
      throw new AppError(400, "Thiếu mã phần quà", "Vui lòng truyền mã mốc quà cần cập nhật.");
    }

    const updated = updateReward(
      id,
      {
        tierName: body.tierName !== undefined ? String(body.tierName) : undefined,
        minScore: body.minScore !== undefined ? Number(body.minScore) : undefined,
        name: body.name !== undefined ? String(body.name) : undefined,
        shortName: body.shortName !== undefined ? String(body.shortName) : undefined,
        description: body.description !== undefined ? String(body.description) : undefined,
        emoji: body.emoji !== undefined ? String(body.emoji) : undefined,
        stockTotal: body.stockTotal !== undefined ? Number(body.stockTotal) : undefined,
        stockRemaining:
          body.stockRemaining !== undefined ? Number(body.stockRemaining) : undefined,
      },
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, reward: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_rewards" }
);
