import { NextResponse } from "next/server";
import { getMajorBySlug } from "@database/seeds/majors";
import {
  findSubmissionByCode,
  getRewards,
  restoreSubmissionFromReceipt,
} from "@backend/application/quizService";
import { AppError, withApiHandler } from "@backend/infrastructure/http";

export const dynamic = "force-dynamic";

export const GET = withApiHandler<{ params: Promise<{ code: string }> }>(
  async (request, _apiCtx, context) => {
    const { code } = await context.params;
    const receipt = request.nextUrl.searchParams.get("receipt") || "";
    const submission =
      findSubmissionByCode(code) ??
      (receipt ? restoreSubmissionFromReceipt(code, receipt) : null);
    if (!submission) {
      throw new AppError(404, "Không tìm thấy kết quả", `Mã QR '${code}' không tồn tại.`);
    }

    const major = getMajorBySlug(submission.major_slug) ?? null;
    const allRewards = getRewards();
    const unlockedRewards = allRewards.filter((r) =>
      submission.unlocked_rewards.includes(r.id)
    );
    const highestReward =
      allRewards.find((r) => r.id === submission.highest_reward_id) ?? null;

    return NextResponse.json({
      submission,
      major,
      unlockedRewards,
      highestReward,
      tierCount: allRewards.length,
    });
  },
  { noStore: true }
);
