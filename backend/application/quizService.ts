/**
 * Application Layer: Quiz Domain, Question Bank Management & Authoritative Server-Side Grading.
 */
import crypto from "node:crypto";
import { MAJORS, getMajorBySlug } from "../../database/seeds/majors";
import { getDatabase, writeAuditLog } from "../../database/sqlite";
import { APP_CONFIG } from "../infrastructure/config";
import { AppError } from "../infrastructure/http";
import type { AuthUser } from "./authService";
import { QUIZ_ROUND_SIZE, QUIZ_STAGES, type Difficulty } from "../../database/seeds/quiz";

export { QUIZ_ROUND_SIZE };

export interface QuestionDTO {
  id: string;
  major_slug: string;
  sort_order: number;
  difficulty: Difficulty;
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
  redeemed_reward_ids: string[] | null;
  redeemed_reward_label: string | null;
  created_at: string;
}

export interface EffectiveGiftResolution {
  kind: "exact" | "combo" | "downgrade" | "stamp";
  deductRewardIds: string[];
  label: string;
  shortLabel: string;
  emoji: string;
  fallbackNote: string | null;
}

/**
 * Resolve the actual gift a player receives based on live reward stock:
 * - If earned milestone is in stock -> exact reward.
 * - If top milestone (R3, min_score highest) is out of stock and both lower tiers (R2 + R1) are in stock
 *   -> automatic Combo (e.g., Combo Móc khoá + Sticker).
 * - Otherwise step down progressively to the highest lower tier still in stock.
 * - If all physical gifts are exhausted -> Participation Stamp from BTC (0 stock deducted).
 */
export function resolveEffectiveGift(
  highestRewardId: string | null,
  rewards: RewardDTO[]
): EffectiveGiftResolution | null {
  if (!highestRewardId) return null;
  const sorted = [...rewards].sort((a, b) => a.min_score - b.min_score);
  const targetIdx = sorted.findIndex((r) => r.id === highestRewardId);
  if (targetIdx < 0) return null;

  const target = sorted[targetIdx];
  if (target.stock_remaining > 0) {
    return {
      kind: "exact",
      deductRewardIds: [target.id],
      label: target.name,
      shortLabel: target.short_name,
      emoji: target.emoji,
      fallbackNote: null,
    };
  }

  // Top milestone (tier 3+) sold out -> Combo of the 2 tiers below (Móc khoá + Sticker) if both available
  if (targetIdx >= 2) {
    const mid = sorted[targetIdx - 1];
    const low = sorted[targetIdx - 2];
    if (mid && low && mid.stock_remaining > 0 && low.stock_remaining > 0) {
      return {
        kind: "combo",
        deductRewardIds: [mid.id, low.id],
        label: `Combo ${mid.short_name} + ${low.short_name}`,
        shortLabel: `Combo ${mid.short_name} + ${low.short_name}`,
        emoji: "🎁",
        fallbackNote: `Quà ${target.short_name} đã hết — hệ thống tự động đổi sang Combo ${mid.short_name} + ${low.short_name}!`,
      };
    }
  }

  // Step down progressively to the highest available lower tier
  for (let i = targetIdx - 1; i >= 0; i--) {
    const candidate = sorted[i];
    if (candidate.stock_remaining > 0) {
      return {
        kind: "downgrade",
        deductRewardIds: [candidate.id],
        label: candidate.name,
        shortLabel: candidate.short_name,
        emoji: candidate.emoji,
        fallbackNote: `Quà ${target.short_name} đã hết — hệ thống tự động đổi sang ${candidate.short_name}!`,
      };
    }
  }

  // All physical gifts exhausted -> Participation Stamp from BTC
  return {
    kind: "stamp",
    deductRewardIds: [],
    label: "Con dấu đã tham gia trò chơi của Ban tổ chức",
    shortLabel: "Con dấu BTC",
    emoji: "💮",
    fallbackNote: "Kho quà hiện đã hết — bạn sẽ nhận Con dấu đã tham gia trò chơi của Ban tổ chức!",
  };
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
    redeemed_reward_ids: row.redeemed_reward_ids_json
      ? (JSON.parse(String(row.redeemed_reward_ids_json)) as string[])
      : null,
    redeemed_reward_label: row.redeemed_reward_label
      ? String(row.redeemed_reward_label)
      : null,
    created_at: String(row.created_at),
  };
}

