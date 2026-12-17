import { NextResponse } from "next/server";
import { getMajorBySlug } from "@database/seeds/majors";
import { gradeQuizAnswers, QUIZ_ROUND_SIZE } from "@backend/application/quizService";
import { AppError, withApiHandler } from "@backend/infrastructure/http";

export const POST = withApiHandler(
  async (request) => {
    const { majorSlug, answers } = await request.json();
    if (!getMajorBySlug(majorSlug) || !Array.isArray(answers) || answers.length > QUIZ_ROUND_SIZE) {
      throw new AppError(400, "Lượt chơi không hợp lệ", "Vui lòng kiểm tra ngành và câu trả lời.");
    }
    const { unlocked } = gradeQuizAnswers(majorSlug, answers);
    return NextResponse.json({ unlocked });
  },
  { noStore: true }
);
