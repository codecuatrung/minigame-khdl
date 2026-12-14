import { NextResponse } from "next/server";
import { requireAuth } from "@backend/application/authService";
import { getQuestionsByMajor } from "@backend/application/quizService";
import { adminApiLimiter, withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("stats:read", request.headers.get("authorization"));
    const major = request.nextUrl.searchParams.get("major") || "all";
    const questions = getQuestionsByMajor(major);
    return NextResponse.json({ questions });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_questions" }
);
