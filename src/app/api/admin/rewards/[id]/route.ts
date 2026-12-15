import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { deleteReward, updateReward } from "@backend/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "rewards:write",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const body = await request.json();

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

export const DELETE = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "rewards:write",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const result = deleteReward(id, actor, apiCtx);
    return NextResponse.json({ ok: true, ...result });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_rewards" }
);
