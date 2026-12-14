/**
 * Application Layer: Atomic Gift Redemption, Inventory Stock Management,
 * Event Analytics, Audit Logs & Full JSON Backup Snapshot.
 */
import { getDatabase, writeAuditLog } from "../infrastructure/database";
import { AppError } from "../infrastructure/http";
import type { AuthUser } from "./authService";
import {
  type RewardDTO,
  type SubmissionDTO,
  findSubmissionByCode,
  findSubmissionByStudentId,
  getMajorCounts,
  getQuestionsByMajor,
  getRewards,
  mapSubmissionRow,
} from "./quizService";

export interface AuditLogDTO {
  id: number;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  detail: Record<string, unknown>;
  ip: string;
  requestId: string;
  createdAt: string;
}

export function redeemGift(
  codeOrStudentId: string,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): {
  ok: boolean;
  message: string;
  submission?: SubmissionDTO;
} {
  const trimmed = codeOrStudentId.trim();
  if (!trimmed) {
    throw new AppError(
      400,
      "Thiếu mã tra cứu",
      "Vui lòng nhập Mã QR hoặc MSV/SĐT cần trao quà."
    );
  }

  const submission =
    findSubmissionByCode(trimmed) ?? findSubmissionByStudentId(trimmed);

  if (!submission) {
    return {
      ok: false,
      message: "Không tìm thấy Mã QR hoặc MSV/SĐT trong hệ thống.",
    };
  }

  if (submission.redeemed) {
    return {
      ok: false,
      message: `Mã ${submission.code} đã được trao quà trước đó bởi ${submission.redeemed_by || "BTC"} lúc ${submission.redeemed_at}.`,
      submission,
    };
  }

  if (!submission.highest_reward_id) {
    return {
      ok: false,
      message: `Người chơi đạt ${submission.score}/${submission.total_questions} điểm (chưa đạt mốc quà tối thiểu 4/10).`,
      submission,
    };
  }

  const db = getDatabase();
  db.exec("BEGIN");
  try {
    const reward = db
      .prepare("SELECT * FROM rewards WHERE id = ?")
      .get(submission.highest_reward_id) as RewardDTO | undefined;

    if (reward && reward.stock_remaining > 0) {
      db.prepare(
        "UPDATE rewards SET stock_remaining = stock_remaining - 1 WHERE id = ? AND stock_remaining > 0"
      ).run(reward.id);
    }

    db.prepare(
      `UPDATE submissions
       SET redeemed = 1, redeemed_at = datetime('now', 'localtime'), redeemed_by = ?
       WHERE id = ?`
    ).run(actor.username, submission.id);

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "GIFT_REDEEMED",
    target: submission.code,
    detail: {
      playerName: submission.player_name,
      studentId: submission.student_id,
      rewardId: submission.highest_reward_id,
      score: submission.score,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updated = findSubmissionByCode(submission.code)!;
  return {
    ok: true,
    message: `Đã xác nhận trao quà (${updated.highest_reward_id}) thành công cho ${updated.player_name} (${updated.code})!`,
    submission: updated,
  };
}

export function updateRewardStock(
  id: string,
  stockTotal: number,
  stockRemaining: number,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): RewardDTO {
  const db = getDatabase();
  const existing = db
    .prepare("SELECT * FROM rewards WHERE id = ?")
    .get(id) as RewardDTO | undefined;
  if (!existing) {
    throw new AppError(404, "Không tìm thấy mốc quà", `Mốc quà '${id}' không tồn tại.`);
  }

  const safeTotal = Math.max(0, Math.floor(stockTotal));
  const safeRemaining = Math.max(0, Math.min(safeTotal, Math.floor(stockRemaining)));

  db.prepare(
    "UPDATE rewards SET stock_total = ?, stock_remaining = ? WHERE id = ?"
  ).run(safeTotal, safeRemaining, id);

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "REWARD_STOCK_UPDATED",
    target: id,
    detail: {
      before: { total: existing.stock_total, remaining: existing.stock_remaining },
      after: { total: safeTotal, remaining: safeRemaining },
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return db.prepare("SELECT * FROM rewards WHERE id = ?").get(id) as unknown as RewardDTO;
}

export function getAdminStats(filters?: {
  search?: string;
  major?: string;
  status?: "all" | "redeemed" | "pending";
}) {
  const db = getDatabase();

  const summary = db
    .prepare(
      `SELECT COUNT(*) as total_players,
              COALESCE(AVG(score), 0) as avg_score,
              SUM(CASE WHEN redeemed = 1 THEN 1 ELSE 0 END) as redeemed_count,
              SUM(CASE WHEN highest_reward_id IS NOT NULL THEN 1 ELSE 0 END) as eligible_count,
              SUM(CASE WHEN score = 10 THEN 1 ELSE 0 END) as perfect_count
       FROM submissions`
    )
    .get() as {
    total_players: number;
    avg_score: number;
    redeemed_count: number;
    eligible_count: number;
    perfect_count: number;
  };

  const whereParts: string[] = [];
  const params: Array<string | number> = [];

  if (filters?.major && filters.major !== "all") {
    whereParts.push("major_slug = ?");
    params.push(filters.major);
  }
  if (filters?.status === "redeemed") {
    whereParts.push("redeemed = 1");
  } else if (filters?.status === "pending") {
    whereParts.push("redeemed = 0");
  }
  if (filters?.search && filters.search.trim()) {
    const like = `%${filters.search.trim()}%`;
    whereParts.push(
      "(player_name LIKE ? OR student_id LIKE ? OR code LIKE ?)"
    );
    params.push(like, like, like);
  }

  const whereSql =
    whereParts.length > 0 ? `WHERE ${whereParts.join(" AND ")}` : "";

  const rawRows = db
    .prepare(
      `SELECT * FROM submissions ${whereSql} ORDER BY created_at DESC LIMIT 300`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return {
    summary: {
      totalPlayers: Number(summary.total_players || 0),
      avgScore: Number(Number(summary.avg_score || 0).toFixed(1)),
      redeemedCount: Number(summary.redeemed_count || 0),
      eligibleCount: Number(summary.eligible_count || 0),
      perfectCount: Number(summary.perfect_count || 0),
    },
    majorCounts: getMajorCounts(),
    rewards: getRewards(),
    submissions: rawRows.map(mapSubmissionRow),
  };
}

export function listAuditLogs(limit = 100): AuditLogDTO[] {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?")
    .all(Math.min(500, Math.max(1, limit))) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    actor: String(r.actor),
    actorRole: String(r.actor_role),
    action: String(r.action),
    target: String(r.target),
    detail: JSON.parse(String(r.detail_json || "{}")),
    ip: String(r.ip),
    requestId: String(r.request_id),
    createdAt: String(r.created_at),
  }));
}

export function exportBackupSnapshot(
  actor: AuthUser,
  meta: { ip: string; requestId: string }
) {
  const db = getDatabase();
  const submissions = (
    db.prepare("SELECT * FROM submissions ORDER BY id DESC").all() as Array<
      Record<string, unknown>
    >
  ).map(mapSubmissionRow);

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "SYSTEM_BACKUP_EXPORTED",
    target: "database",
    detail: { submissionsCount: submissions.length },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return {
    exportedAt: new Date().toISOString(),
    exportedBy: actor.username,
    version: "2.1.0",
    rewards: getRewards(),
    questions: getQuestionsByMajor("all"),
    submissions,
    auditLogs: listAuditLogs(500),
  };
}
