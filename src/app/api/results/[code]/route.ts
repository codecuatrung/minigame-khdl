import { NextResponse } from "next/server";
import { getMajorBySlug } from "@database/seeds/majors";
import {
  findSubmissionByCode,
  getQuestionsByMajor,
  getRewards,
  resolveEffectiveGift,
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
    const effectiveGift = submission.redeemed && submission.redeemed_reward_label
      ? {
          kind:
            (submission.redeemed_reward_ids?.length ?? 0) >= 2
              ? ("combo" as const)
              : (submission.redeemed_reward_ids?.length ?? 0) === 0
              ? ("stamp" as const)
              : submission.redeemed_reward_ids?.[0] === submission.highest_reward_id
              ? ("exact" as const)
              : ("downgrade" as const),
          deductRewardIds: submission.redeemed_reward_ids ?? [],
          label: submission.redeemed_reward_label,
          shortLabel: submission.redeemed_reward_label,
          emoji:
            (submission.redeemed_reward_ids?.length ?? 0) >= 2
              ? "🎁"
              : (submission.redeemed_reward_ids?.length ?? 0) === 0
              ? "💮"
              : highestReward?.emoji || "🎁",
          fallbackNote: null,
        }
      : resolveEffectiveGift(submission.highest_reward_id, allRewards);

    const questionMap = new Map(
      getQuestionsByMajor(submission.major_slug).map((q) => [q.id, q])
    );
    const reviewItems = submission.answers
      .map((ans) => {
        const q = questionMap.get(ans.questionId);
        if (!q) return null;
        return {
          questionId: ans.questionId,
          question: q.question,
          selectedOption:
            ans.selectedIndex >= 0 && ans.selectedIndex < q.options.length
              ? q.options[ans.selectedIndex]
              : "Hết giờ / Chưa chọn",
          correctOption: q.options[q.correctIndex] ?? "",
          isCorrect: ans.isCorrect,
          explanation: q.explanation,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return NextResponse.json({
      submission,
      major,
      unlockedRewards,
      highestReward,
      effectiveGift,
      tierCount: allRewards.length,
      reviewItems,
    });
  },
  { noStore: true }
);
