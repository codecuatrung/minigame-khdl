import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { updateBoothProductStock } from "@backend/application/boothService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "booth:manage",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const body = await request.json();

    const updated = updateBoothProductStock(
      id,
      {
        price: body.price !== undefined ? Number(body.price) : undefined,
        stockTotal: body.stockTotal !== undefined ? Number(body.stockTotal) : undefined,
        stockRemaining:
          body.stockRemaining !== undefined ? Number(body.stockRemaining) : undefined,
      },
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, product: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_booth" }
);
