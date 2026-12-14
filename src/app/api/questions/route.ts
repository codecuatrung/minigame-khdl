import { NextResponse } from "next/server";
import { getMajorBySlug } from "@/data/majors";
import { getQuestionsByMajor, getRewards } from "@/server/application/quizService";
import { AppError, withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(async (request) => {
  const majorSlug = request.nextUrl.searchParams.get("major") || "";
  const major = getMajorBySlug(majorSlug);
  if (!major) {
    throw new AppError(404, "Ngành học không tồn tại", `Không tìm thấy ngành '${majorSlug}'.`);
  }

  const questions = getQuestionsByMajor(major.slug);
  const rewards = getRewards();
  return NextResponse.json({ major, questions, rewards });
});
