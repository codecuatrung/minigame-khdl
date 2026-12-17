/**
 * Application Layer: Atomic Gift Redemption, Inventory Stock Management,
 * Event Analytics, Audit Logs & Full JSON Backup Snapshot.
 */
import { getDatabase, writeAuditLog } from "../../database/sqlite";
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
      message: `Người chơi đạt ${submission.score}/${submission.total_questions} điểm, chưa đạt mốc quà.`,
      submission,
    };
  }

  const db = getDatabase();
  db.exec("BEGIN IMMEDIATE");
  try {
    const claimed = db.prepare(
      `UPDATE submissions
       SET redeemed = 1, redeemed_at = datetime('now', 'localtime'), redeemed_by = ?
       WHERE id = ? AND redeemed = 0`
    ).run(actor.username, submission.id);
    if (!claimed.changes) {
      db.exec("ROLLBACK");
      return { ok: false, message: "Mã này đã được đổi quà.", submission: findSubmissionByCode(submission.code)! };
    }

    const deducted = db.prepare(
      "UPDATE rewards SET stock_remaining = stock_remaining - 1 WHERE id = ? AND stock_remaining > 0"
    ).run(submission.highest_reward_id);
    if (!deducted.changes) {
      db.exec("ROLLBACK");
      return { ok: false, message: "Quà ở mốc này đã hết. Mã vẫn chưa được đổi.", submission };
    }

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

export function createReward(
  input: {
    id?: string;
    tierName: string;
    minScore: number;
    name: string;
    shortName: string;
    description?: string;
    emoji?: string;
    stockTotal: number;
    stockRemaining?: number;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): RewardDTO {
  const db = getDatabase();
  const tierName = input.tierName.trim();
  const name = input.name.trim();
  const shortName = input.shortName.trim() || name.slice(0, 32);
  const description = (input.description || "").trim() || name;
  const emoji = (input.emoji || "🎁").trim().slice(0, 8) || "🎁";
  const minScore = Math.max(1, Math.min(10, Math.floor(Number(input.minScore))));
  const stockTotal = Math.max(0, Math.floor(Number(input.stockTotal)));
  const stockRemaining = Math.max(
    0,
    Math.min(
      stockTotal,
      Math.floor(
        input.stockRemaining !== undefined ? Number(input.stockRemaining) : stockTotal
      )
    )
  );

  if (tierName.length < 2 || name.length < 2) {
    throw new AppError(
      400,
      "Thông tin phần quà chưa đầy đủ",
      "Vui lòng nhập Tên mốc quà và Tên phần quà (tối thiểu 2 ký tự)."
    );
  }

  let rewardId = (input.id || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!rewardId) {
    const existingIds = new Set(
      (
        db.prepare("SELECT id FROM rewards").all() as Array<{ id: string }>
      ).map((r) => r.id.toUpperCase())
    );
    let n = 1;
    while (existingIds.has(`R${n}`)) n++;
    rewardId = `R${n}`;
  } else {
    const exists = db.prepare("SELECT 1 FROM rewards WHERE id = ?").get(rewardId);
    if (exists) {
      throw new AppError(
        409,
        "Mã phần quà đã tồn tại",
        `Mã '${rewardId}' đã có trong hệ thống. Hãy chọn mã khác hoặc để trống để tự sinh.`
      );
    }
  }

  db.prepare(
    `INSERT INTO rewards (id, tier_name, min_score, name, short_name, description, emoji, stock_total, stock_remaining)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    rewardId,
    tierName,
    minScore,
    name,
    shortName,
    description,
    emoji,
    stockTotal,
    stockRemaining
  );

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "REWARD_CREATED",
    target: rewardId,
    detail: { tierName, minScore, shortName, stockTotal, stockRemaining },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return db.prepare("SELECT * FROM rewards WHERE id = ?").get(rewardId) as unknown as RewardDTO;
}

export function updateReward(
  id: string,
  patch: {
    tierName?: string;
    minScore?: number;
    name?: string;
    shortName?: string;
    description?: string;
    emoji?: string;
    stockTotal?: number;
    stockRemaining?: number;
  },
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

  const nextTierName =
    patch.tierName !== undefined ? patch.tierName.trim() : existing.tier_name;
  const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
  const nextShortName =
    patch.shortName !== undefined ? patch.shortName.trim() : existing.short_name;
  const nextDesc =
    patch.description !== undefined ? patch.description.trim() : existing.description;
  const nextEmoji =
    patch.emoji !== undefined ? patch.emoji.trim().slice(0, 8) || "🎁" : existing.emoji;
  const nextMinScore =
    patch.minScore !== undefined
      ? Math.max(1, Math.min(10, Math.floor(Number(patch.minScore))))
      : existing.min_score;
  const safeTotal =
    patch.stockTotal !== undefined
      ? Math.max(0, Math.floor(Number(patch.stockTotal)))
      : existing.stock_total;
  const rawRemaining =
    patch.stockRemaining !== undefined
      ? Math.floor(Number(patch.stockRemaining))
      : existing.stock_remaining;
  const safeRemaining = Math.max(0, Math.min(safeTotal, rawRemaining));

  if (nextTierName.length < 2 || nextName.length < 2 || nextShortName.length < 1) {
    throw new AppError(
      400,
      "Dữ liệu phần quà không hợp lệ",
      "Tên mốc quà, tên ngắn và tên phần quà không được để trống."
    );
  }

  db.prepare(
    `UPDATE rewards
     SET tier_name = ?, min_score = ?, name = ?, short_name = ?, description = ?, emoji = ?, stock_total = ?, stock_remaining = ?
     WHERE id = ?`
  ).run(
    nextTierName,
    nextMinScore,
    nextName,
    nextShortName,
    nextDesc,
    nextEmoji,
    safeTotal,
    safeRemaining,
    id
  );

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "REWARD_STOCK_UPDATED",
    target: id,
    detail: {
      before: {
        tierName: existing.tier_name,
        minScore: existing.min_score,
        shortName: existing.short_name,
        total: existing.stock_total,
        remaining: existing.stock_remaining,
      },
      after: {
        tierName: nextTierName,
        minScore: nextMinScore,
        shortName: nextShortName,
        total: safeTotal,
        remaining: safeRemaining,
      },
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return db.prepare("SELECT * FROM rewards WHERE id = ?").get(id) as unknown as RewardDTO;
}

export function updateRewardStock(
  id: string,
  stockTotal: number,
  stockRemaining: number,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): RewardDTO {
  return updateReward(id, { stockTotal, stockRemaining }, actor, meta);
}

export function deleteReward(
  id: string,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): { deletedId: string } {
  const db = getDatabase();
  const existing = db
    .prepare("SELECT * FROM rewards WHERE id = ?")
    .get(id) as RewardDTO | undefined;
  if (!existing) {
    throw new AppError(404, "Không tìm thấy mốc quà", `Mốc quà '${id}' không tồn tại.`);
  }

  db.prepare("DELETE FROM rewards WHERE id = ?").run(id);

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "REWARD_DELETED",
    target: id,
    detail: {
      tierName: existing.tier_name,
      shortName: existing.short_name,
      minScore: existing.min_score,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return { deletedId: id };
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
