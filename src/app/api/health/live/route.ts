import { NextResponse } from "next/server";
import { APP_CONFIG } from "@backend/infrastructure/config";
import { withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async () => {
    return NextResponse.json({
      status: "live",
      service: APP_CONFIG.appName,
      version: APP_CONFIG.version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  },
  { noStore: true }
);
