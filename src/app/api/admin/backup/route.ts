import { NextResponse } from "next/server";
import { requireAuth } from "@/server/application/authService";
import { exportBackupSnapshot } from "@/server/application/redemptionService";
import { adminApiLimiter, withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "backup:export",
      request.headers.get("authorization")
    );
    const snapshot = exportBackupSnapshot(actor, apiCtx);
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="huph-winter-quest-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_backup" }
);
