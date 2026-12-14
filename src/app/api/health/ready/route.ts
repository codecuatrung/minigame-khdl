import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/server/infrastructure/config";
import { getDatabaseHealth } from "@/server/infrastructure/database";
import { withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(
  async () => {
    const db = getDatabaseHealth();
    const ready =
      db.status === "ok" &&
      db.counts.questions >= 60 &&
      db.counts.rewards >= 4;

    return NextResponse.json(
      {
        status: ready ? "ready" : "degraded",
        service: APP_CONFIG.appName,
        version: APP_CONFIG.version,
        environment: APP_CONFIG.environment,
        database: db,
        timestamp: new Date().toISOString(),
      },
      { status: ready ? 200 : 503 }
    );
  },
  { noStore: true }
);
