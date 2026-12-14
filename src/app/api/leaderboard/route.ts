import { NextResponse } from "next/server";
import { getLeaderboard } from "@/server/application/quizService";
import { withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(async () => {
  return NextResponse.json(getLeaderboard(20));
});
