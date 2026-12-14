import { NextResponse } from "next/server";
import {
  ROLE_PERMISSIONS,
  authenticateCredentials,
  clearAuthCookies,
  getCurrentSessionUser,
  setAuthCookies,
} from "@/server/application/authService";
import { authRateLimiter, withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    const user = await getCurrentSessionUser(
      request.headers.get("authorization")
    );
    if (!user) {
      return NextResponse.json({ authenticated: false, user: null, permissions: [] });
    }
    return NextResponse.json({
      authenticated: true,
      user,
      permissions: ROLE_PERMISSIONS[user.role],
    });
  },
  { noStore: true }
);

export const POST = withApiHandler(
  async (request, apiCtx) => {
    const body = await request.json();
    const username = String(body.username || "admin");
    const password = String(body.password || "");

    const result = authenticateCredentials(
      username,
      password,
      apiCtx.ip,
      apiCtx.requestId
    );

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto")?.toLowerCase() === "https";
    await setAuthCookies(result.accessToken, result.refreshToken, isHttps);

    return NextResponse.json({
      ok: true,
      authenticated: true,
      user: result.user,
      permissions: ROLE_PERMISSIONS[result.user.role],
      accessToken: result.accessToken,
      expiresAt: result.accessExpiresAt,
    });
  },
  { noStore: true, rateLimiter: authRateLimiter, rateLimitScope: "auth_login" }
);

export const DELETE = withApiHandler(
  async () => {
    await clearAuthCookies();
    return NextResponse.json({ ok: true, authenticated: false });
  },
  { noStore: true }
);
