"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Gift,
  Home,
  QrCode,
  Sparkles,
  Trophy,
  AlertCircle,
  XCircle,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import ChristmasAiChat from "@frontend/components/ChristmasAiChat";
import { savePlayHistoryItem } from "@frontend/lib/playHistory";
import { HuphChristmasLogo } from "@frontend/components/HuphChristmasLogo";
import {
  ChristmasBackgroundScene,
  ChristmasFairyLights,
  CozyFireplaceSticker,
  MajorChristmasSticker,
} from "@frontend/components/ChristmasDecorations";
import type { MajorConfig } from "@database/seeds/majors";

interface RewardInfo {
  id: string;
  tier_name: string;
  min_score: number;
  name: string;
  short_name: string;
  description: string;
  emoji: string;
  stock_remaining: number;
  stock_total: number;
}

interface ReviewItem {
  questionId: string;
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  explanation: string;
}

interface ResultPayload {
  submission: {
    code: string;
    player_name: string;
    student_id: string;
    major_slug: string;
    score: number;
    total_questions: number;
    highest_reward_id: string | null;
    unlocked_rewards: string[];
    duration_seconds: number;
    redeemed: boolean;
    redeemed_at: string | null;
    created_at: string;
  };
  major: MajorConfig | null;
  tierCount: number;
  highestReward: RewardInfo | null;
  reviewItems?: ReviewItem[];
}

