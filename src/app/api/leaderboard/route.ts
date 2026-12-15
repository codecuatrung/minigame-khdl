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
    return NextResponse.json(getLeaderboard(limit));
  },
  { noStore: true }
);
