/**
 * Application Layer: Atomic Gift Redemption, Inventory Stock Management,
 * Event Analytics, Audit Logs & Full JSON Backup Snapshot.
 */
import crypto from "crypto";
import { getDatabase, writeAuditLog } from "../../database/sqlite";
import { MAJORS } from "../../database/seeds/majors";
import { AppError } from "../infrastructure/http";
import type { AuthUser } from "./authService";
import {
  type EffectiveGiftResolution,
  type RewardDTO,
  type SubmissionDTO,
  findSubmissionByCode,
  findSubmissionByStudentId,
  getMajorCounts,
  getQuestionsByMajor,
  getRewards,
  mapSubmissionRow,
  resolveEffectiveGift,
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
  effectiveGift?: EffectiveGiftResolution;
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
  let effective: EffectiveGiftResolution | null = null;
  db.exec("BEGIN IMMEDIATE");
  try {
    const liveRewards = getRewards();
    effective = resolveEffectiveGift(submission.highest_reward_id, liveRewards);
    if (!effective) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        message: "Không tìm thấy cấu hình mốc quà hợp lệ để trao.",
        submission,
      };
    }

    const claimed = db.prepare(
      `UPDATE submissions
       SET redeemed = 1,
           redeemed_at = datetime('now', 'localtime'),
           redeemed_by = ?,
           redeemed_reward_ids_json = ?,
           redeemed_reward_label = ?
       WHERE id = ? AND redeemed = 0`
    ).run(
      actor.username,
      JSON.stringify(effective.deductRewardIds),
      effective.label,
      submission.id
    );
    if (!claimed.changes) {
      db.exec("ROLLBACK");
      return { ok: false, message: "Mã này đã được đổi quà.", submission: findSubmissionByCode(submission.code)! };
    }

    const deductStmt = db.prepare(
      "UPDATE rewards SET stock_remaining = stock_remaining - 1 WHERE id = ? AND stock_remaining > 0"
    );
    for (const rewardId of effective.deductRewardIds) {
      const deducted = deductStmt.run(rewardId);
      if (!deducted.changes) {
        db.exec("ROLLBACK");
        return { ok: false, message: "Kho quà vừa thay đổi, vui lòng thử quét lại mã.", submission };
      }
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
      effectiveKind: effective.kind,
      deductRewardIds: effective.deductRewardIds,
      effectiveLabel: effective.label,
      score: submission.score,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updated = findSubmissionByCode(submission.code)!;
  const fallbackSuffix =
    effective.kind === "combo" || effective.kind === "downgrade" || effective.kind === "stamp"
      ? ` (tự động đổi từ mốc ${submission.highest_reward_id})`
      : "";
  return {
    ok: true,
    message: `Đã xác nhận trao ${effective.emoji} ${effective.label}${fallbackSuffix} cho ${updated.player_name} (${updated.code})!`,
    submission: updated,
    effectiveGift: effective,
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

function generateAdminSubmissionCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let raw = "";
  for (let i = 0; i < 6; i++) {
    raw += chars[bytes[i] % chars.length];
  }
  return `HUPH-${raw.slice(0, 3)}-${raw.slice(3, 6)}`;
}

function computeRewardsForScore(score: number): {
  unlockedRewards: string[];
  highestRewardId: string | null;
} {
  const rewards = getRewards().sort((a, b) => a.min_score - b.min_score);
  const unlocked = rewards.filter((r) => score >= r.min_score).map((r) => r.id);
  const highestRewardId = unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
  return { unlockedRewards: unlocked, highestRewardId };
}

export function createAdminSubmission(
  input: {
    playerName: string;
    studentId: string;
    majorSlug: string;
    score: number;
    durationSeconds?: number;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): SubmissionDTO {
  const db = getDatabase();
  const playerName = input.playerName.trim();
  const studentId = input.studentId.trim();
  const majorSlug = input.majorSlug.trim();
  const score = Math.max(0, Math.min(10, Math.floor(Number(input.score))));
  const durationSeconds = Math.max(
    1,
    Math.min(3600, Math.floor(Number(input.durationSeconds ?? 60)))
  );

  if (playerName.length < 2) {
    throw new AppError(
      400,
      "Họ tên không hợp lệ",
      "Vui lòng nhập họ tên người chơi tối thiểu 2 ký tự."
    );
  }
  if (studentId.length < 4) {
    throw new AppError(
      400,
      "Mã sinh viên không hợp lệ",
      "Vui lòng nhập Mã sinh viên tối thiểu 4 ký tự."
    );
  }
  if (!MAJORS.some((m) => m.slug === majorSlug)) {
    throw new AppError(400, "Ngành học không hợp lệ", `Ngành '${majorSlug}' không tồn tại.`);
  }

  const existing = findSubmissionByStudentId(studentId);
  if (existing) {
    throw new AppError(
      409,
      "Mã sinh viên đã tồn tại",
      `Mã sinh viên '${studentId}' đã có lượt chơi (${existing.code}). Hãy sửa hoặc xóa lượt cũ trước.`
    );
  }

  const { unlockedRewards, highestRewardId } = computeRewardsForScore(score);
  let code = generateAdminSubmissionCode();
  while (findSubmissionByCode(code)) {
    code = generateAdminSubmissionCode();
  }

  const studentIdNorm = studentId.replace(/\s+/g, "").toUpperCase();

  db.prepare(
    `INSERT INTO submissions
     (code, player_name, student_id, student_id_norm, major_slug, score, total_questions, highest_reward_id, unlocked_rewards_json, answers_json, duration_seconds, redeemed)
     VALUES (?, ?, ?, ?, ?, ?, 10, ?, ?, '[]', ?, 0)`
  ).run(
    code,
    playerName,
    studentId,
    studentIdNorm,
    majorSlug,
    score,
    highestRewardId,
    JSON.stringify(unlockedRewards),
    durationSeconds
  );

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "SUBMISSION_CREATED_ADMIN",
    target: code,
    detail: { playerName, studentId, majorSlug, score, highestRewardId },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return findSubmissionByCode(code)!;
}

export function updateAdminSubmission(
  id: number,
  patch: {
    playerName?: string;
    studentId?: string;
    majorSlug?: string;
    score?: number;
    durationSeconds?: number;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): SubmissionDTO {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM submissions WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy người chơi", `Lượt chơi #${id} không tồn tại.`);
  }

  const existing = mapSubmissionRow(row);
  const nextName =
    patch.playerName !== undefined ? patch.playerName.trim() : existing.player_name;
  const nextStudentId =
    patch.studentId !== undefined ? patch.studentId.trim() : existing.student_id;
  const nextMajorSlug =
    patch.majorSlug !== undefined ? patch.majorSlug.trim() : existing.major_slug;
  const nextScore =
    patch.score !== undefined
      ? Math.max(0, Math.min(10, Math.floor(Number(patch.score))))
      : existing.score;
  const nextDuration =
    patch.durationSeconds !== undefined
      ? Math.max(1, Math.min(3600, Math.floor(Number(patch.durationSeconds))))
      : existing.duration_seconds;

  if (nextName.length < 2) {
    throw new AppError(400, "Họ tên không hợp lệ", "Họ tên tối thiểu 2 ký tự.");
  }
  if (nextStudentId.length < 4) {
    throw new AppError(400, "Mã sinh viên không hợp lệ", "Mã sinh viên tối thiểu 4 ký tự.");
  }
  if (!MAJORS.some((m) => m.slug === nextMajorSlug)) {
    throw new AppError(400, "Ngành học không hợp lệ", `Ngành '${nextMajorSlug}' không tồn tại.`);
  }

  if (nextStudentId.toLowerCase() !== existing.student_id.toLowerCase()) {
    const dup = findSubmissionByStudentId(nextStudentId);
    if (dup && dup.id !== existing.id) {
      throw new AppError(
        409,
        "Trùng Mã sinh viên",
        `Mã sinh viên '${nextStudentId}' đã thuộc về lượt chơi ${dup.code}.`
      );
    }
  }

  const { unlockedRewards, highestRewardId } =
    nextScore !== existing.score
      ? computeRewardsForScore(nextScore)
      : {
          unlockedRewards: existing.unlocked_rewards,
          highestRewardId: existing.highest_reward_id,
        };

  const nextStudentIdNorm = nextStudentId.replace(/\s+/g, "").toUpperCase();

  db.prepare(
    `UPDATE submissions
     SET player_name = ?, student_id = ?, student_id_norm = ?, major_slug = ?, score = ?,
         highest_reward_id = ?, unlocked_rewards_json = ?, duration_seconds = ?
     WHERE id = ?`
  ).run(
    nextName,
    nextStudentId,
    nextStudentIdNorm,
    nextMajorSlug,
    nextScore,
    highestRewardId,
    JSON.stringify(unlockedRewards),
    nextDuration,
    existing.id
  );

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "SUBMISSION_UPDATED_ADMIN",
    target: existing.code,
    detail: {
      before: {
        playerName: existing.player_name,
        studentId: existing.student_id,
        majorSlug: existing.major_slug,
        score: existing.score,
      },
      after: {
        playerName: nextName,
        studentId: nextStudentId,
        majorSlug: nextMajorSlug,
        score: nextScore,
      },
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return findSubmissionByCode(existing.code)!;
}

export function deleteAdminSubmission(
  id: number,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): { deletedId: number; code: string; stockRestored: boolean } {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM submissions WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy người chơi", `Lượt chơi #${id} không tồn tại.`);
  }

  const existing = mapSubmissionRow(row);
  let stockRestored = false;

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM submissions WHERE id = ?").run(existing.id);
    if (existing.redeemed) {
      const idsToRestore =
        existing.redeemed_reward_ids !== null
          ? existing.redeemed_reward_ids
          : existing.highest_reward_id
          ? [existing.highest_reward_id]
          : [];
      const restoreStmt = db.prepare(
        `UPDATE rewards
         SET stock_remaining = MIN(stock_total, stock_remaining + 1)
         WHERE id = ?`
      );
      for (const rewardId of idsToRestore) {
        const restored = restoreStmt.run(rewardId);
        if (restored.changes > 0) stockRestored = true;
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "SUBMISSION_DELETED_ADMIN",
    target: existing.code,
    detail: {
      playerName: existing.player_name,
      studentId: existing.student_id,
      majorSlug: existing.major_slug,
      score: existing.score,
      redeemed: existing.redeemed,
      stockRestored,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return { deletedId: existing.id, code: existing.code, stockRestored };
}
