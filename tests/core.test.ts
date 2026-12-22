import test from "node:test";
import { MAJORS } from "../database/seeds/majors.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Point DB to an isolated temporary SQLite file before importing modules
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "huph-test-"));
process.env.DATABASE_PATH = path.join(tmpDir, "test.db");
(process.env as Record<string, string>).NODE_ENV = "test";

import {
  getDatabase,
  getDatabaseHealth,
  resetDbConnectionForTests,
} from "../database/sqlite.ts";
import {
  authenticateCredentials,
  createUser,
  listUsers,
  updateUser,
} from "../backend/application/authService.ts";
import {
  QUIZ_ROUND_SIZE,
  createSignedReceipt,
  gradeQuizAnswers,
  findSubmissionByCode,
  getLeaderboard,
  getQuestionsByMajor,
  getRewards,
  getShuffledQuizQuestions,
  restoreSubmissionFromReceipt,
  submitQuiz,
  updateQuestion,
} from "../backend/application/quizService.ts";
import {
  createBoothOrder,
  getAdminBoothDashboard,
  listBoothProducts,
  updateBoothOrderStatus,
  updateBoothProductStock,
} from "../backend/application/boothService.ts";
import {
  createAdminSubmission,
  createReward,
  deleteAdminSubmission,
  deleteReward,
  exportBackupSnapshot,
  listAuditLogs,
  redeemGift,
  updateAdminSubmission,
  updateReward,
  updateRewardStock,
} from "../backend/application/redemptionService.ts";

test.after(() => {
  resetDbConnectionForTests();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore Windows file lock cleanup if any
  }
});

test("Database migrations seed 480 questions (80 per major), 3 rewards, and default RBAC accounts", () => {
  const health = getDatabaseHealth();
  assert.equal(health.status, "ok");
  assert.equal(health.schemaVersion, 14);
  assert.equal(health.counts.questions, 480);
  assert.equal(health.counts.rewards, 3);
  assert.equal(health.counts.users, 2);
});

test("Question & option shuffling draws 10 unique questions, avoids repeats across 8 rounds (80 questions), and grades shuffled answers accurately", () => {
  const allDs = getQuestionsByMajor("data-science");
  assert.equal(allDs.length, 80);

  // 8 consecutive rounds with excludeIds cover all 80 unique questions with ZERO overlap
  const seenSoFar: string[] = [];
  let round1!: ReturnType<typeof getShuffledQuizQuestions>;
  for (let r = 0; r < 8; r++) {
    const draw = getShuffledQuizQuestions("data-science", { count: 10, excludeIds: seenSoFar });
    if (r === 0) round1 = draw;
    assert.equal(draw.questions.length, 10);
    assert.equal(draw.poolSize, 80);
    assert.equal(draw.shuffled, true);
    const ids = draw.questions.map((q) => q.id);
    assert.equal(ids.filter((id) => seenSoFar.includes(id)).length, 0);
    seenSoFar.push(...ids);
  }
  assert.equal(new Set(seenSoFar).size, 80);

  // Every shuffled question has clean A./B./C./D. labels and valid optionOrder mapping back to canonical DB index
  for (const q of round1.questions) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options[0].startsWith("A. "));
    assert.ok(q.options[1].startsWith("B. "));
    assert.ok(q.options[2].startsWith("C. "));
    assert.ok(q.options[3].startsWith("D. "));
    assert.equal(new Set(q.optionOrder).size, 4);
    const dbQ = allDs.find((x) => x.id === q.id)!;
    assert.equal(q.optionOrder[q.correctIndex], dbQ.correctIndex);
  }

  // Verify balanced A/B/C/D answer distribution (each letter 2-3 times, never 3 consecutive identical letters)
  const letterCounts = [0, 0, 0, 0];
  const answerSlots = round1.questions.map((q) => q.correctIndex);
  for (let i = 0; i < answerSlots.length; i++) {
    letterCounts[answerSlots[i]]++;
    if (i >= 2) {
      assert.notEqual(
        answerSlots[i] === answerSlots[i - 1] && answerSlots[i] === answerSlots[i - 2],
        true,
        `Should never have 3 consecutive identical answer letters: ${answerSlots.join(",")}`
      );
    }
  }
  for (const cnt of letterCounts) {
    assert.ok(cnt >= 2 && cnt <= 3, `Expected each letter 2-3 times, got ${letterCounts.join(",")}`);
  }

  // Submitting shuffled answers mapped through optionOrder achieves exact 10/10
  const mappedPerfect = round1.questions.map((q) => ({
    questionId: q.id,
    selectedIndex: q.optionOrder[q.correctIndex],
  }));

  const shuffledSubmit = submitQuiz({
    playerName: "Trần Thị B",
    studentId: "23010888",
    majorSlug: "data-science",
    answers: mappedPerfect,
    durationSeconds: 42,
  });
  assert.equal(shuffledSubmit.submission.score, 10);
  assert.equal(shuffledSubmit.submission.total_questions, QUIZ_ROUND_SIZE);
  assert.equal(shuffledSubmit.submission.highest_reward_id, "R3");

  // Anti-cheat: repeating the same question 15 times cannot exceed 1 point for that question
  const cheatAnswers = Array.from({ length: 15 }, () => ({
    questionId: allDs[0].id,
    selectedIndex: allDs[0].correctIndex,
  }));
  const cheatAttempt = submitQuiz({
    playerName: "Lê Văn C",
    studentId: "23010777",
    majorSlug: "data-science",
    answers: cheatAnswers,
    durationSeconds: 15,
  });
  assert.equal(cheatAttempt.submission.score, 1);
  assert.equal(cheatAttempt.submission.total_questions, 10);
});