export default function ResultPage() {
  const params = useParams();
  const code = String(params.code || "");
  const [data, setData] = useState<ResultPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    let receiptParam = "";
    try {
      const savedReceipt = localStorage.getItem(`huph_receipt_${code}`);
      if (savedReceipt) {
        receiptParam = `?receipt=${encodeURIComponent(savedReceipt)}`;
      }
    } catch {
      // ignore
    }

    fetch(`/api/results/${encodeURIComponent(code)}${receiptParam}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(
            errData.detail || errData.error || "Không tìm thấy Mã QR kết quả."
          );
        }
        return res.json();
      })
      .then((payload: ResultPayload) => {
        setData(payload);
        setLoading(false);
        // Ensure result is also persisted in local device play history
        savePlayHistoryItem({
          code: payload.submission.code,
          playerName: payload.submission.player_name,
          studentId: payload.submission.student_id,
          majorSlug: payload.submission.major_slug,
          score: payload.submission.score,
          totalQuestions: payload.submission.total_questions,
          createdAt: payload.submission.created_at,
        });
        if (payload.highestReward) {
          confetti({
            zIndex: 5,
            particleCount: payload.submission.score === 10 ? 140 : 75,
            spread: 85,
            origin: { y: 0.6 },
            colors: ["#38BDF8", "#FBBF24", "#10B981", "#DC2626"],
          });
        }
      })
      .catch((err) => {
        setError(err.message || "Lỗi tải kết quả.");
        setLoading(false);
      });
  }, [code]);

  const handleCopyCode = () => {
    if (!data) return;
    navigator.clipboard?.writeText(data.submission.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Render a crisp 1080x1350 Story/Facebook share card PNG on an offscreen Canvas
  const handleDownloadShareCard = () => {
    if (!data) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { submission, major, highestReward } = data;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 1350);
    grad.addColorStop(0, major?.theme.bgFrom || "#0F172A");
    grad.addColorStop(0.55, major?.theme.bgVia || "#0B1E3B");
    grad.addColorStop(1, "#090F1E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Decorative stars & binary dust
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.font = "600 22px monospace";
    for (let i = 0; i < 45; i++) {
      const x = (i * 197) % 1040;
      const y = (i * 313) % 1300;
      ctx.fillText(i % 2 === 0 ? "0" : "1", x, y);
    }

    // Outer glowing frame
    ctx.strokeStyle = major?.theme.primary || "#38BDF8";
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 984, 1254);

    // Header
    ctx.textAlign = "center";
    ctx.fillStyle = "#38BDF8";
    ctx.font = "700 30px sans-serif";
    ctx.fillText("TRƯỜNG ĐẠI HỌC Y TẾ CÔNG CỘNG (HUPH)", 540, 145);

    ctx.fillStyle = "#FBBF24";
    ctx.font = "900 58px sans-serif";
    ctx.fillText("HUPH WINTER QUEST", 540, 225);

    ctx.fillStyle = "#E2E8F0";
    ctx.font = "600 30px sans-serif";
    ctx.fillText("🎄 Vui Giáng Sinh – Rinh Quà Xinh 🎁", 540, 285);

    // Score circle
    ctx.beginPath();
    ctx.arc(540, 490, 155, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = submission.score >= 8 ? "#FBBF24" : "#10B981";
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 108px sans-serif";
    ctx.fillText(`${submission.score}/${submission.total_questions}`, 540, 520);

    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 26px sans-serif";
    ctx.fillText("ĐIỂM CHÍNH XÁC", 540, 575);

    // Player Name & Major
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 52px sans-serif";
    ctx.fillText(submission.player_name, 540, 740);

    ctx.fillStyle = major?.theme.primary || "#38BDF8";
    ctx.font = "700 34px sans-serif";
    ctx.fillText(`Ngành: ${major?.name || submission.major_slug}`, 540, 800);

    // Reward Box
    ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
    ctx.fillRect(100, 860, 880, 210);
    ctx.strokeStyle = "#FBBF24";
    ctx.lineWidth = 3;
    ctx.strokeRect(100, 860, 880, 210);

    ctx.fillStyle = "#FBBF24";
    ctx.font = "800 34px sans-serif";
    ctx.fillText(
      highestReward
        ? `${highestReward.emoji} ${highestReward.tier_name}`
        : "🎄 Chúc bạn Giáng sinh an lành!",
      540,
      935
    );

    ctx.fillStyle = "#F8FAFC";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(
      highestReward
        ? highestReward.short_name
        : "Cảm ơn bạn đã tham gia cùng HUPH!",
      540,
      995
    );

    // QR Code Text Footer
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 26px monospace";
    ctx.fillText(`MÃ KẾT QUẢ: ${submission.code}`, 540, 1170);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "500 24px sans-serif";
    ctx.fillText("Merry Christmas & Happy New Year • #HUPHWinterQuest", 540, 1240);

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `HUPH-Winter-Quest-${submission.code}.png`;
    link.href = url;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-6">
        <div className="glass-card rounded-2xl px-8 py-6 text-center">
          <Sparkles className="mx-auto mb-2 h-8 w-8 animate-spin text-amber-400" />
          <p className="text-sm font-semibold text-slate-200">
            Đang tải phiếu quà tặng &amp; Mã QR...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-6">
        <div className="glass-card max-w-md rounded-2xl p-6 text-center">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
          <h1 className="text-lg font-bold text-white">Không tìm thấy kết quả</h1>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            <Home className="h-4 w-4" /> Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const { submission, major, highestReward } = data;
  const soldOut = highestReward && !submission.redeemed && highestReward.stock_remaining <= 0;
  const isVip = submission.score === 10;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0F172A] via-[#0B1B36] to-[#090F1E] pb-16">
      <ChristmasBackgroundScene />
      <SnowfallCanvas
        mode={submission.score >= 9 ? "gold" : "cyber"}
        density={80}
      />

      <ChristmasFairyLights />

      <main className="relative z-10 mx-auto max-w-3xl px-4 pt-6">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/75 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-sky-400 hover:text-white"
          >
            <Home className="h-4 w-4" /> Trang chủ
          </Link>
          <div className="flex items-center gap-2.5">
            <HuphChristmasLogo className="h-9 w-9 shrink-0" />
            <span className="text-xs font-extrabold text-sky-300">
              HUPH WINTER QUEST
            </span>
          </div>
        </div>

        {/* Score & Greeting Card */}
        <div
          className={`glass-card rounded-3xl p-6 sm:p-8 text-center ${
            isVip ? "gold-glow border-amber-400/60" : "cyber-glow"
          }`}
        >
          <div className="mb-3 flex items-center justify-center gap-3">
            <CozyFireplaceSticker className="h-11 w-11 shrink-0" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3.5 py-1 text-xs font-extrabold text-amber-300 border border-amber-400/40">
              <Trophy className="h-3.5 w-3.5" />
              {isVip
                ? "DANH HIỆU: SIÊU SAO GIÁNG SINH HUPH 🌟"
                : highestReward
                ? highestReward.tier_name.toUpperCase()
                : "CẢM ƠN BẠN ĐÃ THAM GIA 🎄"}
            </div>
            <MajorChristmasSticker
              majorSlug={submission.major_slug}
              className="h-11 w-11 shrink-0 animate-float-slow"
            />
          </div>

          <h1 className="font-serif mt-2 text-2xl sm:text-3xl font-bold text-white">
            Chúc mừng {submission.player_name}!
          </h1>

          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Ngành:{" "}
            <strong style={{ color: major?.theme.primary || "#38BDF8" }}>
              {major?.name || submission.major_slug}
            </strong>{" "}
            • Mã sinh viên:{" "}
            <strong className="font-mono text-slate-100">
              {submission.student_id}
            </strong>{" "}
            • Thời gian: <strong>{submission.duration_seconds}s</strong>
          </p>

          {/* Big Score Badge */}
          <div className="my-6 flex justify-center">
            <div
              className={`flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 bg-slate-950/80 shadow-2xl ${
                submission.score >= 9
                  ? "border-amber-400 shadow-amber-500/30"
                  : highestReward
                  ? "border-emerald-400 shadow-emerald-500/25"
                  : "border-slate-500"
              }`}
            >
              <span className="text-4xl font-black text-white">
                {submission.score}
                <span className="text-xl text-slate-400">
                  /{submission.total_questions}
                </span>
              </span>
              <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Điểm số
              </span>
            </div>
          </div>

          {highestReward ? (
            <div className="mx-auto mb-5 max-w-sm rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
              <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-200">
                <Gift className="h-4 w-4" />
                {submission.redeemed ? "Quà đã nhận" : "Quà ở mốc cao nhất"}
                {" · "}{submission.unlocked_rewards.length}/{data.tierCount} mốc
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-white">
                {highestReward.emoji} {highestReward.name}
              </h2>
              {soldOut && (
                <p className="mt-2 text-sm text-amber-200">
                  Quà ở mốc này đã hết. Vui lòng liên hệ BTC tại gian hàng.
                </p>
              )}
            </div>
          ) : (
            <p className="mb-5 text-sm text-slate-300">
              Bạn chưa mở được mốc quà nào. Cảm ơn bạn đã tham gia cùng HUPH!
            </p>
          )}

          {/* QR Code Box for BTC Redemption */}
          <div className="mx-auto max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900/85 p-5">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-sky-300">
                <QrCode className="h-4 w-4" /> {highestReward ? "Mã QR đổi quà" : "Mã kết quả"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  submission.redeemed
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                    : "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                }`}
              >
                {submission.redeemed ? "✓ Đã nhận quà" : !highestReward ? "Chưa đạt mốc" : soldOut ? "Hết quà" : "Chưa đổi quà"}
              </span>
            </div>

            <div className="mx-auto inline-block max-w-full rounded-2xl bg-white p-3.5 shadow-inner">
              <QRCodeSVG
                value={submission.code}
                size={180}
                className="h-auto max-w-full"
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-base sm:text-lg font-black tracking-wider text-amber-300">
                {submission.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
                title="Sao chép mã"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            {copied && (
              <p className="mt-1 text-xs font-semibold text-emerald-400">
                Đã sao chép mã đổi quà!
              </p>
            )}
            <p className="mt-2 text-[11px] text-slate-400">
              {highestReward && !submission.redeemed && !soldOut
                ? "Đưa mã QR cho BTC tại gian hàng HUPH. Quà được phát theo thứ tự đổi mã, đến khi hết kho."
                : "Bạn có thể dùng mã này để xem lại kết quả."}
            </p>
          </div>

          {/* Share / Download Button */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownloadShareCard}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:brightness-110 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Tải ảnh thiệp chia sẻ Story / Facebook
            </button>
          </div>
        </div>

        {/* Electronic Christmas Greeting Card */}
        <section className="mt-6 rounded-3xl border border-red-500/40 bg-gradient-to-br from-red-950/60 via-slate-900/90 to-emerald-950/60 p-6 text-center shadow-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
            💌 Thiệp Chúc Mừng Giáng Sinh Điện Tử HUPH
          </p>
          <p className="font-serif mt-3 text-base sm:text-lg font-bold text-white leading-relaxed">
            “Thân gửi <span className="text-amber-300">{submission.player_name}</span>, chúc bạn một mùa Giáng sinh an lành, rực rỡ niềm vui, luôn tràn đầy sức khỏe và thật nhiều kỷ niệm đáng nhớ cùng Trường Đại học Y tế Công cộng!”
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5" /> Ghi nhận lúc {submission.created_at}
          </p>
        </section>

        {/* Collapsible Answer & Explanation Review */}
        {Array.isArray(data.reviewItems) && data.reviewItems.length > 0 && (
          <section className="mt-6 glass-card rounded-3xl p-5 sm:p-6">
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-sky-400 shrink-0" />
                <div>
                  <h2 className="font-serif text-base sm:text-lg font-bold text-white">
                    Xem lại {data.reviewItems.length} câu hỏi &amp; giải thích
                  </h2>
                  <p className="text-xs text-slate-400">
                    Đối chiếu đáp án bạn đã chọn và kiến thức chuyên ngành
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-sky-300 shrink-0">
                {showReview ? (
                  <>
                    Thu gọn <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Mở xem <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </span>
            </button>

            {showReview && (
              <div className="mt-4 space-y-3 border-t border-slate-700/70 pt-4">
                {data.reviewItems.map((item, idx) => (
                  <div
                    key={item.questionId}
                    className={`rounded-2xl border p-4 text-left ${
                      item.isCorrect
                        ? "border-emerald-500/35 bg-emerald-950/20"
                        : "border-red-500/35 bg-red-950/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-serif text-sm sm:text-base font-bold text-white leading-snug">
                        <span className="font-sans text-xs font-extrabold text-sky-400 mr-1.5">
                          Câu {idx + 1}:
                        </span>
                        {item.question}
                      </p>
                      {item.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
                      )}
                    </div>
                    <div className="mt-2 space-y-1 text-xs">
                      <p className={item.isCorrect ? "text-emerald-300" : "text-red-300"}>
                        <strong>Bạn chọn:</strong> {item.selectedOption}
                      </p>
                      {!item.isCorrect && (
                        <p className="text-emerald-300">
                          <strong>Đáp án đúng:</strong> {item.correctOption}
                        </p>
                      )}
                      {item.explanation && (
                        <p className="pt-1 text-slate-300 leading-relaxed">
                          💡 {item.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
      <ChristmasAiChat />
    </div>
  );
}
