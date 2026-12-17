"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "local" | "gemini" | "guardrail";
  suggestions?: string[];
}

const INITIAL_MESSAGE: ChatMsg = {
  id: "welcome",
  role: "assistant",
  content:
    "🎅 Mình là **Trợ lý Noel** của **HUPH Winter Quest**. Mình có thể giải thích thể lệ, giới thiệu 6 ngành học hoặc tra mã QR của bạn. Quà ở mỗi mốc sẽ được bật mí khi bạn đạt đủ điểm!",
  mode: "local",
  suggestions: [
    "Thể lệ chơi thế nào?",
    "Có đảo câu hỏi & đáp án không?",
    "Bao nhiêu điểm thì mở quà?",
    "Quà còn bao nhiêu suất?",
  ],
};

// Safe inline markdown renderer for **bold**, *italic*, and `code` (no dangerouslySetInnerHTML)
function renderFormattedText(text: string) {
  return text.split("\n").map((line, lineIdx) => {
    if (!line.trim()) {
      return <div key={lineIdx} className="h-1.5" />;
    }
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
    return (
      <p key={lineIdx} className={lineIdx > 0 ? "mt-1" : undefined}>
        {tokens.map((tok, i) => {
          if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
            return (
              <strong key={i} className="font-bold text-white">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
            return (
              <em key={i} className="italic text-slate-300">
                {tok.slice(1, -1)}
              </em>
            );
          }
          if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
            return (
              <code
                key={i}
                className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-amber-300"
              >
                {tok.slice(1, -1)}
              </code>
            );
          }
          return <span key={i}>{tok}</span>;
        })}
      </p>
    );
  });
}

export default function ChristmasAiChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
    };

    const priorHistory = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          history: priorHistory,
        }),
      });
      const data = await res.json();
      const assistantMsg: ChatMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content:
          data.reply ||
          data.detail ||
          "Xin lỗi, trợ lý đang bận một chút. Bạn thử hỏi lại nhé!",
        mode: data.mode || "local",
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: "Không kết nối được tới máy chủ. Vui lòng thử lại sau nhé!",
          mode: "local",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const latestSuggestions =
    [...messages].reverse().find((m) => m.role === "assistant")?.suggestions ||
    [];

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="mb-3 flex h-[480px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-3xl border border-sky-400/45 bg-slate-950/95 shadow-[0_0_40px_rgba(56,189,248,0.28)] backdrop-blur-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-slate-900 via-[#0e2240] to-slate-900 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/40 text-lg">
                  🎅
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold text-white">
                      Trợ lý Noel HUPH AI
                    </h3>
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <p className="text-[11px] text-sky-300">
                    Check nhanh thể lệ • Tồn kho • Mã QR
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMessages([INITIAL_MESSAGE])}
                    aria-label="Làm mới cuộc trò chuyện"
                    title="Làm mới cuộc trò chuyện"
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng khung chat"
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-xs leading-relaxed"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === "user"
                        ? "rounded-br-md bg-gradient-to-r from-sky-500 to-cyan-500 font-semibold text-slate-950"
                        : "rounded-bl-md border border-slate-700/80 bg-slate-900/90 text-slate-200"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p>{msg.content}</p>
                    ) : (
                      <>
                        {renderFormattedText(msg.content)}
                        {msg.mode && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500">
                            <Bot className="h-3 w-3" />
                            <span>
                              {msg.mode === "gemini"
                                ? "Gemini AI • Live DB"
                                : msg.mode === "guardrail"
                                ? "Chế độ chống lộ đáp án"
                                : "Trợ lý tức thì • Live DB"}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sky-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 animate-spin" />
                      Đang tra cứu...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Suggestion Chips */}
            {latestSuggestions.length > 0 && !sending && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-800/80 bg-slate-900/60 px-3 py-2">
                {latestSuggestions.slice(0, 4).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25 hover:text-white cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-slate-800 bg-slate-950 px-3 py-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi thể lệ, mốc quà, hoặc nhập mã HUPH-..."
                maxLength={500}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Gửi câu hỏi"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-slate-950 transition hover:bg-sky-400 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Đóng trợ lý" : "Hỏi Trợ lý Noel AI"}
        aria-expanded={open}
        className="ml-auto flex items-center gap-2 rounded-full border border-sky-400/60 bg-gradient-to-r from-[#0F172A] via-[#13294B] to-[#1E3A5F] p-3 sm:px-4 text-xs sm:text-sm font-extrabold text-white shadow-[0_0_24px_rgba(56,189,248,0.45)] cursor-pointer"
      >
        {open ? (
          <>
            <X className="h-4 w-4 text-sky-300" />
            <span>Đóng trợ lý</span>
          </>
        ) : (
          <>
            <span className="hidden text-base leading-none sm:inline">🎅</span>
            <span className="hidden sm:inline">Hỏi Trợ lý Noel AI</span>
            <MessageCircle className="h-4 w-4 text-sky-300" />
          </>
        )}
      </motion.button>
    </div>
  );
}
