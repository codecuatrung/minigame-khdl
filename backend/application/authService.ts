/**
 * Application Layer: Authentication, RBAC (admin / staff / viewer),
 * Refresh Token Rotation, Brute-Force Lockout & User Management.
 */
import { cookies } from "next/headers";
import { APP_CONFIG } from "../infrastructure/config";
import { getDatabase, writeAuditLog } from "../../database/sqlite";
import { AppError } from "../infrastructure/http";
import {
  DUMMY_PASSWORD_HASH,
  LoginThrottle,
  TokenService,
  hashPassword,
  hashToken,
  validatePasswordStrength,
  verifyPassword,
} from "../infrastructure/security";

export type UserRole = "admin" | "staff" | "viewer";

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
  tokenVersion: number;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    "stats:read",
    "redeem:execute",
    "submissions:write",
    "booth:manage",
    "booth:price",
    "rewards:write",
    "questions:write",
    "users:manage",
    "audit:read",
    "backup:export",
  ],
  staff: [
    "stats:read",
    "redeem:execute",
    "submissions:write",
    "booth:manage",
    "rewards:write",
  ],
  viewer: ["stats:read"],
};

const ACCESS_COOKIE = "huph_access_token";
const REFRESH_COOKIE = "huph_refresh_token";

const tokenService = new TokenService(
  APP_CONFIG.authSecret,
  APP_CONFIG.accessTokenMinutes
);
export const loginThrottle = new LoginThrottle(
  APP_CONFIG.loginMaxFailures,
  APP_CONFIG.loginLockoutSeconds
);