test("All six majors draw 4 easy, 3 medium and 3 hard questions without repeats", () => {
  for (const major of MAJORS) {
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      const { questions } = getShuffledQuizQuestions(major.slug, { excludeIds: seen });
      assert.deepEqual(questions.map((q) => q.difficulty), [
        "easy", "easy", "easy", "easy", "medium", "medium", "medium", "hard", "hard", "hard",
      ], major.slug);
      for (const q of questions) {
        assert.equal(new Set(q.options.map((s) => s.slice(3))).size, 4, q.id);
        assert.ok(!seen.includes(q.id), q.id);
        seen.push(q.id);
      }
    }
    assert.equal(seen.length, 80);
    const fallback = getShuffledQuizQuestions(major.slug, { excludeIds: seen });
    assert.equal(new Set(fallback.questions.map((q) => q.id)).size, 10);
  }
});

test("Server-side rotating deck avoids repeats across 8 consecutive rounds even without excludeIds", () => {
  for (const major of MAJORS) {
    // Clear deck for a clean full-cycle check
    (globalThis as { __huphQuizDecks?: Map<string, string[]> }).__huphQuizDecks?.clear();
    const seen = new Set<string>();
    for (let r = 0; r < 8; r++) {
      const { questions } = getShuffledQuizQuestions(major.slug);
      assert.equal(questions.length, 10, major.slug);
      for (const q of questions) {
        assert.ok(!seen.has(q.id), `${major.slug} repeated ${q.id} on round ${r + 1}`);
        seen.add(q.id);
      }
    }
    assert.equal(seen.size, 80, major.slug);
  }
});

test("Each major has 24 distinct, concise Christmas scenarios in its final stage", () => {
  for (const major of MAJORS) {
    const final = getQuestionsByMajor(major.slug).filter((q) => q.difficulty === "hard");
    assert.equal(final.length, 24);
    assert.equal(new Set(final.map((q) => q.question)).size, 24);
    for (const q of final) {
      assert.match(q.question, /Giáng sinh|Noel/i, q.id);
      assert.ok([q.question, ...q.options].join(" ").length <= 230, q.id);
      assert.ok(q.explanation && q.options[q.correctIndex], q.id);
      assert.ok(q.options.every((option, i) => option.startsWith("ABCD"[i] + ". ")), q.id);
    }
  }
});

test("Only earned rewards are shown, and grading consistently selects one top prize", () => {
  assert.deepEqual(getRewards().map((r) => [r.id, r.min_score, r.short_name, r.stock_remaining]), [
    ["R1", 3, "Sticker", 60], ["R2", 6, "Móc khoá", 30], ["R3", 9, "Bờm", 10],
  ]);
  const { questions } = getShuffledQuizQuestions("nutrition");
  for (let score = 0; score <= 10; score++) {
    const answers = questions.map((q, i) => ({
      questionId: q.id,
      selectedIndex: i < score ? q.optionOrder[q.correctIndex] : -1,
    }));
    const expected = ["R1", "R2", "R3"].slice(0, score >= 9 ? 3 : score >= 6 ? 2 : score >= 3 ? 1 : 0);
    const preview = gradeQuizAnswers("nutrition", answers.slice(0, score));
    assert.deepEqual(preview.unlocked.map((r) => r.id), expected);
    const { submission } = submitQuiz({
      playerName: "Minh Anh", studentId: String(80000 + score), majorSlug: "nutrition", answers,
      durationSeconds: 100,
    });
    assert.equal(submission.score, score);
    assert.deepEqual(submission.unlocked_rewards, expected);
    assert.equal(submission.highest_reward_id, expected.at(-1) ?? null);
  }
});

