import { NextResponse } from "next/server";
import { MAJORS } from "@database/seeds/majors";
import { getMajorCounts } from "@backend/application/quizService";
import { withApiHandler } from "@backend/infrastructure/http";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(
  async () => {
    const counts = getMajorCounts();
    const majors = MAJORS.map((m) => ({
      ...m,
      playCount: counts[m.slug] ?? 0,
    }));

    return NextResponse.json({
      majors,
      totalPlays: Object.values(counts).reduce((a, b) => a + b, 0),
    });
  },
  { noStore: true }
);
