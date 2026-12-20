import { NextResponse } from "next/server";
import { createBoothOrder } from "@backend/application/boothService";
import { publicSubmitLimiter, withApiHandler } from "@backend/infrastructure/http";

export const POST = withApiHandler(
  async (request) => {
    const body = await request.json();
    const result = createBoothOrder({
      customerName: body.customerName ? String(body.customerName) : undefined,
      note: body.note ? String(body.note) : undefined,
      items: Array.isArray(body.items) ? body.items : [],
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  },
  { noStore: true, rateLimiter: publicSubmitLimiter, rateLimitScope: "booth_order" }
);
