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
} from "../src/server/infrastructure/database.ts";
import {
  authenticateCredentials,
  createUser,
  listUsers,
  updateUser,
} from "../src/server/application/authService.ts";
import {
  findSubmissionByCode,
  getLeaderboard,
  getQuestionsByMajor,
  getRewards,
  submitQuiz,
  updateQuestion,
} from "../src/server/application/quizService.ts";
import {
  exportBackupSnapshot,
  listAuditLogs,
  redeemGift,
  updateRewardStock,
} from "../src/server/application/redemptionService.ts";

test.after(() => {
  resetDbConnectionForTests();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore Windows file lock cleanup if any
  }
});

test("Database migrations seed 60 questions, 4 rewards, and default RBAC accounts", () => {
  const health = getDatabaseHealth();
  assert.equal(health.status, "ok");
  assert.equal(health.schemaVersion, 2);
  assert.equal(health.counts.questions, 60);
  assert.equal(health.counts.rewards, 4);
  assert.equal(health.counts.users, 2);
});

test("Quiz grading, duplicate student protection, and leaderboard work accurately", () => {
  const dsQuestions = getQuestionsByMajor("data-science");
  assert.equal(dsQuestions.length, 10);

  // Submit 10/10 perfect answers
  const perfectAnswers = dsQuestions.map((q) => ({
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

  // Leaderboard includes player
  const lb = getLeaderboard(10);
  assert.equal(lb.summary.totalPlayers, 1);
  assert.equal(lb.entries[0].code, first.submission.code);
});

test("RBAC Auth, Atomic Gift Redemption, Inventory Update, Question Edit, Audit Logs & Backup", () => {
  const auth = authenticateCredentials("admin", "Admin@12345", "127.0.0.1", "req-1");
  assert.equal(auth.user.role, "admin");
  assert.ok(auth.accessToken.split(".").length === 3);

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

  // Inventory update
  const updatedReward = updateRewardStock("R1", 500, 450, auth.user, meta);
  assert.equal(updatedReward.stock_total, 500);
  assert.equal(updatedReward.stock_remaining, 450);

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
  assert.ok(actions.has("REWARD_STOCK_UPDATED"));
  assert.ok(actions.has("QUESTION_UPDATED"));
  assert.ok(actions.has("USER_CREATED"));

  // Backup snapshot
  const snapshot = exportBackupSnapshot(auth.user, meta);
  assert.equal(snapshot.questions.length, 60);
  assert.equal(snapshot.rewards.length, 4);
  assert.ok(findSubmissionByCode(code));
});
