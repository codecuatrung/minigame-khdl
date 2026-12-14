import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { updateQuestion } from "@backend/application/quizService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const PATCH = withApiHandler<{ params: Promise<{ id: string }> }>(
  async (request, apiCtx, context) => {
    const actor = await requireAuth(
      "questions:write",
      request.headers.get("authorization")
    );
    const { id } = await context.params;
    const body = await request.json();
    const updated = updateQuestion(
      id,
      {
        question: String(body.question || ""),
        options: Array.isArray(body.options) ? body.options.map(String) : [],
        correctIndex: Number(body.correctIndex),
        explanation: String(body.explanation || ""),
      },
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, question: updated });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_questions" }
);