test("Quiz grading, duplicate student protection, and leaderboard work accurately", () => {
  const dsQuestions = getQuestionsByMajor("data-science");
  assert.equal(dsQuestions.length, 80);

  // Submit 10/10 perfect answers from the first 10 questions
  const perfectAnswers = dsQuestions.slice(0, 10).map((q) => ({
    questionId: q.id,
    selectedIndex: q.correctIndex,
  }));

  const first = submitQuiz({
    playerName: "Nguyễn Văn A",
    studentId: "23010999",
    majorSlug: "data-science",
    answers: perfectAnswers,
    durationSeconds: 35,
  });

  assert.equal(first.alreadyPlayed, false);
  assert.equal(first.submission.score, 10);
  assert.equal(first.submission.highest_reward_id, "R3");
  assert.deepEqual(first.submission.unlocked_rewards, ["R1", "R2", "R3"]);
  assert.ok(first.submission.code.startsWith("HUPH-"));

  // Duplicate attempt with normalized MSV returns existing record without creating a duplicate
  const duplicate = submitQuiz({
    playerName: "Nguyễn Văn A",
    studentId: " 23010999 ",
    majorSlug: "nutrition",
    answers: [],
    durationSeconds: 10,
  });
  assert.equal(duplicate.alreadyPlayed, true);
  assert.equal(duplicate.submission.code, first.submission.code);

  // Validation: playerName cannot contain digits, studentId must be digits-only (no letters)
  assert.throws(
    () =>
      submitQuiz({
        playerName: "Nguyễn Văn 123",
        studentId: "23010555",
        majorSlug: "data-science",
        answers: [],
      }),
    /không chứa chữ số|Họ và tên/i
  );

  assert.throws(
    () =>
      submitQuiz({
        playerName: "Nguyễn Văn D",
        studentId: "SV23010555",
        majorSlug: "data-science",
        answers: [],
      }),
    /chỉ được gồm chữ số/i
  );

  // Leaderboard includes players
  const lb = getLeaderboard(10);
  assert.ok(lb.summary.totalPlayers >= 1);
  assert.ok(lb.entries.some((e) => e.code === first.submission.code));
});