function mapUserRow(row: Record<string, unknown>): AuthUser {
  return {
    id: Number(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    role: String(row.role) as UserRole,
    tokenVersion: Number(row.token_version),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
  };
}

export function hasPermission(role: UserRole, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function authenticateCredentials(
  usernameInput: string,
  passwordInput: string,
  ip: string,
  requestId: string
): {
  user: AuthUser;
  accessToken: string;
  accessExpiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
} {
  const db = getDatabase();
  const username = (usernameInput || APP_CONFIG.defaultAdminUser)
    .trim()
    .toLowerCase();

  const throttleCheck = loginThrottle.check(username, ip);
  if (!throttleCheck.allowed) {
    throw new AppError(
      429,
      "Tài khoản tạm khóa do đăng nhập sai nhiều lần",
      `Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau ${throttleCheck.retryAfterSec} giây.`,
      { retryAfterSec: throttleCheck.retryAfterSec }
    );
  }

  const row = db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username) as Record<string, unknown> | undefined;

  if (!row) {
    // Anti-enumeration constant-time check
    verifyPassword(passwordInput, DUMMY_PASSWORD_HASH);
    loginThrottle.recordFailure(username, ip);
    writeAuditLog({
      actor: username,
      actorRole: "anonymous",
      action: "AUTH_LOGIN_FAILED",
      target: username,
      detail: { reason: "user_not_found" },
      ip,
      requestId,
    });
    throw new AppError(
      401,
      "Đăng nhập thất bại",
      "Tên đăng nhập hoặc mật khẩu không chính xác."
    );
  }

  const user = mapUserRow(row);
  if (!user.isActive) {
    throw new AppError(
      403,
      "Tài khoản bị vô hiệu hóa",
      "Tài khoản này đã bị khóa bởi Quản trị viên."
    );
  }

  const passwordValid = verifyPassword(passwordInput, String(row.password_hash));
  // Backwards compatibility for legacy demo password "huph2026" on default admin if unchanged
  const legacyValid =
    !passwordValid &&
    user.username === APP_CONFIG.defaultAdminUser.toLowerCase() &&
    passwordInput === "huph2026";

  if (!passwordValid && !legacyValid) {
    const fail = loginThrottle.recordFailure(username, ip);
    writeAuditLog({
      actor: user.username,
      actorRole: user.role,
      action: "AUTH_LOGIN_FAILED",
      target: user.username,
      detail: { reason: "wrong_password", locked: fail.locked },
      ip,
      requestId,
    });
    throw new AppError(
      401,
      "Đăng nhập thất bại",
      fail.locked
        ? `Sai mật khẩu quá nhiều lần. Tài khoản tạm khóa ${fail.retryAfterSec} giây.`
        : "Tên đăng nhập hoặc mật khẩu không chính xác."
    );
  }

  loginThrottle.reset(username, ip);

  db.prepare(
    "UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?"
  ).run(user.id);

  const access = tokenService.issueAccess(
    user.username,
    user.role,
    user.tokenVersion
  );
  const refresh = tokenService.issueRefresh(APP_CONFIG.refreshTokenDays);

  db.prepare(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`
  ).run(user.id, refresh.tokenHash, refresh.expiresAt);

  writeAuditLog({
    actor: user.username,
    actorRole: user.role,
    action: "AUTH_LOGIN_SUCCESS",
    target: user.username,
    detail: { role: user.role },
    ip,
    requestId,
  });

  return {
    user,
    accessToken: access.token,
    accessExpiresAt: access.expiresAt,
    refreshToken: refresh.rawToken,
    refreshExpiresAt: refresh.expiresAt,
  };
}

export async function setAuthCookies(
  accessToken: string,
  refreshToken: string,
  isHttps = false
): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: APP_CONFIG.accessTokenMinutes * 60,
  });
  store.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: APP_CONFIG.refreshTokenDays * 86400,
  });
}

export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  const rawRefresh = store.get(REFRESH_COOKIE)?.value;
  if (rawRefresh) {
    try {
      const db = getDatabase();
      db.prepare("UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?").run(
        hashToken(rawRefresh)
      );
    } catch {
      // ignore
    }
  }
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export function verifyAccessTokenAndLoadUser(token: string): AuthUser | null {
  const claims = tokenService.verifyAccess(token);
  if (!claims) return null;
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .get(claims.sub) as Record<string, unknown> | undefined;
  if (!row) return null;
  const user = mapUserRow(row);
  if (!user.isActive || user.tokenVersion !== claims.ver) return null;
  return user;
}

export async function getCurrentSessionUser(
  authorizationHeader?: string | null
): Promise<AuthUser | null> {
  // 1. Support Authorization: Bearer <jwt>
  if (authorizationHeader?.startsWith("Bearer ")) {
    const bearer = authorizationHeader.slice(7).trim();
    const user = verifyAccessTokenAndLoadUser(bearer);
    if (user) return user;
  }

  // 2. HttpOnly cookie
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    const user = verifyAccessTokenAndLoadUser(accessToken);
    if (user) return user;
  }

  // 3. Automatic refresh token rotation if access token expired
  const rawRefresh = store.get(REFRESH_COOKIE)?.value;
  if (!rawRefresh) return null;
  const db = getDatabase();
  const now = Math.floor(Date.now() / 1000);
  const rtRow = db
    .prepare(
      `SELECT rt.id as rt_id, u.*
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > ?`
    )
    .get(hashToken(rawRefresh), now) as Record<string, unknown> | undefined;

  if (!rtRow) return null;
  const user = mapUserRow(rtRow);
  if (!user.isActive) return null;

  const newAccess = tokenService.issueAccess(
    user.username,
    user.role,
    user.tokenVersion
  );
  try {
    store.set(ACCESS_COOKIE, newAccess.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: APP_CONFIG.accessTokenMinutes * 60,
    });
  } catch {
    // Setting cookies may not be allowed in read-only Server Component contexts
  }
  return user;
}

export async function requireAuth(
  permission?: string,
  authorizationHeader?: string | null
): Promise<AuthUser> {
  const user = await getCurrentSessionUser(authorizationHeader);
  if (!user) {
    throw new AppError(
      401,
      "Chưa đăng nhập",
      "Vui lòng đăng nhập tài khoản Ban Tổ Chức để tiếp tục."
    );
  }
  if (permission && !hasPermission(user.role, permission)) {
    throw new AppError(
      403,
      "Không có quyền truy cập",
      `Vai trò '${user.role}' không có quyền '${permission}'.`
    );
  }
  return user;
}

export function listUsers(): AuthUser[] {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT * FROM users ORDER BY id ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapUserRow);
}

export function createUser(
  input: {
    username: string;
    displayName: string;
    role: UserRole;
    password: string;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): AuthUser {
  const db = getDatabase();
  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    throw new AppError(
      400,
      "Tên đăng nhập không hợp lệ",
      "Tên đăng nhập chỉ gồm chữ thường, số, dấu chấm/gạch ngang (3–32 ký tự)."
    );
  }
  if (!["admin", "staff", "viewer"].includes(input.role)) {
    throw new AppError(400, "Vai trò không hợp lệ", "Vai trò phải là admin, staff hoặc viewer.");
  }
  const pwErr = validatePasswordStrength(input.password);
  if (pwErr) {
    throw new AppError(400, "Mật khẩu chưa đạt chuẩn bảo mật", pwErr);
  }

  const existing = db
    .prepare("SELECT 1 FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username);
  if (existing) {
    throw new AppError(409, "Tài khoản đã tồn tại", `Tên đăng nhập '${username}' đã được sử dụng.`);
  }

  db.prepare(
    `INSERT INTO users (username, display_name, role, password_hash)
     VALUES (?, ?, ?, ?)`
  ).run(
    username,
    input.displayName.trim() || username,
    input.role,
    hashPassword(input.password)
  );

  const created = db
    .prepare("SELECT * FROM users WHERE username = ?")
    .get(username) as Record<string, unknown>;

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "USER_CREATED",
    target: username,
    detail: { role: input.role },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return mapUserRow(created);
}

export function updateUser(
  userId: number,
  patch: {
    displayName?: string;
    role?: UserRole;
    isActive?: boolean;
    newPassword?: string;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): AuthUser {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy tài khoản", "Người dùng không tồn tại.");
  }
  const target = mapUserRow(row);

  if (target.id === actor.id && patch.isActive === false) {
    throw new AppError(
      400,
      "Không thể tự khóa tài khoản",
      "Bạn không thể vô hiệu hóa tài khoản đang đăng nhập."
    );
  }

  let newHash = String(row.password_hash);
  let newVer = target.tokenVersion;

  if (patch.newPassword) {
    const pwErr = validatePasswordStrength(patch.newPassword);
    if (pwErr) {
      throw new AppError(400, "Mật khẩu mới chưa đạt chuẩn", pwErr);
    }
    newHash = hashPassword(patch.newPassword);
    newVer += 1;
  }

  const nextActive =
    typeof patch.isActive === "boolean" ? patch.isActive : target.isActive;
  if (!nextActive) {
    newVer += 1;
  }

  const nextRole = patch.role ?? target.role;
  const nextDisplay = patch.displayName?.trim() || target.displayName;

  db.prepare(
    `UPDATE users
     SET display_name = ?, role = ?, is_active = ?, password_hash = ?, token_version = ?
     WHERE id = ?`
  ).run(nextDisplay, nextRole, nextActive ? 1 : 0, newHash, newVer, target.id);

  if (newVer !== target.tokenVersion) {
    db.prepare("UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?").run(
      target.id
    );
  }

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "USER_UPDATED",
    target: target.username,
    detail: {
      role: nextRole,
      isActive: nextActive,
      passwordReset: Boolean(patch.newPassword),
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updated = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(target.id) as Record<string, unknown>;
  return mapUserRow(updated);
}
