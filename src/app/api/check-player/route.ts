import { NextResponse } from "next/server";
import { findSubmissionByStudentId } from "@/server/application/quizService";
import { withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(async (request) => {
  const studentId = request.nextUrl.searchParams.get("studentId") || "";
  if (!studentId.trim()) {
    return NextResponse.json({ exists: false });
  }
  const existing = findSubmissionByStudentId(studentId);
  if (!existing) {
    return NextResponse.json({ exists: false });
  }
  return NextResponse.json({
    exists: true,
    code: existing.code,
    playerName: existing.player_name,
    score: existing.score,
    majorSlug: existing.major_slug,
    redeemed: existing.redeemed,
  });
});