test("RBAC Auth, Atomic Gift Redemption, Inventory Update, Question Edit, Audit Logs & Backup", () => {
  const auth = authenticateCredentials("admin", "Qtrung3107", "127.0.0.1", "req-1");
  assert.equal(auth.user.role, "admin");
  assert.ok(auth.accessToken.split(".").length === 3);

  const staffAuth = authenticateCredentials("staff", "Staff@12345", "127.0.0.1", "req-staff");
  assert.equal(staffAuth.user.role, "staff");

  const meta = { ip: "127.0.0.1", requestId: "req-test" };

  // Find previous submission
  const lb = getLeaderboard(1);
  const code = lb.entries[0].code;

  const beforeStock = getRewards().find((r) => r.id === "R3")!.stock_remaining;
  const redeemRes = redeemGift(code, auth.user, meta);
  assert.equal(redeemRes.ok, true);
  assert.equal(redeemRes.submission?.redeemed, true);

  // Stock decremented atomically
  const afterStock = getRewards().find((r) => r.id === "R3")!.stock_remaining;
  assert.equal(afterStock, beforeStock - 1);

  // Double redemption blocked
  const secondRedeem = redeemGift(code, auth.user, meta);
  assert.equal(secondRedeem.ok, false);

  // When R3 (Bờm) runs out of stock, redeeming a top-tier QR automatically falls back
  // to Combo Móc khoá + Sticker (deducting 1 R2 + 1 R1), then steps down to R1, then BTC participation stamp!
  const pending = getLeaderboard(20).entries.find((entry) => entry.score === 9)!;
  const r2BeforeCombo = getRewards().find((r) => r.id === "R2")!.stock_remaining;
  const r1BeforeCombo = getRewards().find((r) => r.id === "R1")!.stock_remaining;
  updateRewardStock("R3", 10, 0, auth.user, meta);
  const comboRedeem = redeemGift(pending.code, auth.user, meta);
  assert.equal(comboRedeem.ok, true);
  assert.equal(comboRedeem.effectiveGift?.kind, "combo");
  assert.deepEqual(comboRedeem.effectiveGift?.deductRewardIds, ["R2", "R1"]);
  assert.equal(findSubmissionByCode(pending.code)?.redeemed, true);
  assert.equal(getRewards().find((r) => r.id === "R3")!.stock_remaining, 0);
  assert.equal(getRewards().find((r) => r.id === "R2")!.stock_remaining, r2BeforeCombo - 1);
  assert.equal(getRewards().find((r) => r.id === "R1")!.stock_remaining, r1BeforeCombo - 1);

  // When R3 & R2 are both exhausted, a score-8 player steps down to R1 (Sticker);
  // when all physical gifts are exhausted, a score-7 player receives the BTC participation stamp!
  const pending8 = getLeaderboard(20).entries.find((entry) => entry.score === 8)!;
  const pending7 = getLeaderboard(20).entries.find((entry) => entry.score === 7)!;
  updateRewardStock("R2", 30, 0, auth.user, meta);
  const r1BeforeDowngrade = getRewards().find((r) => r.id === "R1")!.stock_remaining;
  const downgradeRedeem = redeemGift(pending8.code, auth.user, meta);
  assert.equal(downgradeRedeem.ok, true);
  assert.equal(downgradeRedeem.effectiveGift?.kind, "downgrade");
  assert.deepEqual(downgradeRedeem.effectiveGift?.deductRewardIds, ["R1"]);
  assert.equal(getRewards().find((r) => r.id === "R1")!.stock_remaining, r1BeforeDowngrade - 1);

  updateRewardStock("R1", 60, 0, auth.user, meta);
  const stampRedeem = redeemGift(pending7.code, auth.user, meta);
  assert.equal(stampRedeem.ok, true);
  assert.equal(stampRedeem.effectiveGift?.kind, "stamp");
  assert.deepEqual(stampRedeem.effectiveGift?.deductRewardIds, []);
  assert.match(stampRedeem.effectiveGift?.label || "", /Con dấu đã tham gia trò chơi của Ban tổ chức/i);

  // Restore R2 & R3 stock for subsequent tests
  updateRewardStock("R2", 30, 29, auth.user, meta);
  updateRewardStock("R3", 10, 0, auth.user, meta);

  // Inventory update + Full Reward CRUD (Create, Edit, Delete)
  const updatedReward = updateRewardStock("R1", 500, 450, auth.user, meta);
  assert.equal(updatedReward.stock_total, 500);
  assert.equal(updatedReward.stock_remaining, 450);

  const createdReward = createReward(
    {
      tierName: "Mốc Khởi Động",
      minScore: 2,
      shortName: "Kẹo gậy Noel",
      name: "Kẹo gậy Giáng sinh HUPH",
      description: "Món quà ngọt ngào khích lệ tinh thần!",
      emoji: "🍬",
      stockTotal: 200,
    },
    auth.user,
    meta
  );
  assert.equal(createdReward.id, "R4");
  assert.equal(getRewards().length, 4);

  const editedReward = updateReward(
    createdReward.id,
    { shortName: "Kẹo Noel HUPH", minScore: 3 },
    auth.user,
    meta
  );
  assert.equal(editedReward.short_name, "Kẹo Noel HUPH");
  assert.equal(editedReward.min_score, 3);

  deleteReward(createdReward.id, auth.user, meta);
  assert.equal(getRewards().length, 3);

  // Question edit
  const q1 = getQuestionsByMajor("data-science")[0];
  const editedQ = updateQuestion(
    q1.id,
    {
      question: q1.question,
      options: q1.options,
      correctIndex: q1.correctIndex,
      explanation: "Giải thích đã cập nhật từ bài test!",
    },
    auth.user,
    meta
  );
  assert.equal(editedQ.explanation, "Giải thích đã cập nhật từ bài test!");

  // RBAC create & deactivate viewer user
  const newViewer = createUser(
    {
      username: "viewer_test",
      displayName: "Người xem báo cáo",
      role: "viewer",
      password: "Viewer@2026!",
    },
    auth.user,
    meta
  );
  assert.equal(newViewer.role, "viewer");
  assert.equal(listUsers().length, 3);

  const disabled = updateUser(newViewer.id, { isActive: false }, auth.user, meta);
  assert.equal(disabled.isActive, false);

  // Audit logs recorded actions
  const logs = listAuditLogs(50);
  const actions = new Set(logs.map((l) => l.action));
  assert.ok(actions.has("AUTH_LOGIN_SUCCESS"));
  assert.ok(actions.has("GIFT_REDEEMED"));
  assert.ok(actions.has("REWARD_CREATED"));
  assert.ok(actions.has("REWARD_STOCK_UPDATED"));
  assert.ok(actions.has("REWARD_DELETED"));
  assert.ok(actions.has("QUESTION_UPDATED"));
  assert.ok(actions.has("USER_CREATED"));

  // Backup snapshot
  const snapshot = exportBackupSnapshot(auth.user, meta);
  assert.equal(snapshot.questions.length, 480);
  assert.equal(snapshot.rewards.length, 3);
  assert.ok(findSubmissionByCode(code));
});

