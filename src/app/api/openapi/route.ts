import { NextResponse } from "next/server";
import { APP_CONFIG } from "@backend/infrastructure/config";
import { withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(async () => {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "HUPH Winter Quest API",
      version: APP_CONFIG.version,
      description:
        "Full-stack REST API for HUPH Winter Quest (6 majors, 480 questions, 3 mystery reward tiers, QR redemption, RBAC, Audit Logs, and Health Probes). Error responses conform to RFC 9457 (ProblemDetails).",
    },
    paths: {
      "/api/health/live": {
        get: { summary: "Liveness probe", tags: ["System"] },
      },
      "/api/health/ready": {
        get: { summary: "Readiness probe (DB & migrations)", tags: ["System"] },
      },
      "/api/v1/meta": {
        get: { summary: "System architecture & metadata", tags: ["System"] },
      },
      "/api/majors": {
        get: { summary: "List 6 HUPH majors with play counts", tags: ["Quiz"] },
      },
      "/api/questions": {
        get: { summary: "Get 10 questions for a major", tags: ["Quiz"] },
      },
      "/api/check-player": {
        get: { summary: "Check if student ID / phone already participated", tags: ["Quiz"] },
      },
      "/api/rewards/reveal": {
        post: { summary: "Reveal milestones earned by answers so far", tags: ["Quiz"] },
      },
      "/api/submit": {
        post: { summary: "Submit quiz answers for server-side grading & QR generation", tags: ["Quiz"] },
      },
      "/api/results/{code}": {
        get: { summary: "Get player result, unlocked rewards & redemption status", tags: ["Quiz"] },
      },
      "/api/leaderboard": {
        get: { summary: "Get live top scores leaderboard", tags: ["Quiz"] },
      },
      "/api/chat": {
        post: {
          summary:
            "Hybrid Christmas AI Assistant (rules, 3 mystery reward tiers, live stock, QR status lookup, anti-cheat guardrail, optional Gemini grounding)",
          tags: ["AI Assistant"],
        },
      },
      "/api/admin/auth": {
        get: { summary: "Check current BTC session & permissions", tags: ["Auth"] },
        post: { summary: "Login with username/password (PBKDF2 + JWT HS256)", tags: ["Auth"] },
        delete: { summary: "Logout & revoke refresh token", tags: ["Auth"] },
      },
      "/api/admin/stats": {
        get: { summary: "Get KPIs, major distribution, inventory & submissions", tags: ["Admin"] },
      },
      "/api/admin/redeem": {
        post: { summary: "Atomically redeem gift by QR code or MSV/SĐT", tags: ["Admin"] },
      },
      "/api/admin/rewards": {
        patch: { summary: "Update gift tier inventory stock", tags: ["Admin"] },
      },
      "/api/admin/questions": {
        get: { summary: "List all 480 questions across 6 majors", tags: ["Admin"] },
      },
      "/api/admin/questions/{id}": {
        patch: { summary: "Edit question text, options, correct answer & explanation", tags: ["Admin"] },
      },
      "/api/admin/users": {
        get: { summary: "List RBAC users (admin only)", tags: ["RBAC"] },
        post: { summary: "Create new admin/staff/viewer user", tags: ["RBAC"] },
      },
      "/api/admin/users/{id}": {
        patch: { summary: "Update user role, active status, or reset password", tags: ["RBAC"] },
      },
      "/api/admin/audit-logs": {
        get: { summary: "View system security & operation audit trail", tags: ["Admin"] },
      },
      "/api/admin/backup": {
        get: { summary: "Export full JSON database snapshot backup", tags: ["Admin"] },
      },
    },
  };
  return NextResponse.json(spec);
});
