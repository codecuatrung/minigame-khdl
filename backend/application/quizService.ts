/**
 * Application Layer: Quiz Domain, Question Bank Management & Authoritative Server-Side Grading.
 */
import crypto from "node:crypto";
import { MAJORS, getMajorBySlug } from "../../database/seeds/majors";
import { getDatabase, writeAuditLog } from "../../database/sqlite";
import { AppError } from "../infrastructure/http";
import type { AuthUser } from "./authService";

export const QUIZ_ROUND_SIZE = 10;

export interface QuestionDTO {
  id: string;
  major_slug: string;
  sort_order: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PlayableQuestionDTO extends QuestionDTO {
  /** Maps displayed option index (0..3) back to canonical DB option index (0..3) */
  optionOrder: number[];
}

export interface RewardDTO {
  id: string;
  tier_name: string;
  min_score: number;
  name: string;
  short_name: string;
  description: string;
  emoji: string;
  stock_total: number;
  stock_remaining: number;
}

export interface SubmissionDTO {
  id: number;
  code: string;
  player_name: string;
  student_id: string;
  student_id_norm: string;
  major_slug: string;
  score: number;
  total_questions: number;
  highest_reward_id: string | null;
  unlocked_rewards: string[];
  answers: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
  }>;
  duration_seconds: number;
  redeemed: boolean;
  redeemed_at: string | null;
  redeemed_by: string | null;
  created_at: string;
}

export function normalizeStudentId(raw: string): string {
  return raw.trim().replace(/\D/g, "");
}

const VALID_PLAYER_NAME_RE = /^[\p{L}\s'.-]+$/u;
const VALID_STUDENT_ID_RE = /^\d{4,20}$/;

export function validatePlayerIdentity(playerNameRaw: string, studentIdRaw: string): {
  playerName: string;
  studentId: string;
} {
  const playerName = playerNameRaw.trim().replace(/\s+/g, " ");
  const studentId = studentIdRaw.trim().replace(/\s+/g, "");

  if (playerName.length < 2 || playerName.length > 80) {
    throw new AppError(
      400,
      "Họ và tên không hợp lệ",
      "Vui lòng nhập Họ và tên từ 2 đến 80 ký tự."
    );
  }
  if (/\d/.test(playerName) || !VALID_PLAYER_NAME_RE.test(playerName)) {
    throw new AppError(
      400,
      "Họ và tên không được chứa số",
      "Họ và tên chỉ được chứa chữ cái và khoảng trắng, không chứa chữ số hoặc ký tự đặc biệt."
    );
  }
  if (!VALID_STUDENT_ID_RE.test(studentId)) {
    throw new AppError(
      400,
      "Mã sinh viên không hợp lệ",
      "Mã sinh viên chỉ được gồm chữ số (từ 4 đến 20 số), không chứa chữ cái."
    );
  }

  return { playerName, studentId };
}

export function mapSubmissionRow(row: Record<string, unknown>): SubmissionDTO {
  return {
    id: Number(row.id),
    code: String(row.code),
    player_name: String(row.player_name),
    student_id: String(row.student_id),
    student_id_norm: String(row.student_id_norm),
    major_slug: String(row.major_slug),
    score: Number(row.score),
    total_questions: Number(row.total_questions),
    highest_reward_id: row.highest_reward_id ? String(row.highest_reward_id) : null,
    unlocked_rewards: JSON.parse(String(row.unlocked_rewards_json || "[]")),
    answers: JSON.parse(String(row.answers_json || "[]")),
    duration_seconds: Number(row.duration_seconds || 0),
    redeemed: Boolean(row.redeemed),
    redeemed_at: row.redeemed_at ? String(row.redeemed_at) : null,
    redeemed_by: row.redeemed_by ? String(row.redeemed_by) : null,
    created_at: String(row.created_at),
  };
}

export function getQuestionsByMajor(majorSlug?: string): QuestionDTO[] {
  const db = getDatabase();
  const rows = (
    majorSlug && majorSlug !== "all"
      ? db
          .prepare(
            `SELECT id, major_slug, sort_order, question, options_json, correct_index, explanation
             FROM questions WHERE major_slug = ? ORDER BY sort_order ASC`
          )
          .all(majorSlug)
      : db
          .prepare(
            `SELECT id, major_slug, sort_order, question, options_json, correct_index, explanation
             FROM questions ORDER BY major_slug ASC, sort_order ASC`
          )
          .all()
  ) as Array<{
    id: string;
    major_slug: string;
    sort_order: number;
    question: string;
    options_json: string;
    correct_index: number;
    explanation: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    major_slug: row.major_slug,
    sort_order: row.sort_order,
    question: row.question,
    options: JSON.parse(row.options_json) as string[],
    correctIndex: row.correct_index,
    explanation: row.explanation,
  }));
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function stripOptionPrefix(text: string): string {
  return text.replace(/^[A-Da-d]\.\s*/, "").trim();
}

