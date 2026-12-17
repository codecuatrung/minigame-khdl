import { NextResponse } from "next/server";
import { getLeaderboard } from "@backend/application/quizService";
import { withApiHandler } from "@backend/infrastructure/http";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(
  async (request) => {
    const limitParam = Number(request.nextUrl.searchParams.get("limit") || 20);
    const limit = Number.isFinite(limitParam)
      ? Math.max(1, Math.min(50, Math.floor(limitParam)))
      : 20;
    const { entries, summary } = getLeaderboard(limit);
    return NextResponse.json({
      entries: entries.map(({ id, player_name, major_slug, score, total_questions, duration_seconds }) =>
        ({ id, player_name, major_slug, score, total_questions, duration_seconds })),
      summary,
    });
  },
  { noStore: true }
);
