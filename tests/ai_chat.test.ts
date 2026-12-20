import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "huph-ai-test-"));
process.env.DATABASE_PATH = path.join(tmpDir, "ai-test.db");
process.env.GEMINI_API_KEY = "";
(process.env as Record<string, string>).NODE_ENV = "test";

import { resetDbConnectionForTests } from "../database/sqlite.ts";
import { answerAssistantQuestion } from "../backend/application/aiAssistantService.ts";
import { getQuestionsByMajor, submitQuiz } from "../backend/application/quizService.ts";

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
  assert.match(res.reply, /480 câu hỏi/);

  const byCode = await answerAssistantQuestion("Câu DS_45 chọn gì?");
  assert.equal(byCode.mode, "guardrail");
});

test("AI Assistant accurately explains updated 480-question rules, shuffling, live stock, and 6 majors", async () => {
  const rules = await answerAssistantQuestion("Thể lệ chơi thế nào?");
  assert.equal(rules.mode, "local");
  assert.match(rules.reply, /20 giây/);
  assert.match(rules.reply, /480 câu/);
  assert.match(rules.reply, /80 câu\/ngành/);

  const shuffle = await answerAssistantQuestion("Có đảo câu hỏi và bị trùng đáp án A không?");
  assert.equal(shuffle.mode, "local");
  assert.match(shuffle.reply, /480 câu hỏi/);
  assert.match(shuffle.reply, /8 lượt liên tiếp không trùng/);
  assert.match(shuffle.reply, /A \/ B \/ C \/ D/);

  const bankSize = await answerAssistantQuestion("Tổng cộng có bao nhiêu câu hỏi?");
  assert.equal(bankSize.mode, "local");
  assert.match(bankSize.reply, /480 câu hỏi/);

  const stock = await answerAssistantQuestion("Quà còn bao nhiêu suất?");
  assert.equal(stock.mode, "local");
  assert.match(stock.reply, /60\/60/);
  assert.match(stock.reply, /30\/30/);
  assert.match(stock.reply, /10\/10/);
  const gifts = await answerAssistantQuestion("3 mốc quà gồm những gì?");
  assert.match(gifts.reply, /3 · 6 · 9/);
  assert.match(gifts.reply, /1–4 dễ.+5–7 trung bình.+8–10.+Giáng sinh/);
  assert.doesNotMatch(stock.reply + gifts.reply + rules.reply, /sticker|móc khoá|móc khóa|bờm/i);

  const majors = await answerAssistantQuestion("Có những ngành học nào?");
  assert.equal(majors.mode, "local");
  assert.match(majors.reply, /Khoa học dữ liệu/);
  assert.match(majors.reply, /Công tác xã hội/);
  assert.match(majors.reply, /480 câu/);
  assert.doesNotMatch(majors.reply, /móc khoá|móc khóa/i);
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
  assert.match(found.reply, /Bờm/);

  const missing = await answerAssistantQuestion("HUPH-ZZZ-999");
  assert.match(missing.reply, /Không tìm thấy mã/i);
});