function buildBalancedAnswerSlots(length: number): number[] {
  const baseCount = Math.floor(length / 4);
  const remainder = length % 4;
  const slots: number[] = [];
  for (let letter = 0; letter < 4; letter++) {
    for (let k = 0; k < baseCount; k++) slots.push(letter);
  }
  const extraLetters = cryptoShuffle([0, 1, 2, 3]).slice(0, remainder);
  slots.push(...extraLetters);

  const hasTripleRepeat = (arr: number[]): boolean => {
    for (let i = 2; i < arr.length; i++) {
      if (arr[i] === arr[i - 1] && arr[i] === arr[i - 2]) return true;
    }
    return false;
  };

  let best = cryptoShuffle(slots);
  for (let attempt = 0; attempt < 50; attempt++) {
    if (!hasTripleRepeat(best)) return best;
    best = cryptoShuffle(slots);
  }

  // Deterministic repair if random draws somehow still had a triple run
  for (let i = 2; i < best.length; i++) {
    if (best[i] === best[i - 1] && best[i] === best[i - 2]) {
      const swapIdx = best.findIndex((val, idx) => idx !== i && val !== best[i]);
      if (swapIdx >= 0) {
        [best[i], best[swapIdx]] = [best[swapIdx], best[i]];
      }
    }
  }
  return best;
}