test("Upgrading an existing database refreshes final questions and preserves BTC edits and stock", () => {
  const db = getDatabase();
  const [original, edited] = getQuestionsByMajor("nutrition").filter((q) => q.difficulty === "hard");
  const inventory = getRewards();
  const count = getDatabaseHealth().counts.submissions;
  db.prepare("UPDATE questions SET question = ?, options_json = '[]' WHERE id = ?")
    .run("Câu cũ", original.id);
  db.prepare("UPDATE questions SET question = ? WHERE id = ?").run("BTC đã sửa", edited.id);
  db.prepare(`INSERT INTO audit_logs (actor, actor_role, action, target)
              VALUES ('test', 'admin', 'QUESTION_UPDATED', ?)`).run(edited.id);
  db.exec("DELETE FROM schema_migrations WHERE version = 4");
  resetDbConnectionForTests();

  const after = getQuestionsByMajor("nutrition");
  assert.deepEqual(after.find((q) => q.id === original.id), original);
  assert.equal(after.find((q) => q.id === edited.id)?.question, "BTC đã sửa");
  assert.deepEqual(getRewards(), inventory);
  assert.equal(getDatabaseHealth().counts.submissions, count);
});

test("Signed receipt recovers a missing submission after cold start and rejects tampering", () => {
  const health = getDatabaseHealth();
  assert.equal(health.persistenceMode, "persistent-disk");

  const qs = getQuestionsByMajor("public-health");
  const { submission } = submitQuiz({
    playerName: "Phạm Thị Tuyết",
    studentId: "23015566",
    majorSlug: "public-health",
    answers: qs.slice(0, 10).map((q) => ({ questionId: q.id, selectedIndex: q.correctIndex })),
    durationSeconds: 31,
  });

  const receipt = createSignedReceipt(submission);
  assert.ok(receipt.includes("."));

  // Simulate serverless cold start wiping this submission from /tmp SQLite
  const db = getDatabase();
  db.prepare("DELETE FROM submissions WHERE code = ?").run(submission.code);
  assert.equal(findSubmissionByCode(submission.code), null);

  // Tampered receipt is strictly rejected
  const [body, sig] = receipt.split(".");
  const tamperedPayload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  tamperedPayload.sc = 10;
  tamperedPayload.n = "Hacker";
  const forgedBody = Buffer.from(JSON.stringify(tamperedPayload)).toString("base64url");
  assert.equal(restoreSubmissionFromReceipt(submission.code, `${forgedBody}.${sig}`), null);
  assert.equal(restoreSubmissionFromReceipt("HUPH-WRONG-999", receipt), null);

  // Authentic signed receipt restores the exact submission cleanly
  const restored = restoreSubmissionFromReceipt(submission.code, receipt);
  assert.ok(restored);
  assert.equal(restored.code, submission.code);
  assert.equal(restored.player_name, "Phạm Thị Tuyết");
  assert.equal(restored.score, 10);
  assert.equal(restored.highest_reward_id, "R3");
  assert.ok(findSubmissionByCode(submission.code));
});

