import { NextResponse } from "next/server";
import { createSignedReceipt, submitQuiz } from "@backend/application/quizService";
import {
  publicSubmitLimiter,
  withApiHandler,
} from "@backend/infrastructure/http";

export const POST = withApiHandler(
  async (request) => {
    const body = await request.json();
    const result = submitQuiz({
      playerName: String(body.playerName || ""),
      studentId: String(body.studentId || ""),
      majorSlug: String(body.majorSlug || ""),
      answers: Array.isArray(body.answers) ? body.answers : [],
      durationSeconds: Number(body.durationSeconds || 0),
    });

    return NextResponse.json(
      {
        code: result.submission.code,
        receipt: createSignedReceipt(result.submission),
        submission: result.submission,
        alreadyPlayed: result.alreadyPlayed,
        rewardStockWarning: result.rewardStockWarning,
      },
      { status: result.alreadyPlayed ? 200 : 201 }
    );
  },
  { noStore: true, rateLimiter: publicSubmitLimiter, rateLimitScope: "submit" }
);
