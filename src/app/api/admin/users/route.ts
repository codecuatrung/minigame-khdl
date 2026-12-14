import { NextResponse } from "next/server";
import {
  createUser,
  listUsers,
  requireAuth,
  type UserRole,
} from "@/server/application/authService";
import { adminApiLimiter, withApiHandler } from "@/server/infrastructure/http";

export const GET = withApiHandler(
  async (request) => {
    await requireAuth("users:manage", request.headers.get("authorization"));
    return NextResponse.json({ users: listUsers() });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_users" }
);

export const POST = withApiHandler(
  async (request, apiCtx) => {
    const actor = await requireAuth(
      "users:manage",
      request.headers.get("authorization")
    );
    const body = await request.json();
    const user = createUser(
      {
        username: String(body.username || ""),
        displayName: String(body.displayName || ""),
        role: String(body.role || "staff") as UserRole,
        password: String(body.password || ""),
      },
      actor,
      apiCtx
    );
    return NextResponse.json({ ok: true, user }, { status: 201 });
  },
  { noStore: true, rateLimiter: adminApiLimiter, rateLimitScope: "admin_users" }
);