test("Admin can create, update, and delete player submissions with automatic stock restoration", () => {
  const meta = { ip: "127.0.0.1", requestId: "req-admin-sub-crud" };
  const auth = authenticateCredentials("admin", "Qtrung3107", meta.ip, meta.requestId);

  const created = createAdminSubmission(
    {
      playerName: "Trần Văn Bình",
      studentId: "23018899",
      majorSlug: "data-science",
      score: 9,
      durationSeconds: 45,
    },
    auth.user,
    meta
  );
  assert.equal(created.player_name, "Trần Văn Bình");
  assert.equal(created.highest_reward_id, "R3");
  assert.ok(created.code.startsWith("HUPH-"));

  const updated = updateAdminSubmission(
    created.id,
    {
      playerName: "Trần Văn Bình (Đã sửa)",
      score: 6,
      majorSlug: "nutrition",
    },
    auth.user,
    meta
  );
  assert.equal(updated.player_name, "Trần Văn Bình (Đã sửa)");
  assert.equal(updated.score, 6);
  assert.equal(updated.major_slug, "nutrition");
  assert.equal(updated.highest_reward_id, "R2");

  const r2Before = getRewards().find((r) => r.id === "R2")!.stock_remaining;
  const redeemed = redeemGift(updated.code, auth.user, meta);
  assert.equal(redeemed.ok, true);
  assert.equal(getRewards().find((r) => r.id === "R2")!.stock_remaining, r2Before - 1);

  const deleted = deleteAdminSubmission(updated.id, auth.user, meta);
  assert.equal(deleted.deletedId, updated.id);
  assert.equal(deleted.stockRestored, true);
  assert.equal(findSubmissionByCode(updated.code), null);
  assert.equal(getRewards().find((r) => r.id === "R2")!.stock_remaining, r2Before);
});

test("Booth bakery orders deduct stock atomically and Staff/Admin can fulfill or cancel with stock restore", () => {
  const meta = { ip: "127.0.0.1", requestId: "req-booth-test" };
  const staffAuth = authenticateCredentials("staff", "Staff@12345", meta.ip, meta.requestId);

  const initialProducts = listBoothProducts();
  assert.equal(initialProducts.length, 6);
  const crinkleGreen = initialProducts.find((p) => p.id === "crinkle_green")!;
  assert.equal(crinkleGreen.stock_remaining, 30);

  // Customer places order for 2 Matcha Crinkle + 1 Mix Chocochip
  const { order } = createBoothOrder({
    customerName: "Nguyễn Lan Anh",
    note: "Ít ngọt",
    items: [
      { productId: "crinkle_green", qty: 2 },
      { productId: "chocochip_mix", qty: 1 },
    ],
  });
  assert.ok(order.code.startsWith("HUPH-BANH-"));
  assert.equal(order.total_items, 3);
  assert.equal(order.total_price, 22000);
  assert.equal(order.status, "pending");
  assert.equal(
    listBoothProducts().find((p) => p.id === "crinkle_green")!.stock_remaining,
    28
  );

  // Staff views dashboard & cancels order -> stock automatically restored
  const dash = getAdminBoothDashboard("pending");
  assert.equal(dash.summary.pendingOrders, 1);
  assert.equal(dash.summary.totalRevenue, 22000);

  const cancelled = updateBoothOrderStatus(order.id, "cancelled", staffAuth.user, meta);
  assert.equal(cancelled.stockRestored, true);
  assert.equal(cancelled.order.status, "cancelled");
  assert.equal(
    listBoothProducts().find((p) => p.id === "crinkle_green")!.stock_remaining,
    30
  );

  // Staff cannot change product price (403), but can update stock; Admin can update price
  assert.throws(
    () =>
      updateBoothProductStock(
        "crinkle_red",
        { price: 22000, stockTotal: 40, stockRemaining: 35 },
        staffAuth.user,
        meta
      ),
    (err: unknown) => (err as { status?: number }).status === 403
  );

  const staffStockUpdate = updateBoothProductStock(
    "crinkle_red",
    { stockTotal: 40, stockRemaining: 35 },
    staffAuth.user,
    meta
  );
  assert.equal(staffStockUpdate.stock_total, 40);
  assert.equal(staffStockUpdate.stock_remaining, 35);

  const adminAuth = authenticateCredentials("admin", "Qtrung3107", meta.ip, meta.requestId);
  const updatedProd = updateBoothProductStock(
    "crinkle_red",
    { price: 22000, stockTotal: 40, stockRemaining: 35 },
    adminAuth.user,
    meta
  );
  assert.equal(updatedProd.price, 22000);
  assert.equal(updatedProd.stock_total, 40);
  assert.equal(updatedProd.stock_remaining, 35);
});
