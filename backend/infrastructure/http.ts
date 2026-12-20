/**
 * HTTP Middleware & RFC 9457 ProblemDetails helper for Next.js API Route Handlers.
 */
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { APP_CONFIG } from "./config";
import { isCloudSyncEnabled, syncFromCloud, syncToCloud } from "./cloudSync";
import { logEvent } from "./logger";
import { SlidingWindowRateLimiter } from "./security";

const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,64}$/;

export class AppError extends Error {
  public readonly status: number;
  public readonly title: string;
  public readonly extra?: Record<string, unknown>;

  constructor(
    status: number,
    title: string,
    detail: string,
    extra?: Record<string, unknown>
  ) {
    super(detail);
    this.status = status;
    this.title = title;
    this.extra = extra;
  }
}

export function extractRequestId(request: NextRequest): string {
  const incoming = request.headers.get("x-request-id")?.trim();
  if (incoming && SAFE_REQUEST_ID.test(incoming)) {
    return incoming;
  }
  return crypto.randomBytes(6).toString("hex");
}

export function extractClientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function problemResponse(
  status: number,
  title: string,
  detail: string,
  instance: string,
  requestId: string,
  extra?: Record<string, unknown>
): NextResponse {
  const body = {
    type: "about:blank",
    title,
    status,
    detail,
    error: detail, // backwards-compatible field for frontend callers
    instance,
    traceId: requestId,
    ...(extra || {}),
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/problem+json; charset=utf-8",
    "X-Request-Id": requestId,
    "X-Content-Type-Options": "nosniff",
  };
  if (status === 401) {
    headers["WWW-Authenticate"] = "Bearer";
  }
  return NextResponse.json(body, { status, headers });
}

export function applySecurityHeaders(
  response: NextResponse,
  requestId: string,
  durationMs: number,
  noStore = false
): NextResponse {
  response.headers.set("X-Request-Id", requestId);
  response.headers.set("X-Process-Time-Ms", durationMs.toFixed(1));
  response.headers.set("Server-Timing", `app;dur=${durationMs.toFixed(1)}`);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (noStore) {
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export interface ApiContext {
  requestId: string;
  ip: string;
}

export interface HandlerOptions {
  noStore?: boolean;
  rateLimiter?: SlidingWindowRateLimiter;
  rateLimitScope?: string;
}

export function withApiHandler<TContext = unknown>(
  handler: (
    request: NextRequest,
    apiCtx: ApiContext,
    routeCtx: TContext
  ) => Promise<NextResponse>,
  options: HandlerOptions = {}
) {
  return async (
    request: NextRequest,
    routeCtx: TContext
  ): Promise<NextResponse> => {
    const requestId = extractRequestId(request);
    const ip = extractClientIp(request);
    const started = performance.now();
    const pathname = request.nextUrl.pathname;

    if (options.rateLimiter) {
      const bucketKey = `${options.rateLimitScope || pathname}::${ip}`;
      const rl = options.rateLimiter.check(bucketKey);
      if (!rl.allowed) {
        const resp = problemResponse(
          429,
          "Quá nhiều yêu cầu",
          `Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
          pathname,
          requestId,
          { retryAfterSec: rl.retryAfterSec }
        );
        resp.headers.set("Retry-After", String(rl.retryAfterSec));
        return applySecurityHeaders(resp, requestId, performance.now() - started, true);
      }
    }

    try {
      const isMutation = ["POST", "PATCH", "PUT", "DELETE"].includes(request.method);
      const skipSync =
        pathname.startsWith("/api/health/live") ||
        pathname.startsWith("/api/openapi") ||
        pathname.startsWith("/api/v1/meta") ||
        pathname.startsWith("/api/chat");

      if (isCloudSyncEnabled() && !skipSync) {
        await syncFromCloud(isMutation);
      }

      const response = await handler(request, { requestId, ip }, routeCtx);

      if (
        isCloudSyncEnabled() &&
        !skipSync &&
        isMutation &&
        !pathname.startsWith("/api/admin/auth") &&
        response.status >= 200 &&
        response.status < 300
      ) {
        await syncToCloud();
      }

      const durationMs = performance.now() - started;
      applySecurityHeaders(response, requestId, durationMs, options.noStore);
      logEvent(
        durationMs >= APP_CONFIG.slowRequestMs ? "warn" : "info",
        "http_request",
        {
          requestId,
          method: request.method,
          path: pathname,
          status: response.status,
          durationMs: Number(durationMs.toFixed(1)),
          slow: durationMs >= APP_CONFIG.slowRequestMs ? true : undefined,
        }
      );
      return response;
    } catch (err) {
      const durationMs = performance.now() - started;
      if (err instanceof AppError) {
        const resp = problemResponse(
          err.status,
          err.title,
          err.message,
          pathname,
          requestId,
          err.extra
        );
        applySecurityHeaders(resp, requestId, durationMs, true);
        logEvent("warn", "http_app_error", {
          requestId,
          method: request.method,
          path: pathname,
          status: err.status,
          durationMs: Number(durationMs.toFixed(1)),
          detail: err.message,
        });
        return resp;
      }

      logEvent("error", "http_unhandled_error", {
        requestId,
        method: request.method,
        path: pathname,
        status: 500,
        durationMs: Number(durationMs.toFixed(1)),
        error: err instanceof Error ? err.message : String(err),
      });
      const resp = problemResponse(
        500,
        "Lỗi hệ thống nội bộ",
        "Đã có lỗi xảy ra trên máy chủ. Vui lòng thử lại sau.",
        pathname,
        requestId
      );
      return applySecurityHeaders(resp, requestId, durationMs, true);
    }
  };
}

// Shared rate limiters
export const publicSubmitLimiter = new SlidingWindowRateLimiter(30, 60);
export const authRateLimiter = new SlidingWindowRateLimiter(20, 60);
export const adminApiLimiter = new SlidingWindowRateLimiter(120, 60);
