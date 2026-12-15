import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Point DB to an isolated temporary SQLite file before importing modules
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "huph-test-"));
process.env.DATABASE_PATH = path.join(tmpDir, "test.db");
(process.env as Record<string, string>).NODE_ENV = "test";

import {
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
  findSubmissionByCode,
  getLeaderboard,
  getQuestionsByMajor,
  getRewards,
  getShuffledQuizQuestions,
  submitQuiz,
  updateQuestion,
} from "../backend/application/quizService.ts";
import {
  createReward,
  deleteReward,
  exportBackupSnapshot,
  listAuditLogs,
  redeemGift,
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

test("Database migrations seed 360 questions (60 per major), 4 rewards, and default RBAC accounts", () => {
  const health = getDatabaseHealth();
  assert.equal(health.status, "ok");
  assert.equal(health.schemaVersion, 2);
  assert.equal(health.counts.questions, 360);
  assert.equal(health.counts.rewards, 4);
  assert.equal(health.counts.users, 2);
});

test("Question & option shuffling draws 10 unique questions, avoids repeats across 6 rounds (60 questions), and grades shuffled answers accurately", () => {
  const allDs = getQuestionsByMajor("data-science");
  assert.equal(allDs.length, 60);

  // 6 consecutive rounds with excludeIds cover all 60 unique questions with ZERO overlap
  const seenSoFar: string[] = [];
  let round1!: ReturnType<typeof getShuffledQuizQuestions>;
  for (let r = 0; r < 6; r++) {
    const draw = getShuffledQuizQuestions("data-science", { count: 10, excludeIds: seenSoFar });
    if (r === 0) round1 = draw;
    assert.equal(draw.questions.length, 10);
    assert.equal(draw.poolSize, 60);
    assert.equal(draw.shuffled, true);
    const ids = draw.questions.map((q) => q.id);
    assert.equal(ids.filter((id) => seenSoFar.includes(id)).length, 0);
    seenSoFar.push(...ids);
  }
  assert.equal(new Set(seenSoFar).size, 60);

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
  assert.equal(shuffledSubmit.submission.highest_reward_id, "R4");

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

test("Quiz grading, duplicate student protection, and leaderboard work accurately", () => {
  const dsQuestions = getQuestionsByMajor("data-science");
  assert.equal(dsQuestions.length, 60);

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
  assert.equal(first.submission.highest_reward_id, "R4");
  assert.deepEqual(first.submission.unlocked_rewards, ["R1", "R2", "R3", "R4"]);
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

  const staffAuth = authenticateCredentials("staff", "Qtrung3107", "127.0.0.1", "req-staff");
  assert.equal(staffAuth.user.role, "staff");

  const meta = { ip: "127.0.0.1", requestId: "req-test" };

  // Find previous submission
  const lb = getLeaderboard(1);
  const code = lb.entries[0].code;

  const beforeStock = getRewards().find((r) => r.id === "R4")!.stock_remaining;
  const redeemRes = redeemGift(code, auth.user, meta);
  assert.equal(redeemRes.ok, true);
  assert.equal(redeemRes.submission?.redeemed, true);

  // Stock decremented atomically
  const afterStock = getRewards().find((r) => r.id === "R4")!.stock_remaining;
  assert.equal(afterStock, beforeStock - 1);

  // Double redemption blocked
  const secondRedeem = redeemGift(code, auth.user, meta);
  assert.equal(secondRedeem.ok, false);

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
  assert.equal(createdReward.id, "R5");
  assert.equal(getRewards().length, 5);

  const editedReward = updateReward(
    createdReward.id,
    { shortName: "Kẹo Noel HUPH", minScore: 3 },
    auth.user,
    meta
  );
  assert.equal(editedReward.short_name, "Kẹo Noel HUPH");
  assert.equal(editedReward.min_score, 3);

  deleteReward(createdReward.id, auth.user, meta);
  assert.equal(getRewards().length, 4);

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
  assert.equal(snapshot.questions.length, 360);
  assert.equal(snapshot.rewards.length, 4);
  assert.ok(findSubmissionByCode(code));
});