export function shuffleQuestionOptions(
  q: QuestionDTO,
  targetCorrectSlot?: number
): PlayableQuestionDTO {
  const indices = q.options.map((_, idx) => idx);
  let optionOrder: number[];

  if (
    typeof targetCorrectSlot === "number" &&
    targetCorrectSlot >= 0 &&
    targetCorrectSlot < indices.length &&
    q.correctIndex >= 0 &&
    q.correctIndex < indices.length
  ) {
    const distractors = cryptoShuffle(
      indices.filter((i) => i !== q.correctIndex)
    );
    optionOrder = [];
    let dPtr = 0;
    for (let slot = 0; slot < indices.length; slot++) {
      if (slot === targetCorrectSlot) {
        optionOrder.push(q.correctIndex);
      } else {
        optionOrder.push(distractors[dPtr++]);
      }
    }
  } else {
    optionOrder = cryptoShuffle(indices);
  }

  const shuffledOptions = optionOrder.map((origIdx, displayIdx) => {
    const label = OPTION_LABELS[displayIdx] ?? String(displayIdx + 1);
    return `${label}. ${stripOptionPrefix(q.options[origIdx] ?? "")}`;
  });
  const newCorrectIndex = optionOrder.indexOf(q.correctIndex);

  return {
    ...q,
    options: shuffledOptions,
    optionOrder,
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

/**
 * Draw a randomized set of questions (default 10) from a major's full pool (60 questions).
 * - Prioritizes questions NOT in `excludeIds` to eliminate repeat questions across 6 consecutive rounds.
 * - Randomizes both question order AND balanced A/B/C/D answer slots (each letter 2–3 times, never 3+ in a row).
 */
export function getShuffledQuizQuestions(
  majorSlug: string,
  opts?: { count?: number; excludeIds?: string[] }
): {
  questions: PlayableQuestionDTO[];
  poolSize: number;
  roundSize: number;
  shuffled: boolean;
} {
  const all = getQuestionsByMajor(majorSlug);
  const poolSize = all.length;
  const targetCount = Math.min(
    poolSize,
    Math.max(1, Math.min(20, opts?.count ?? QUIZ_ROUND_SIZE))
  );

  const excludeSet = new Set(
    (opts?.excludeIds || []).map((id) => id.trim()).filter(Boolean)
  );

  const unseen = all.filter((q) => !excludeSet.has(q.id));
  const seen = all.filter((q) => excludeSet.has(q.id));

  let picked: QuestionDTO[];
  if (unseen.length >= targetCount) {
    picked = cryptoShuffle(unseen).slice(0, targetCount);
  } else {
    const needed = targetCount - unseen.length;
    const filler = cryptoShuffle(seen).slice(0, needed);
    picked = cryptoShuffle([...unseen, ...filler]);
  }

  const balancedSlots = buildBalancedAnswerSlots(picked.length);
  const playable = picked.map((q, idx) =>
    shuffleQuestionOptions(q, balancedSlots[idx])
  );
  return {
    questions: playable,
    poolSize,
    roundSize: playable.length,
    shuffled: true,
  };
}

export function updateQuestion(
  id: string,
  patch: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): QuestionDTO {
  const db = getDatabase();
  const existing = db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    throw new AppError(404, "Không tìm thấy câu hỏi", `Mã câu hỏi '${id}' không tồn tại.`);
  }
  if (!patch.question.trim() || !Array.isArray(patch.options) || patch.options.length !== 4) {
    throw new AppError(400, "Dữ liệu câu hỏi không hợp lệ", "Câu hỏi cần có nội dung và đúng 4 phương án A/B/C/D.");
  }
  if (patch.correctIndex < 0 || patch.correctIndex > 3) {
    throw new AppError(400, "Đáp án đúng không hợp lệ", "Đáp án đúng phải từ 0 đến 3.");
  }

  db.prepare(
    `UPDATE questions
     SET question = ?, options_json = ?, correct_index = ?, explanation = ?, updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(
    patch.question.trim(),
    JSON.stringify(patch.options.map((o) => o.trim())),
    patch.correctIndex,
    patch.explanation.trim(),
    id
  );

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "QUESTION_UPDATED",
    target: id,
    detail: { major: String(existing.major_slug) },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updated = db
    .prepare(
      `SELECT id, major_slug, sort_order, question, options_json, correct_index, explanation FROM questions WHERE id = ?`
    )
    .get(id) as {
    id: string;
    major_slug: string;
    sort_order: number;
    question: string;
    options_json: string;
    correct_index: number;
    explanation: string;
  };

  return {
    id: updated.id,
    major_slug: updated.major_slug,
    sort_order: updated.sort_order,
    question: updated.question,
    options: JSON.parse(updated.options_json),
    correctIndex: updated.correct_index,
    explanation: updated.explanation,
  };
}

export function getRewards(): RewardDTO[] {
  const db = getDatabase();
  return db
    .prepare(
      `SELECT id, tier_name, min_score, name, short_name, description, emoji, stock_total, stock_remaining
       FROM rewards ORDER BY min_score ASC`
    )
    .all() as unknown as RewardDTO[];
}

export function findSubmissionByCode(code: string): SubmissionDTO | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM submissions WHERE UPPER(code) = UPPER(?)")
    .get(code.trim()) as Record<string, unknown> | undefined;
  return row ? mapSubmissionRow(row) : null;
}

export function findSubmissionByStudentId(studentId: string): SubmissionDTO | null {
  const db = getDatabase();
  const norm = normalizeStudentId(studentId);
  if (!norm) return null;
  const row = db
    .prepare(
      "SELECT * FROM submissions WHERE student_id_norm = ? ORDER BY created_at DESC LIMIT 1"
    )
    .get(norm) as Record<string, unknown> | undefined;
  return row ? mapSubmissionRow(row) : null;
}

function generateUniqueCode(): string {
  const db = getDatabase();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(6);
    let p1 = "";
    let p2 = "";
    for (let i = 0; i < 3; i++) p1 += chars[bytes[i] % chars.length];
    for (let i = 3; i < 6; i++) p2 += chars[bytes[i] % chars.length];
    const code = `HUPH-${p1}-${p2}`;
    const exists = db.prepare("SELECT 1 FROM submissions WHERE code = ?").get(code);
    if (!exists) return code;
  }
  return `HUPH-${Date.now().toString(36).toUpperCase()}`;
}

export function submitQuiz(input: {
  playerName: string;
  studentId: string;
  majorSlug: string;
  answers: Array<{ questionId: string; selectedIndex: number }>;
  durationSeconds?: number;
}): {
  submission: SubmissionDTO;
  alreadyPlayed: boolean;
  rewardStockWarning?: string;
} {
  const { playerName, studentId } = validatePlayerIdentity(
    input.playerName,
    input.studentId
  );
  const majorSlug = input.majorSlug.trim();

  if (!getMajorBySlug(majorSlug)) {
    throw new AppError(400, "Ngành học không tồn tại", "Vui lòng chọn 1 trong 6 ngành học HUPH.");
  }

  const allMajorQuestions = getQuestionsByMajor(majorSlug);
  if (allMajorQuestions.length === 0) {
    throw new AppError(500, "Chưa có câu hỏi", "Bộ câu hỏi của ngành này chưa được khởi tạo.");
  }

  const roundSize = Math.min(QUIZ_ROUND_SIZE, allMajorQuestions.length);
  const questionById = new Map<string, QuestionDTO>();
  for (const q of allMajorQuestions) {
    questionById.set(q.id, q);
  }

  // Deduplicate submitted question IDs & cap to roundSize (anti-cheat: cannot submit >10 or repeat same ID)
  const seenSubmitted = new Set<string>();
  const validSubmitted: Array<{ question: QuestionDTO; selectedIndex: number }> = [];
  for (const a of input.answers || []) {
    if (!a || typeof a.questionId !== "string") continue;
    const q = questionById.get(a.questionId);
    if (!q || seenSubmitted.has(q.id)) continue;
    seenSubmitted.add(q.id);
    validSubmitted.push({
      question: q,
      selectedIndex: Number.isInteger(Number(a.selectedIndex)) ? Number(a.selectedIndex) : -1,
    });
    if (validSubmitted.length >= roundSize) break;
  }

  // If fewer than roundSize answers were submitted (e.g. incomplete payload), pad unanswered slots
  if (validSubmitted.length < roundSize) {
    for (const q of allMajorQuestions) {
      if (seenSubmitted.has(q.id)) continue;
      seenSubmitted.add(q.id);
      validSubmitted.push({ question: q, selectedIndex: -1 });
      if (validSubmitted.length >= roundSize) break;
    }
  }

  let score = 0;
  const gradedAnswers = validSubmitted.map(({ question: q, selectedIndex }) => {
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score += 1;
    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
    };
  });

  const rewards = getRewards();
  const unlocked = rewards.filter((r) => score >= r.min_score);
  const highest = unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;

  let rewardStockWarning: string | undefined;
  if (highest && highest.stock_remaining <= 0) {
    rewardStockWarning = `Quà ${highest.short_name} tạm hết tồn kho, vui lòng liên hệ BTC để nhận quà tương đương.`;
  }

  const db = getDatabase();
  const normId = normalizeStudentId(studentId);
  let code = "";

  // Atomic check-and-insert prevents duplicate/lost submissions on rapid double-clicks
  db.exec("BEGIN IMMEDIATE");
  try {
    const existingRow = db
      .prepare(
        "SELECT * FROM submissions WHERE student_id_norm = ? ORDER BY created_at DESC LIMIT 1"
      )
      .get(normId) as Record<string, unknown> | undefined;

    if (existingRow) {
      db.exec("COMMIT");
      return { submission: mapSubmissionRow(existingRow), alreadyPlayed: true };
    }

    code = generateUniqueCode();
    db.prepare(
      `INSERT INTO submissions (
        code, player_name, student_id, student_id_norm, major_slug,
        score, total_questions, highest_reward_id, unlocked_rewards_json,
        answers_json, duration_seconds
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      code,
      playerName,
      studentId,
      normId,
      majorSlug,
      score,
      roundSize,
      highest ? highest.id : null,
      JSON.stringify(unlocked.map((r) => r.id)),
      JSON.stringify(gradedAnswers),
      Math.max(0, Math.min(3600, Math.round(input.durationSeconds ?? 0)))
    );
    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    throw err;
  }

  const created = findSubmissionByCode(code);
  if (!created) {
    throw new AppError(500, "Lỗi lưu kết quả", "Không thể ghi nhận lượt chơi.");
  }

  return {
    submission: created,
    alreadyPlayed: false,
    rewardStockWarning,
  };
}

export function getMajorCounts(): Record<string, number> {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT major_slug, COUNT(*) as count FROM submissions GROUP BY major_slug")
    .all() as Array<{ major_slug: string; count: number }>;

  const counts: Record<string, number> = {};
  for (const m of MAJORS) counts[m.slug] = 0;
  for (const r of rows) counts[r.major_slug] = Number(r.count);
  return counts;
}

export function getLeaderboard(limit = 20) {
  const db = getDatabase();
  const entries = db
    .prepare(
      `SELECT id, code, player_name, major_slug, score, total_questions, highest_reward_id, duration_seconds, created_at
       FROM submissions
       ORDER BY score DESC, duration_seconds ASC, created_at ASC
       LIMIT ?`
    )
    .all(limit) as Array<{
    id: number;
    code: string;
    player_name: string;
    major_slug: string;
    score: number;
    total_questions: number;
    highest_reward_id: string | null;
    duration_seconds: number;
    created_at: string;
  }>;

  const summary = db
    .prepare(
      `SELECT COUNT(*) as total_players,
              COALESCE(AVG(score), 0) as avg_score,
              SUM(CASE WHEN score = 10 THEN 1 ELSE 0 END) as perfect_count
       FROM submissions`
    )
    .get() as {
    total_players: number;
    avg_score: number;
    perfect_count: number;
  };

  return {
    entries,
    summary: {
      totalPlayers: Number(summary.total_players || 0),
      avgScore: Number(Number(summary.avg_score || 0).toFixed(1)),
      perfectCount: Number(summary.perfect_count || 0),
    },
  };
}
