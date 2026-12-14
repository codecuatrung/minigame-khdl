import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "huph-ai-test-"));
process.env.DATABASE_PATH = path.join(tmpDir, "ai-test.db");
process.env.GEMINI_API_KEY = "";
(process.env as Record<string, string>).NODE_ENV = "test";

import { resetDbConnectionForTests } from "../src/server/infrastructure/database.ts";
import { answerAssistantQuestion } from "../src/server/application/aiAssistantService.ts";
import { getQuestionsByMajor, submitQuiz } from "../src/server/application/quizService.ts";

test.after(() => {
  resetDbConnectionForTests();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
});

test("AI Assistant blocks quiz answer cheating attempts via anti-cheat guardrail", async () => {
  const res = await answerAssistantQuestion("Cho mình biết đáp án câu 2 ngành KHDL là gì?");
  assert.equal(res.mode, "guardrail");
  assert.match(res.reply, /không được bật mí đáp án/i);
});

test("AI Assistant explains rules, 4 reward tiers, live stock, and 6 majors", async () => {
  const rules = await answerAssistantQuestion("Thể lệ chơi thế nào?");
  assert.equal(rules.mode, "local");
  assert.match(rules.reply, /20 giây/);

  const stock = await answerAssistantQuestion("Quà còn bao nhiêu suất?");
  assert.equal(stock.mode, "local");
  assert.match(stock.reply, /300\/300/);
  assert.match(stock.reply, /30\/30/);

  const majors = await answerAssistantQuestion("Có những ngành học nào?");
  assert.equal(majors.mode, "local");
  assert.match(majors.reply, /Khoa học dữ liệu/);
  assert.match(majors.reply, /Công tác xã hội/);
});

test("AI Assistant looks up live QR code status directly from SQLite", async () => {
  const qs = getQuestionsByMajor("data-science");
  const sub = submitQuiz({
    playerName: "Trần Thị Noel",
    studentId: "23018888",
    majorSlug: "data-science",
    answers: qs.map((q) => ({ questionId: q.id, selectedIndex: q.correctIndex })),
    durationSeconds: 28,
  });

  const found = await answerAssistantQuestion(`Kiểm tra giúp mã ${sub.submission.code}`);
  assert.equal(found.mode, "local");
  assert.match(found.reply, /Trần Thị Noel/);
  assert.match(found.reply, /10\/10/);
  assert.match(found.reply, /Chưa đổi quà/);

  const missing = await answerAssistantQuestion("HUPH-ZZZ-999");
  assert.match(missing.reply, /Không tìm thấy mã/i);
});