export function getQuestionsByMajor(majorSlug?: string): QuestionDTO[] {
  const db = getDatabase();
  const rows = (
    majorSlug && majorSlug !== "all"
      ? db
          .prepare(
            `SELECT id, major_slug, sort_order, difficulty, question, options_json, correct_index, explanation
             FROM questions WHERE major_slug = ? ORDER BY sort_order ASC`
          )
          .all(majorSlug)
      : db
          .prepare(
            `SELECT id, major_slug, sort_order, difficulty, question, options_json, correct_index, explanation
             FROM questions ORDER BY major_slug ASC, sort_order ASC`
          )
          .all()
  ) as Array<{
    id: string;
    major_slug: string;
    sort_order: number;
    difficulty: Difficulty;
    question: string;
    options_json: string;
    correct_index: number;
    explanation: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    major_slug: row.major_slug,
    sort_order: row.sort_order,
    difficulty: row.difficulty,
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

// Server-side non-repeating rotating deck per (majorSlug, difficulty) so consecutive players
// across different devices also get fresh, non-overlapping questions until the full pool rotates.
declare global {
  // eslint-disable-next-line no-var
  var __huphQuizDecks: Map<string, string[]> | undefined;
}

function getQuizDecks(): Map<string, string[]> {
  if (!globalThis.__huphQuizDecks) {
    globalThis.__huphQuizDecks = new Map();
  }
  return globalThis.__huphQuizDecks;
}

function drawFromStageDeck(
  majorSlug: string,
  difficulty: Difficulty,
  pool: QuestionDTO[],
  need: number,
  excludeSet: Set<string>
): QuestionDTO[] {
  const decks = getQuizDecks();
  const key = `${majorSlug}:${difficulty}`;
  const byId = new Map(pool.map((q) => [q.id, q]));

  // Keep only valid IDs still present in DB
  let deck = (decks.get(key) || []).filter((id) => byId.has(id));
  const picked: QuestionDTO[] = [];
  const pickedIds = new Set<string>();

  const takeFromDeck = (allowExcluded: boolean) => {
    const remaining: string[] = [];
    for (const id of deck) {
      if (
        picked.length < need &&
        !pickedIds.has(id) &&
        (allowExcluded || !excludeSet.has(id))
      ) {
        picked.push(byId.get(id)!);
        pickedIds.add(id);
      } else {
        remaining.push(id);
      }
    }
    deck = remaining;
  };

  // 1. Draw non-excluded questions from the current shuffled deck
  takeFromDeck(false);

  // 2. If more non-excluded questions are needed, replenish deck with a fresh cryptoShuffle of unseen pool
  if (picked.length < need) {
    const freshIds = cryptoShuffle(
      pool.filter((q) => !excludeSet.has(q.id) && !pickedIds.has(q.id)).map((q) => q.id)
    );
    const inDeck = new Set(deck);
    for (const id of freshIds) {
      if (!inDeck.has(id)) deck.push(id);
    }
    takeFromDeck(false);
  }

  // 3. Fallback when client excludeSet has exhausted the entire stage pool
  if (picked.length < need) {
    const fallbackIds = cryptoShuffle(
      pool.filter((q) => !pickedIds.has(q.id)).map((q) => q.id)
    );
    for (const id of fallbackIds) {
      if (picked.length >= need) break;
      picked.push(byId.get(id)!);
      pickedIds.add(id);
    }
    // Remove any fallback picks from deck as well
    deck = deck.filter((id) => !pickedIds.has(id));
  }

  // If deck is empty after this draw, pre-seed next shuffled cycle
  if (deck.length === 0) {
    deck = cryptoShuffle(pool.map((q) => q.id));
  }
  decks.set(key, deck);

  return picked;
}

// Shuffle within each stage so exclusions never change the difficulty curve.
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
    Math.max(1, Math.min(20, Math.floor(opts?.count ?? QUIZ_ROUND_SIZE)))
  );

  const excludeSet = new Set(
    (opts?.excludeIds || []).map((id) => id.trim()).filter(Boolean)
  );

  const picked: QuestionDTO[] = [];
  const usedInDraw = new Set<string>(excludeSet);

  // Custom draws of up to 20 questions can span two rounds.
  while (picked.length < targetCount) {
    const before = picked.length;
    for (const stage of QUIZ_STAGES) {
      const need = Math.min(stage.count, targetCount - picked.length);
      if (need <= 0) break;
      const stagePool = all.filter((q) => q.difficulty === stage.difficulty);
      const drawn = drawFromStageDeck(
        majorSlug,
        stage.difficulty,
        stagePool,
        need,
        usedInDraw
      );
      for (const q of drawn) {
        picked.push(q);
        usedInDraw.add(q.id);
      }
    }
    if (picked.length === before) break;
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
      `SELECT id, major_slug, sort_order, difficulty, question, options_json, correct_index, explanation FROM questions WHERE id = ?`
    )
    .get(id) as {
    id: string;
    major_slug: string;
    sort_order: number;
    difficulty: Difficulty;
    question: string;
    options_json: string;
    correct_index: number;
    explanation: string;
  };

  return {
    id: updated.id,
    major_slug: updated.major_slug,
    sort_order: updated.sort_order,
    difficulty: updated.difficulty,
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

/**
 * Create an HMAC-SHA256 signed stateless receipt for a submission so a player's
 * result page can recover seamlessly if a serverless cold-start wipes /tmp SQLite.
 */
export function createSignedReceipt(sub: SubmissionDTO): string {
  const payload = {
    c: sub.code,
    n: sub.player_name,
    s: sub.student_id,
    m: sub.major_slug,
    sc: sub.score,
    tq: sub.total_questions,
    hr: sub.highest_reward_id,
    ur: sub.unlocked_rewards,
    d: sub.duration_seconds,
    ca: sub.created_at,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", APP_CONFIG.authSecret)
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

/**
 * Verify a signed receipt and restore the submission into SQLite if missing on this instance.
 * Returns null if the signature is invalid, tampered, or mismatched with expectedCode.
 */
export function restoreSubmissionFromReceipt(
  expectedCode: string,
  receiptToken: string
): SubmissionDTO | null {
  if (!receiptToken || !receiptToken.includes(".")) return null;
  const parts = receiptToken.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", APP_CONFIG.authSecret)
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  let parsed: {
    c?: string;
    n?: string;
    s?: string;
    m?: string;
    sc?: number;
    tq?: number;
    hr?: string | null;
    ur?: string[];
    d?: number;
    ca?: string;
  };
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (
    !parsed.c ||
    parsed.c.toUpperCase() !== expectedCode.trim().toUpperCase() ||
    !parsed.n ||
    !parsed.s ||
    !parsed.m ||
    typeof parsed.sc !== "number"
  ) {
    return null;
  }

  const existing = findSubmissionByCode(parsed.c);
  if (existing) return existing;

  const db = getDatabase();
  const normId = normalizeStudentId(parsed.s);
  const unlocked = Array.isArray(parsed.ur) ? parsed.ur : [];
  db.prepare(
    `INSERT OR IGNORE INTO submissions (
      code, player_name, student_id, student_id_norm, major_slug,
      score, total_questions, highest_reward_id, unlocked_rewards_json,
      answers_json, duration_seconds, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`
  ).run(
    parsed.c,
    parsed.n,
    parsed.s,
    normId,
    parsed.m,
    Math.max(0, Math.min(20, Math.floor(parsed.sc))),
    Math.max(1, Math.min(20, Math.floor(parsed.tq || QUIZ_ROUND_SIZE))),
    parsed.hr ?? null,
    JSON.stringify(unlocked),
    Math.max(0, Math.min(3600, Math.floor(parsed.d || 0))),
    parsed.ca || new Date().toISOString()
  );

  return findSubmissionByCode(parsed.c);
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

type QuizAnswer = { questionId: string; selectedIndex: number };

// The preview and final submission both use the saved answers and the live thresholds.
export function gradeQuizAnswers(majorSlug: string, answers: QuizAnswer[]) {
  const questions = getQuestionsByMajor(majorSlug);
  if (!questions.length) {
    throw new AppError(400, "Chưa có câu hỏi", "Không tìm thấy bộ câu hỏi của ngành này.");
  }
  const roundSize = Math.min(QUIZ_ROUND_SIZE, questions.length);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const selected = new Map<string, number>();
  for (const answer of answers) {
    if (!answer || !byId.has(answer.questionId) || selected.has(answer.questionId)) continue;
    const index = Number(answer.selectedIndex);
    selected.set(answer.questionId, Number.isInteger(index) ? index : -1);
    if (selected.size >= roundSize) break;
  }

  const gradedAnswers = Array.from(selected, ([questionId, selectedIndex]) => {
    const correctIndex = byId.get(questionId)!.correctIndex;
    return { questionId, selectedIndex, correctIndex, isCorrect: selectedIndex === correctIndex };
  });
  const score = gradedAnswers.filter((a) => a.isCorrect).length;
  const unlocked = getRewards().filter((r) => score >= r.min_score);
  return { score, roundSize, gradedAnswers, unlocked };
}

export function submitQuiz(input: {
  playerName: string;
  studentId: string;
  majorSlug: string;
  answers: QuizAnswer[];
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

  const { score, roundSize, gradedAnswers, unlocked } = gradeQuizAnswers(majorSlug, input.answers);
  // Save a complete record for incomplete submissions as well.
  if (gradedAnswers.length < roundSize) {
    const submitted = new Set(gradedAnswers.map((a) => a.questionId));
    for (const q of getQuestionsByMajor(majorSlug)) {
      if (submitted.has(q.id)) continue;
      gradedAnswers.push({ questionId: q.id, selectedIndex: -1, correctIndex: q.correctIndex, isCorrect: false });
      if (gradedAnswers.length === roundSize) break;
    }
  }
  const highest = unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;

  let rewardStockWarning: string | undefined;
  if (highest && highest.stock_remaining <= 0) {
    rewardStockWarning = `Quà ${highest.short_name} đã hết. Vui lòng liên hệ BTC tại gian hàng.`;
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
