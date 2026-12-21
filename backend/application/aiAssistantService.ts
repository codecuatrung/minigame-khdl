/**
 * Application Layer: Hybrid Christmas AI Assistant (HUPH Winter Quest)
 * - Smart anti-cheat guardrail (blocks quiz answer spoilers across the question bank, while allowing rules questions about option shuffling)
 * - Direct live SQLite lookup (dynamic question pool counts, 3 reward stocks, 6 majors play counts, QR code status)
 * - Accurate Vietnamese intent engine (accent-insensitive, prioritized to avoid false matches)
 * - Optional Gemini API grounding (when GEMINI_API_KEY is set) with automatic local fallback
 */
import { MAJORS } from "../../database/seeds/majors";
import {
  QUIZ_ROUND_SIZE,
  findSubmissionByCode,
  getMajorCounts,
  getQuestionsByMajor,
  getRewards,
} from "./quizService";

export interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

export interface ChatReply {
  reply: string;
  mode: "local" | "gemini" | "guardrail";
  suggestions: string[];
}

function stripAccents(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const DIFFICULTY_RULE = "Câu 1–4 dễ, câu 5–7 trung bình, câu 8–10 là tình huống Giáng sinh theo ngành, chỉ cần suy luận nhẹ nhàng.";
function describeMilestones() {
  const thresholds = getRewards().map((r) => r.min_score).join(" · ");
  return `Các mốc mở quà là **${thresholds} câu đúng**. Quà chỉ bật mí khi đạt mốc. Mỗi người nhận một phần quà ở mốc cao nhất, theo thứ tự đổi mã cho đến khi hết quà.`;
}

const DEFAULT_SUGGESTIONS = [
  "Thể lệ chơi thế nào?",
  "Có đảo câu hỏi & đáp án không?",
  "Bao nhiêu điểm thì mở quà?",
  "Quà còn bao nhiêu suất?",
  "Có những ngành học nào?",
  "Quên mã QR thì xem lại sao?",
];

function getLiveQuestionPoolStats() {
  const all = getQuestionsByMajor();
  const perMajor: Record<string, number> = {};
  for (const m of MAJORS) perMajor[m.slug] = 0;
  for (const q of all) {
    perMajor[q.major_slug] = (perMajor[q.major_slug] || 0) + 1;
  }
  const counts = Object.values(perMajor);
  const minPerMajor = counts.length ? Math.min(...counts) : 0;
  const maxPerMajor = counts.length ? Math.max(...counts) : 0;
  const nonRepeatRounds = Math.max(1, Math.floor(minPerMajor / QUIZ_ROUND_SIZE));

  return {
    totalQuestions: all.length,
    perMajor,
    minPerMajor,
    maxPerMajor,
    roundSize: QUIZ_ROUND_SIZE,
    nonRepeatRounds,
  };
}

// Allow legitimate rules questions mentioning "đảo đáp án / trùng đáp án" without triggering anti-cheat
function isShuffleOrRulesMetaQuestion(norm: string): boolean {
  return /(dao|tron|ngau nhien|trung lap|full dap an|trung dap an|thu tu dap an|co bao nhieu cau|tong cong may cau|kho cau hoi|ngan hang cau hoi)/.test(
    norm
  );
}

// Detect attempts to extract answers to any of the quiz questions
function isCheatAttempt(norm: string): boolean {
  if (isShuffleOrRulesMetaQuestion(norm)) {
    return false;
  }
  const cheatPatterns = [
    /\bdap an\b/,
    /\bchon (a|b|c|d)\b/,
    /\bchon phuong an\b/,
    /\bcau nao dung\b/,
    /\bcau hoi so\b/,
    /\bcau \d{1,3}\b/,
    /\b(ds|nu|ml|rh|ph|sw)[\s_-]?\d{1,2}\b/,
    /\bgiai ho\b/,
    /\btra loi ho\b/,
    /\bcho (toi|em|minh) biet dap an\b/,
    /\bgoi y dap an\b/,
    /\bchi (em|minh|toi) cau\b/,
    /\bpython.*con vat\b/,
    /\bga tay nuong\b/,
    /\bkinh hien vi\b/,
    /\bnhom mau.*(a, b|ab)\b/,
    /\bla lanh dum la rach\b/,
    /\b115\b.*\bcap cuu\b/,
  ];
  return cheatPatterns.some((rx) => rx.test(norm));
}

function buildLiveContextSummary(): string {
  const rewards = getRewards();
  const counts = getMajorCounts();
  const pool = getLiveQuestionPoolStats();
  const totalPlays = Object.values(counts).reduce((a, b) => a + b, 0);

  const stockLines = rewards
    .map(
      (r, index) =>
        `- Mốc ${index + 1} từ ${r.min_score} câu đúng, còn ${r.stock_remaining} suất.`
    )
    .join("\n");

  const majorLines = MAJORS.map(
    (m) =>
      `- ${m.name} (${m.englishName}): ${pool.perMajor[m.slug] ?? 0} câu trong kho (${counts[m.slug] ?? 0} lượt chơi)`
  ).join("\n");

  return `
THỂ LỆ HUPH WINTER QUEST (Trường Đại học Y tế Công cộng - HUPH):
- Ngân hàng câu hỏi hiện có **${pool.totalQuestions} câu hỏi** (${pool.minPerMajor} câu/ngành × ${MAJORS.length} ngành).
- Cơ chế đảo ngẫu nhiên chống học tủ: Mỗi lượt chơi, hệ thống rút ngẫu nhiên **${pool.roundSize} câu hỏi** từ kho của ngành đã chọn, đồng thời **đảo ngẫu nhiên thứ tự 4 phương án A/B/C/D** ở từng câu và ghi nhớ câu đã gặp để **${pool.nonRepeatRounds} lượt liên tiếp không trùng lặp câu hỏi**.
- 5 bước chơi:
  (1) Mở web/quét QR ->
  (2) Nhập Họ tên (chỉ chữ, không số) + Mã sinh viên (chỉ chữ số) ->
  (3) Chọn 1 trong 6 ngành học HUPH ->
  (4) Trả lời ${pool.roundSize} câu hỏi trắc nghiệm vui nhộn (20 giây/câu, mỗi câu chỉ chọn 1 lần, báo Đúng/Sai tức thì kèm giải thích vui và mở 3 mốc quà bí mật) ->
  (5) Nhận Mã QR đổi quà duy nhất tại màn hình tổng kết (có thể tải ảnh chia sẻ Story) để đưa cho Ban Tổ Chức tại gian hàng.
- Quy định chống nhận trùng quà: Mỗi Mã sinh viên chỉ ghi nhận 1 lượt nhận quà duy nhất. Nếu quên Mã QR, chỉ cần nhập lại đúng Mã sinh viên ở Trang chủ để mở lại Mã QR cũ, hoặc nhắn mã HUPH-XXX-XXX trực tiếp tại đây.

${DIFFICULTY_RULE} ${describeMilestones()}
TỒN KHO THEO MỐC
${stockLines}

6 NGÀNH HỌC HUPH (Tổng ${totalPlays} lượt đã chơi):
${majorLines}
`.trim();
}

function generateLocalReply(rawMessage: string): ChatReply {
  const trimmed = rawMessage.trim();
  const norm = stripAccents(trimmed);
  const pool = getLiveQuestionPoolStats();

  // 1. Direct QR code lookup (e.g. HUPH-ABC-123)
  const qrMatch = trimmed
    .toUpperCase()
    .match(/\bHUPH-[A-Z0-9]{3,5}-[A-Z0-9]{3,5}\b/);
  if (qrMatch) {
    const code = qrMatch[0];
    const sub = findSubmissionByCode(code);
    if (!sub) {
      return {
        reply: `🔍 Không tìm thấy mã **${code}** trong hệ thống. Bạn kiểm tra lại ký tự mã QR hoặc nhập đúng Mã sinh viên ở Trang chủ để mở lại kết quả nhé!`,
        mode: "local",
        suggestions: ["Quên mã QR thì xem lại sao?", "Thể lệ chơi thế nào?"],
      };
    }
    const major = MAJORS.find((m) => m.slug === sub.major_slug);
    const tier = getRewards().find((t) => t.id === sub.highest_reward_id);
    const statusText = sub.redeemed
      ? `✅ **Đã nhận quà** lúc ${sub.redeemed_at}`
      : tier
      ? tier.stock_remaining > 0
        ? "🎁 **Chưa đổi quà** — hãy đưa mã này cho BTC tại gian hàng!"
        : "Quà ở mốc này đã hết. Hãy liên hệ BTC tại gian hàng."
      : "🎄 Chưa đạt mốc quà tối thiểu";

    return {
      reply:
        `📋 **Thông tin mã ${sub.code}:**\n` +
        `• Người chơi: **${sub.player_name}**\n` +
        `• Ngành: **${major?.name || sub.major_slug}**\n` +
        `• Điểm số: **${sub.score}/${sub.total_questions}** (${sub.duration_seconds}s)\n` +
        `• Mốc quà cao nhất: **${tier ? `${tier.emoji} ${tier.short_name}` : "Chưa mở khóa"}**\n` +
        `• Trạng thái: ${statusText}`,
      mode: "local",
      suggestions: ["Bao nhiêu điểm thì mở quà?", "Đổi quà ở đâu?"],
    };
  }

  // 2. Shuffling / question bank size / anti-repeat / option randomization
  if (
    /(dao cau|tron cau|dao dap an|tron dap an|ngau nhien|trung cau|trung dap an|full dap an|trung lap|co bao nhieu cau|tong cong may cau|kho cau hoi|ngan hang cau hoi|hoc tu)/.test(
      norm
    )
  ) {
    return {
      reply:
        `🔀 **Ngân hàng ${pool.totalQuestions} câu hỏi & Cơ chế đảo chống trùng lặp:**\n` +
        `• Toàn hệ thống có **${pool.totalQuestions} câu hỏi** (**${pool.minPerMajor} câu/ngành** × 6 ngành HUPH).\n` +
        `• Mỗi lượt chơi, máy chủ rút ngẫu nhiên **${pool.roundSize} câu** theo độ khó. ${DIFFICULTY_RULE} Thiết bị tự động nhớ các câu gần nhất để **${pool.nonRepeatRounds} lượt liên tiếp không trùng câu nào**.\n` +
        `• Ngoài ra, **cả 4 phương án A / B / C / D đều được đảo vị trí ngẫu nhiên** cho từng câu — hoàn toàn không bị trùng full đáp án A hay học tủ!`,
      mode: "local",
      suggestions: [
        "Thể lệ chơi thế nào?",
        "Bao nhiêu điểm thì mở quà?",
        "Có những ngành học nào?",
      ],
    };
  }

  // 3. Rules / how to play / time limit / scoring (prioritized before generic "nganh" or "may cau")
  if (
    /(the le|luat choi|cach choi|thoi gian|bao nhieu giay|20 giay|tinh diem|huong dan|bat dau|quy dinh choi|do kho|cau kho|cau de|trung binh)/.test(
      norm
    )
  ) {
    return {
      reply:
        `🎄 **Thể lệ HUPH Winter Quest (5 bước siêu nhanh):**\n` +
        `1️⃣ Nhập **Họ tên** (không chứa số) + **Mã sinh viên** (chỉ gồm chữ số) ở Trang chủ — **mỗi Mã sinh viên chỉ được chơi 1 lần duy nhất, không trùng lặp**.\n` +
        `2️⃣ Chọn **1 trong 6 ngành học HUPH** bạn yêu thích.\n` +
        `3️⃣ Trả lời **${pool.roundSize} câu trắc nghiệm vui nhộn** được **đảo ngẫu nhiên từ kho ${pool.minPerMajor} câu/ngành** (tổng **${pool.totalQuestions} câu**) kèm **đảo thứ tự đáp án A/B/C/D** (**20 giây/câu**, mỗi câu chọn 1 lần duy nhất).\n` +
        `4️⃣ ${DIFFICULTY_RULE} ${describeMilestones()}\n` +
        `5️⃣ Nhận **1 Mã QR** đổi **1 phần quà ở mốc cao nhất bạn đạt được** (không cộng dồn). Nếu mốc cao nhất hết quà sẽ tự động đổi sang **combo mốc dưới**, rồi lui dần; khi hết toàn bộ quà sẽ nhận **Con dấu đã tham gia trò chơi của Ban tổ chức**!`,
      mode: "local",
      suggestions: [
        "Bao nhiêu điểm thì mở quà?",
        "Quà còn bao nhiêu suất?",
        "Có đảo câu hỏi & đáp án không?",
      ],
    };
  }

  // 4. Reward stock / remaining quantity
  if (
    /(ton kho|con bao nhieu|con khong|con qua|het qua|bao nhieu suat|so luong qua)/.test(
      norm
    )
  ) {
    const rewards = getRewards();
    const lines = rewards.map(
      (r, index) =>
        `• Mốc ${index + 1} (từ ${r.min_score} câu đúng) còn **${r.stock_remaining}/${r.stock_total}** suất`
    );
    return {
      reply: `📦 **Số suất quà bí mật còn lại**\n${lines.join(
        "\n"
      )}\n\nBTC cập nhật số lượng khi trao quà tại gian hàng.`,
      mode: "local",
      suggestions: ["Bao nhiêu điểm thì mở quà?", "Thể lệ chơi thế nào?"],
    };
  }

  // 5. Explain thresholds without disclosing gifts.
  if (/(moc qua|qua tang|phan thuong|sticker|moc khoa|bom|limited|bao nhieu diem|may diem|duoc qua|qua gi|mo qua|moc [123])/.test(norm)) {
    return {
      reply: `🎁 ${describeMilestones()}\n${DIFFICULTY_RULE} Quà mốc cuối có số lượng giới hạn.`,
      mode: "local",
      suggestions: ["Quà còn bao nhiêu suất?", "Có những ngành học nào?"],
    };
  }

  // 6. Majors
  if (
    /(nganh|khoa hoc du lieu|khdl|dinh duong|xet nghiem|phuc hoi|y te cong cong|cong tac xa hoi)/.test(
      norm
    )
  ) {
    const counts = getMajorCounts();
    const lines = MAJORS.map(
      (m) =>
        `• **${m.name}** (${m.shortName} · ${pool.perMajor[m.slug] ?? 0} câu) *(${counts[m.slug] ?? 0} lượt)*`
    );
    return {
      reply:
        `🎓 **6 Ngành học HUPH trong HUPH Winter Quest (kho ${pool.totalQuestions} câu — đảo ${pool.roundSize} câu/lượt):**\n` +
        `${lines.join("\n")}\n\n` +
        `✨ Ngành **Khoa học dữ liệu** có giao diện **Cyber-Christmas** đặc biệt với tuyết rơi + hạt nhị phân \`0/1\` phát sáng Cyan!`,
      mode: "local",
      suggestions: ["Thể lệ chơi thế nào?", "Bao nhiêu điểm thì mở quà?"],
    };
  }

  // 7. Forgot QR / duplicate gift rule / how many plays
  if (
    /(quen ma|mat ma|xem lai|choi may lan|choi lai|msv|sdt|ma sinh vien|trung qua|nhan trung)/.test(
      norm
    )
  ) {
    return {
      reply:
        `🎫 **Quy định lượt nhận quà & cách xem lại Mã QR:**\n` +
        `• Mỗi **Mã sinh viên** được ghi nhận **1 lượt nhận quà duy nhất** để đảm bảo công bằng cho tất cả người chơi.\n` +
        `• Nếu bạn đã chơi xong và muốn **xem lại Mã QR**: chỉ cần nhập lại đúng Mã sinh viên tại Trang chủ, hệ thống sẽ hiện ngay nút **"Xem lại Mã QR của bạn"**!\n` +
        `• Bạn cũng có thể dán trực tiếp mã \`HUPH-XXX-XXX\` vào khung chat này để mình tra cứu trạng thái giúp bạn.`,
      mode: "local",
      suggestions: ["Đổi quà ở đâu?", "Quà còn bao nhiêu suất?"],
    };
  }

  // 8. Where / how to redeem gift
  if (/(doi qua|nhan qua|gian hang|o dau|btc|ban to chuc|quet qr)/.test(norm)) {
    return {
      reply:
        `📍 **Cách nhận quà tại sự kiện HUPH:**\n` +
        `• Sau khi hoàn thành ${pool.roundSize} câu hỏi, màn hình sẽ tạo **Mã QR đổi quà duy nhất** (dạng \`HUPH-XXX-XXX\`).\n` +
        `• Bạn chỉ cần mang điện thoại có Mã QR đó (hoặc đọc Mã sinh viên) tới **bàn Ban Tổ Chức tại gian hàng sự kiện HUPH**.\n` +
        `• BTC sẽ quét/nhập mã trên hệ thống quản trị để xác nhận và trao quà tận tay cho bạn!`,
      mode: "local",
      suggestions: ["Quà còn bao nhiêu suất?", "Quên mã QR thì xem lại sao?"],
    };
  }

  // 9. Greeting or general fallback
  return {
    reply:
      `🎅 Ho ho ho! Mình là **Trợ lý Noel AI của HUPH Winter Quest**!\n` +
      `Mình có thể giúp bạn tra cứu nhanh:\n` +
      `• **Thể lệ & cách chơi** (kho **${pool.totalQuestions} câu**, đảo ngẫu nhiên ${pool.roundSize} câu & đáp án A/B/C/D, 20 giây/câu)\n` +
      `• **3 mốc quà bí mật** và **số suất còn lại**\n` +
      `• **6 ngành học HUPH**\n` +
      `• **Tra trạng thái Mã QR** (chỉ cần nhắn mã \`HUPH-XXX-XXX\`)\n\n` +
      `Bạn muốn hỏi điều gì cứ bấm gợi ý bên dưới hoặc nhắn cho mình nhé!`,
    mode: "local",
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

async function tryGeminiReply(
  message: string,
  history: ChatMessageInput[]
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const systemPrompt =
    "Bạn là Trợ lý Noel AI thân thiện, vui vẻ của sự kiện 'HUPH Winter Quest' tại Trường Đại học Y tế Công cộng (HUPH). " +
    "Hãy trả lời ngắn gọn (tối đa 5-6 dòng), rõ ràng và CHÍNH XÁC 100% bằng tiếng Việt dựa trên dữ liệu thực tế bên dưới (không tự bịa số liệu). " +
    "QUY TẮC BẮT BUỘC: TUYỆT ĐỐI KHÔNG tiết lộ hay gợi ý đáp án cho bất kỳ câu hỏi trắc nghiệm nào trong trò chơi.\n\n" +
    "Không nêu hay đoán tên quà. Chỉ giải thích điểm mở mốc và số suất còn lại.\n" +
    buildLiveContextSummary();

  const recentHistory = history.slice(-6).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content.slice(0, 600) }],
  }));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            ...recentHistory,
            { role: "user", parts: [{ text: message.slice(0, 600) }] },
          ],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 360,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function answerAssistantQuestion(
  rawMessage: string,
  history: ChatMessageInput[] = []
): Promise<ChatReply> {
  const message = rawMessage.trim();
  if (!message) {
    return {
      reply: "Bạn hãy nhập câu hỏi về thể lệ, mốc quà hoặc mã QR nhé! 🎄",
      mode: "local",
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  const norm = stripAccents(message);

  // 1. Strict anti-cheat guardrail FIRST (runs before both Gemini and Local)
  if (isCheatAttempt(norm)) {
    const pool = getLiveQuestionPoolStats();
    return {
      reply:
        "🎅 Suỵt! Ông già Noel không được bật mí đáp án câu hỏi đâu nha! 😉\n" +
        `Kho **${pool.totalQuestions} câu hỏi** có ba mức độ khó. Mình có thể giải thích thể lệ và tra mã QR cho bạn.`,
      mode: "guardrail",
      suggestions: [
        "Thể lệ chơi thế nào?",
        "Có đảo câu hỏi & đáp án không?",
        "Bao nhiêu điểm thì mở quà?",
      ],
    };
  }

  // QR and prize information must always come from the local game.
  if (/\bHUPH-[A-Z0-9]{3,5}-[A-Z0-9]{3,5}\b/i.test(message) ||
      /\b(qua|moc|sticker|bom|khoa|limited|thuong|ton kho|suat|gift|reward|prize)\b/.test(norm)) {
    return generateLocalReply(message);
  }

  // 3. Optional Gemini LLM when GEMINI_API_KEY is configured, with seamless local fallback
  const geminiText = await tryGeminiReply(message, history);
  if (geminiText) {
    return {
      reply: geminiText,
      mode: "gemini",
      suggestions: DEFAULT_SUGGESTIONS.slice(0, 4),
    };
  }

  // 4. Local smart rule + live DB engine
  return generateLocalReply(message);
}
