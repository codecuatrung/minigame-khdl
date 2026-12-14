import { NextResponse } from "next/server";
import { MAJORS } from "@/data/majors";
import { getMajorCounts, getRewards } from "@/server/application/quizService";
import { withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(async () => {
  const counts = getMajorCounts();
  const rewards = getRewards();
  const majors = MAJORS.map((m) => ({
    ...m,
    playCount: counts[m.slug] ?? 0,
  }));

  return NextResponse.json({
    majors,
    rewards,
    totalPlays: Object.values(counts).reduce((a, b) => a + b, 0),
  });
});
