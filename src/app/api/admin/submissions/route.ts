import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { createAdminSubmission } from "@backend/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const POST = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "submissions:write",
      request.headers.get("authorization")
    );
    const body = await request.json();

    const created = createAdminSubmission(
      {
        playerName: String(body.playerName || ""),
        studentId: String(body.studentId || ""),
        majorSlug: String(body.majorSlug || "data-science"),
        score: Number(body.score ?? 0),
        durationSeconds:
          body.durationSeconds !== undefined ? Number(body.durationSeconds) : 60,
      },
      actor,
      apiCtx
    );

    return NextResponse.json({ ok: true, submission: created }, { status: 201 });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_submissions" }
);
