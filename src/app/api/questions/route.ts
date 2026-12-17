import { NextResponse } from "next/server";
import { getMajorBySlug } from "@database/seeds/majors";
import {
  QUIZ_ROUND_SIZE,
  getRewards,
  getShuffledQuizQuestions,
} from "@backend/application/quizService";
import { AppError, withApiHandler } from "@backend/infrastructure/http";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const majorSlug = request.nextUrl.searchParams.get("major") || "";
  const major = getMajorBySlug(majorSlug);
  if (!major) {
    throw new AppError(404, "Ngành học không tồn tại", `Không tìm thấy ngành '${majorSlug}'.`);
  }

  const countParam = Number(request.nextUrl.searchParams.get("count") || QUIZ_ROUND_SIZE);
  const count = Number.isFinite(countParam) ? countParam : QUIZ_ROUND_SIZE;

  const excludeRaw = request.nextUrl.searchParams.get("exclude") || "";
  const excludeIds = excludeRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 120);

  const drawn = getShuffledQuizQuestions(major.slug, { count, excludeIds });
  const rewards = getRewards().map(({ id, min_score }) => ({ id, min_score }));

  return NextResponse.json(
    {
      major,
      questions: drawn.questions,
      poolSize: drawn.poolSize,
      roundSize: drawn.roundSize,
      shuffled: drawn.shuffled,
      rewards,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
});
