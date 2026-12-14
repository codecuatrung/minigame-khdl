import { NextResponse } from "next/server";
import { getLeaderboard } from "@backend/application/quizService";
import { withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(async () => {
  return NextResponse.json(getLeaderboard(20));
});
