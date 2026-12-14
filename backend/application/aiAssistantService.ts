/**
 * Application Layer: Hybrid Christmas AI Assistant (HUPH Winter Quest)
 * - Anti-cheat guardrail (strictly blocks quiz answer spoilers)
 * - Direct live SQLite lookup (4 reward stocks, 6 majors play counts, QR code status)
 * - Fast zero-dependency Vietnamese intent engine (accent-insensitive)
 * - Optional Gemini API grounding (when GEMINI_API_KEY is set) with automatic local fallback
 */
import { MAJORS } from "../../database/seeds/majors";
import { REWARD_TIERS } from "../../database/seeds/rewards";
import {
  findSubmissionByCode,
  getMajorCounts,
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

const DEFAULT_SUGGESTIONS = [
  "Thể lệ chơi thế nào?",
  "4 mốc quà gồm những gì?",
  "Quà còn bao nhiêu suất?",
  "Có những ngành học nào?",
  "Quên mã QR thì xem lại sao?",
];

// Detect attempts to extract answers to the 60 quiz questions
function isCheatAttempt(norm: string): boolean {
  const cheatPatterns = [
    /\bdap an\b/,
    /\bchon (a|b|c|d)\b/,
    /\bcau hoi so\b/,
    /\bcau \d{1,2}\b/,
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
  const totalPlays = Object.values(counts).reduce((a, b) => a + b, 0);

  const stockLines = rewards
    .map(
      (r) =>
        `- ${r.tier_name} (từ ${r.min_score}/10 câu): ${r.name} — còn ${r.stock_remaining}/${r.stock_total} suất.`
    )
    .join("\n");

  const majorLines = MAJORS.map(
    (m) =>
      `- ${m.name} (${m.englishName}): ${m.keychainDesc} (${counts[m.slug] ?? 0} lượt chơi)`
  ).join("\n");

  return `
THỂ LỆ HUPH WINTER QUEST (Trường Đại học Y tế Công cộng - HUPH):
- Ngân hàng câu hỏi gồm 360 câu vui nhộn (60 câu/ngành × 6 ngành). Mỗi lượt chơi hệ thống tự động rút và đảo ngẫu nhiên 10 câu hỏi đồng thời đảo thứ tự 4 đáp án A/B/C/D để tránh trùng lặp và chống học tủ.
- 5 bước chơi: (1) Mở web/quét QR -> (2) Nhập Họ tên + Mã sinh viên hoặc SĐT -> (3) Chọn 1 trong 6 ngành học HUPH -> (4) Trả lời 10 câu hỏi vui nhộn (20 giây/câu, mỗi câu chỉ chọn 1 lần, tích Đúng/Sai tức thì kèm giải thích vui và tự động load sáng mốc quà) -> (5) Nhận Mã QR đổi quà duy nhất tại màn hình tổng kết để đưa cho Ban Tổ Chức tại gian hàng.
- Quy định chống nhận trùng: Mỗi Mã sinh viên / SĐT chỉ ghi nhận 1 lượt nhận quà. Nếu quên Mã QR, chỉ cần nhập lại đúng MSV/SĐT ở Trang chủ để mở lại Mã QR cũ.

TỒN KHO 4 MỐC QUÀ HIỆN TẠI (DỮ LIỆU REAL-TIME):
${stockLines}

6 NGÀNH HỌC HUPH & MÓC KHÓA THIẾT KẾ RIÊNG (Tổng ${totalPlays} lượt đã chơi):
${majorLines}
`.trim();
}

function generateLocalReply(rawMessage: string): ChatReply {
  const trimmed = rawMessage.trim();
  const norm = stripAccents(trimmed);

  // 1. Direct QR code lookup (e.g. HUPH-ABC-123)
  const qrMatch = trimmed.toUpperCase().match(/\bHUPH-[A-Z0-9]{3,4}-[A-Z0-9]{3,4}\b/);
  if (qrMatch) {
    const code = qrMatch[0];
    const sub = findSubmissionByCode(code);
    if (!sub) {
      return {
        reply: `🔍 Không tìm thấy mã **${code}** trong hệ thống. Bạn kiểm tra lại ký tự mã QR hoặc nhập đúng MSV/SĐT ở Trang chủ để mở lại kết quả nhé!`,
        mode: "local",
        suggestions: ["Quên mã QR thì xem lại sao?", "Thể lệ chơi thế nào?"],
      };
    }
    const major = MAJORS.find((m) => m.slug === sub.major_slug);
    const tier = REWARD_TIERS.find((t) => t.id === sub.highest_reward_id);
    const statusText = sub.redeemed
      ? `✅ **Đã nhận quà** lúc ${sub.redeemed_at}`
      : tier
      ? "🎁 **Chưa đổi quà** — hãy đưa mã này cho BTC tại gian hàng!"
      : "🎄 Chưa đạt mốc quà tối thiểu (cần ≥ 4/10 câu)";

    return {
      reply:
        `📋 **Thông tin mã ${sub.code}:**\n` +
        `• Người chơi: **${sub.player_name}**\n` +
        `• Ngành: **${major?.name || sub.major_slug}**\n` +
        `• Điểm số: **${sub.score}/${sub.total_questions}** (${sub.duration_seconds}s)\n` +
        `• Mốc quà cao nhất: **${tier ? `${tier.emoji} ${tier.shortName}` : "Chưa mở khóa"}**\n` +
        `• Trạng thái: ${statusText}`,
      mode: "local",
      suggestions: ["4 mốc quà gồm những gì?", "Đổi quà ở đâu?"],
    };
  }

  // 2. Reward stock / remaining quantity
  if (
    /(ton kho|con bao nhieu|con khong|con qua|het qua|bao nhieu suat|so luong qua)/.test(
      norm
    )
  ) {
    const rewards = getRewards();
    const lines = rewards.map(
      (r) =>
        `• ${r.emoji} **${r.short_name}** (≥${r.min_score}/10): còn **${r.stock_remaining}/${r.stock_total}** suất`
    );
    return {
      reply: `📦 **Tồn kho 4 mốc quà thời gian thực tại HUPH:**\n${lines.join(
        "\n"
      )}\n\nMẹo: Tồn kho tự động cập nhật ngay khi BTC xác nhận trao quà tại gian hàng!`,
      mode: "local",
      suggestions: ["4 mốc quà gồm những gì?", "Thể lệ chơi thế nào?"],
    };
  }

  // 3. 4 Reward tiers & conditions
  if (
    /(moc qua|qua tang|phan thuong|sticker|moc khoa|tui tote|so tay|binh giu nhiet|gau bong|lucky draw|bao nhieu diem|may cau)/.test(
      norm
    )
  ) {
    const rewards = getRewards();
    const lines = rewards.map(
      (r) =>
        `• ${r.emoji} **Mốc ${r.min_score}/10 — ${r.short_name}**: ${r.name} *(còn ${r.stock_remaining} suất)*`
    );
    return {
      reply:
        `🎁 **Hệ thống 4 Mốc Quà (thang 10 câu dễ & vui):**\n` +
        `${lines.join("\n")}\n\n` +
        `Khi đạt từ **8/10** trở lên sẽ có hiệu ứng tuyết vàng rơi + chuông Jingle Bells; đạt **10/10** mở khóa danh hiệu **Siêu Sao Giáng Sinh HUPH** 🌟!`,
      mode: "local",
      suggestions: ["Quà còn bao nhiêu suất?", "Có những ngành học nào?"],
    };
  }

  // 4. 6 Majors & custom keychains
  if (
    /(nganh|khoa hoc du lieu|khdl|dinh duong|xet nghiem|phuc hoi|y te cong cong|cong tac xa hoi)/.test(
      norm
    )
  ) {
    const counts = getMajorCounts();
    const lines = MAJORS.map(
      (m) =>
        `• **${m.name}** (${m.shortName}): ${m.keychainDesc} *(${counts[m.slug] ?? 0} lượt)*`
    );
    return {
      reply:
        `🎓 **6 Ngành học HUPH trong HUPH Winter Quest (10 câu vui/ngành):**\n` +
        `${lines.join("\n")}\n\n` +
        `✨ Ngành **Khoa học dữ liệu** có giao diện **Cyber-Christmas** đặc biệt với tuyết rơi + hạt nhị phân \`0/1\` phát sáng Cyan!`,
      mode: "local",
      suggestions: ["Thể lệ chơi thế nào?", "4 mốc quà gồm những gì?"],
    };
  }

  // 5. Forgot QR / duplicate rule / how many plays
  if (
    /(quen ma|mat ma|xem lai|choi may lan|choi lai|trung|msv|sdt|ma sinh vien)/.test(
      norm
    )
  ) {
    return {
      reply:
        `🎫 **Quy định lượt chơi & cách xem lại Mã QR:**\n` +
        `• Mỗi **Mã sinh viên hoặc Số điện thoại** được ghi nhận **1 lượt nhận quà duy nhất** để đảm bảo công bằng cho mọi bạn.\n` +
        `• Nếu bạn đã chơi xong và muốn **xem lại Mã QR**: chỉ cần gõ lại đúng MSV/SĐT ở ô nhập tại Trang chủ, hệ thống sẽ hiện ngay nút **"Xem lại Mã QR của bạn"**!\n` +
        `• Bạn cũng có thể dán trực tiếp mã \`HUPH-XXX-XXX\` vào khung chat này để tôi kiểm tra trạng thái giúp bạn.`,
      mode: "local",
      suggestions: ["Đổi quà ở đâu?", "Quà còn bao nhiêu suất?"],
    };
  }

  // 6. Time limit / scoring rules / how to play
  if (
    /(the le|luat choi|cach choi|thoi gian|bao nhieu giay|20 giay|tinh diem|huong dan|bat dau)/.test(
      norm
    )
  ) {
    return {
      reply:
        `🎄 **Thể lệ HUPH Winter Quest (5 bước siêu nhanh):**\n` +
        `1️⃣ Nhập **Họ tên + MSV (hoặc SĐT)** ở Trang chủ.\n` +
        `2️⃣ Chọn **1 trong 6 ngành học HUPH** bạn yêu thích.\n` +
        `3️⃣ Trả lời **10 câu trắc nghiệm siêu dễ & vui** được **đảo ngẫu nhiên từ kho 60 câu/ngành** (tổng 360 câu) kèm **đảo thứ tự đáp án A/B/C/D** (**20 giây/câu**, mỗi câu chọn 1 lần duy nhất).\n` +
        `4️⃣ Hệ thống tích Đúng/Sai tức thì, hiện giải thích vui và **tự động mở khóa 4 mốc quà** (4 – 6 – 8 – 10 điểm).\n` +
        `5️⃣ Nhận **Mã QR đổi quà + Thiệp Noel điện tử** (có thể tải ảnh chia sẻ Story) và đưa Mã QR cho BTC tại gian hàng!`,
      mode: "local",
      suggestions: ["4 mốc quà gồm những gì?", "Quà còn bao nhiêu suất?"],
    };
  }

  // 7. Where / how to redeem gift
  if (/(doi qua|nhan qua|gian hang|o dau|btc|ban to chuc|quet qr)/.test(norm)) {
    return {
      reply:
        `📍 **Cách nhận quà tại sự kiện HUPH:**\n` +
        `• Sau khi hoàn thành 10 câu hỏi, màn hình sẽ tạo **Mã QR đổi quà duy nhất** (dạng \`HUPH-XXX-XXX\`).\n` +
        `• Bạn chỉ cần mang điện thoại có Mã QR đó (hoặc đọc MSV/SĐT) tới **bàn Ban Tổ Chức tại gian hàng sự kiện HUPH**.\n` +
        `• BTC sẽ quét/nhập mã trên hệ thống quản trị để xác nhận và trao quà tận tay cho bạn!`,
      mode: "local",
      suggestions: ["Quà còn bao nhiêu suất?", "Quên mã QR thì xem lại sao?"],
    };
  }

  // 8. Greeting or general fallback
  return {
    reply:
      `🎅 Ho ho ho! Mình là **Trợ lý Noel AI của HUPH Winter Quest**!\n` +
      `Mình có thể giúp bạn tra cứu nhanh:\n` +
      `• **Thể lệ & cách chơi** (10 câu hỏi vui, 20 giây/câu)\n` +
      `• **4 mốc quà tặng** (4/10, 6/10, 8/10, 10/10) & **tồn kho thực tế**\n` +
      `• **6 ngành học HUPH** & móc khóa thiết kế riêng\n` +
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
    "Hãy trả lời ngắn gọn (tối đa 5-6 dòng), rõ ràng bằng tiếng Việt dựa trên dữ liệu thực tế bên dưới. " +
    "QUY TẮC BẮT BUỘC: TUYỆT ĐỐI KHÔNG tiết lộ hay gợi ý đáp án cho bất kỳ câu hỏi trắc nghiệm nào trong trò chơi.\n\n" +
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
            temperature: 0.4,
            maxOutputTokens: 320,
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
    return {
      reply:
        "🎅 Suỵt! Ông già Noel không được bật mí đáp án câu hỏi đâu nha! 😉\n" +
        "Bộ 60 câu hỏi đều siêu dễ và gần gũi đời thường nên bạn cứ tự tin trải nghiệm nhé. Mình chỉ hỗ trợ **thể lệ, 4 mốc quà, tồn kho và tra mã QR** thôi!",
      mode: "guardrail",
      suggestions: [
        "Thể lệ chơi thế nào?",
        "4 mốc quà gồm những gì?",
        "Quà còn bao nhiêu suất?",
      ],
    };
  }

  // 2. Direct QR lookup always uses deterministic local DB query
  if (/\bHUPH-[A-Z0-9]{3,4}-[A-Z0-9]{3,4}\b/i.test(message)) {
    return generateLocalReply(message);
  }

  // 3. Optional Gemini LLM when GEMINI_API_KEY is configured, with seamless local fallback
  const geminiText = await tryGeminiReply(message, history);
  if (geminiText) {
    return {
      reply: geminiText,
      mode: "gemini",
      suggestions: DEFAULT_SUGGESTIONS.slice(0, 3),
    };
  }

  // 4. Local smart rule + live DB engine
  return generateLocalReply(message);
}
