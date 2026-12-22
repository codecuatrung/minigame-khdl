"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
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
  Image as ImageIcon,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  AlertCircle,
  X,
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
  FestiveButtonOrnaments,
  FestiveCardTrim,
  MajorChristmasSticker,
} from "@frontend/components/ChristmasDecorations";
import { RewardStickerIcon } from "@frontend/components/RewardIcon";
import {
  ChristmasClickSnowburst,
  ChristmasCursorSparkle,
  ChristmasViewportFrame,
  triggerSnowburstFromEvent,
} from "@frontend/components/ChristmasInteractiveEffects";
import {
  renderChristmasShareCardDataUrl,
  slugifyCardFilename,
  type ShareCardFormat,
} from "@frontend/lib/christmasCardExporter";
import { playBellChime } from "@frontend/lib/sound";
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
  effectiveGift?: {
    kind: "exact" | "combo" | "downgrade" | "stamp";
    deductRewardIds: string[];
    label: string;
    shortLabel: string;
    emoji: string;
    fallbackNote: string | null;
  } | null;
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
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardFormat, setCardFormat] = useState<ShareCardFormat>("feed");
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const siteQrRef = useRef<HTMLCanvasElement | null>(null);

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

  const generateCard = useCallback(
    async (format: ShareCardFormat): Promise<string | null> => {
      if (!data) return null;
      setGeneratingCard(true);
      setShareStatus("");
      try {
        const siteQrDataUrl = siteQrRef.current?.toDataURL("image/png") || undefined;
        const url = await renderChristmasShareCardDataUrl({
          playerName: data.submission.player_name,
          majorSlug: data.submission.major_slug,
          major: data.major,
          score: data.submission.score,
          totalQuestions: data.submission.total_questions,
          durationSeconds: data.submission.duration_seconds,
          highestReward: data.highestReward,
          unlockedCount: data.submission.unlocked_rewards.length,
          tierCount: data.tierCount,
          format,
          siteQrDataUrl,
        });
        setCardPreviewUrl(url);
        return url;
      } catch {
        setShareStatus("Không thể tạo ảnh thiệp lúc này, bạn thử lại nhé.");
        return null;
      } finally {
        setGeneratingCard(false);
      }
    },
    [data]
  );

  const handleOpenCardModal = async (format: ShareCardFormat = "feed") => {
    setCardFormat(format);
    setShowCardModal(true);
    await generateCard(format);
  };

  const handleSwitchFormat = async (format: ShareCardFormat) => {
    setCardFormat(format);
    await generateCard(format);
  };

  const handleDownloadShareCard = async (format: ShareCardFormat = cardFormat) => {
    if (!data) return;
    const url =
      showCardModal && format === cardFormat && cardPreviewUrl
        ? cardPreviewUrl
        : await generateCard(format);
    if (!url) return;

    const safeName = slugifyCardFilename(data.submission.player_name);
    const suffix = format === "story" ? "Story-9x16" : "Facebook-4x5";
    const link = document.createElement("a");
    link.download = `Thiep-Giang-Sinh-HUPH-${safeName}-${suffix}.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShareStatus("Đã lưu ảnh thiệp PNG về máy! Bạn có thể đăng ngay lên Facebook / Story.");
  };

  const buildPublicShareUrl = () => {
    if (!data) return "https://huphminigame.vercel.app";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://huphminigame.vercel.app";
    const params = new URLSearchParams({
      name: data.submission.player_name,
      major: data.submission.major_slug,
      score: String(data.submission.score),
      total: String(data.submission.total_questions),
      time: String(data.submission.duration_seconds),
      ...(data.highestReward
        ? {
            tier: data.highestReward.tier_name,
            reward: data.highestReward.name,
          }
        : {}),
    });
    return `${origin}/share?${params.toString()}`;
  };

  const handleShareZalo = async () => {
    if (!data) return;
    const shareUrl = buildPublicShareUrl();
    const shareText = `🎄 Mình vừa đạt ${data.submission.score}/${data.submission.total_questions} điểm tại HUPH Winter Quest 2026! Bấm vào thiệp để chơi cùng mình nha: ${shareUrl}`;

    // On mobile browsers supporting Web Share API, sharing the rich /share URL lets user pick Zalo directly -> Zalo renders clickable card with OG image!
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Thiệp Giáng Sinh HUPH của ${data.submission.player_name}`,
          text: `🎄 Mình vừa đạt ${data.submission.score}/${data.submission.total_questions} điểm tại HUPH Winter Quest 2026!`,
          url: shareUrl,
        });
        setShareStatus("Đã mở bảng chia sẻ — chọn Zalo để gửi thiệp có sẵn ảnh & link bấm vào web!");
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }

    // Desktop fallback: copy the clickable rich-preview link + open Zalo Web
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // ignore
    }
    window.open("https://chat.zalo.me/", "_blank", "noopener,noreferrer");
    setShareStatus(
      "Đã copy link thiệp Zalo (kèm ảnh preview động)! Dán (Ctrl+V) vào khung chat hoặc Nhật ký Zalo là hiện ảnh bấm vào web ngay."
    );
  };

  const handleNativeShareCard = async () => {
    if (!data) return;
    const url = cardPreviewUrl || (await generateCard(cardFormat));
    if (!url) return;

    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const safeName = slugifyCardFilename(data.submission.player_name);
      const file = new File(
        [blob],
        `Thiep-Giang-Sinh-HUPH-${safeName}.png`,
        { type: "image/png" }
      );

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: "Thiệp Giáng Sinh HUPH Winter Quest 2026",
          text: `Mình vừa đạt ${data.submission.score}/${data.submission.total_questions} điểm tại HUPH Winter Quest 2026! Thử sức cùng mình tại https://huphminigame.vercel.app 🎄🎁`,
          files: [file],
        });
        setShareStatus("Đã mở bảng chia sẻ mạng xã hội!");
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
    }

    // Fallback: download PNG directly if browser doesn't support native file sharing
    await handleDownloadShareCard(cardFormat);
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

  const { submission, major, highestReward, effectiveGift } = data;
  const isVip = submission.score === 10;

  return (
    <div className="relative min-h-screen bg-[#060D1C] pb-16">
      <ChristmasViewportFrame />
      <ChristmasCursorSparkle />
      <ChristmasClickSnowburst />
      <ChristmasBackgroundScene accentColor={major?.theme.primary} />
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
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-extrabold text-emerald-200 hover:border-emerald-300 hover:bg-emerald-500/25 hover:text-white"
          >
            <Home className="h-4 w-4" /> Người chơi tiếp theo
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
          className={`glass-card relative rounded-3xl p-6 sm:p-8 text-center ${
            isVip ? "gold-glow border-amber-400/60" : "cyber-glow"
          }`}
        >
          <FestiveCardTrim
            variant="panel"
            accentColor={major?.theme.primary || "#FBBF24"}
          />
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
                {submission.redeemed
                  ? "Quà đã nhận"
                  : effectiveGift && effectiveGift.kind !== "exact"
                  ? "Quà tự động quy đổi theo kho"
                  : "Quà ở mốc cao nhất"}
                {" · "}{submission.unlocked_rewards.length}/{data.tierCount} mốc
              </p>
              <h2 className="mt-1.5 flex items-center justify-center gap-2.5 text-xl font-extrabold text-white">
                <RewardStickerIcon
                  rewardId={
                    effectiveGift?.kind === "downgrade"
                      ? effectiveGift.deductRewardIds[0] ?? highestReward.id
                      : highestReward.id
                  }
                  kind={effectiveGift?.kind ?? "exact"}
                  emoji={effectiveGift?.emoji || highestReward.emoji}
                  size="md"
                />
                <span>{effectiveGift ? effectiveGift.label : highestReward.name}</span>
              </h2>
              {!submission.redeemed && effectiveGift?.fallbackNote && (
                <p className="mt-2 text-xs leading-relaxed text-amber-200/95">
                  {effectiveGift.fallbackNote}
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
                {submission.redeemed ? "✓ Đã nhận quà" : !highestReward ? "Chưa đạt mốc" : effectiveGift?.kind === "stamp" ? "Con dấu BTC" : "Chưa đổi quà"}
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
              {highestReward && !submission.redeemed
                ? "Đưa mã QR cho BTC tại gian hàng HUPH để nhận quà (tự động quy đổi xuống mốc kế tiếp hoặc con dấu BTC nếu mốc trên hết kho)."
                : "Bạn có thể dùng mã này để xem lại kết quả."}
            </p>
          </div>

          {/* Share / Download Christmas Greeting Card Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                playBellChime(true);
                handleOpenCardModal("feed");
              }}
              className="cta-shimmer festive-cta relative inline-flex items-center gap-2 rounded-2xl px-10 py-3.5 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              <FestiveButtonOrnaments />
              <ImageIcon className="relative z-10 h-4 w-4 text-amber-200" />
              <span className="relative z-10">
                Xem &amp; Lưu Thiệp Giáng Sinh (Đăng MXH)
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                handleDownloadShareCard("story");
              }}
              disabled={generatingCard}
              className="festive-nav-btn inline-flex items-center gap-2 rounded-2xl px-4 py-3.5 text-xs sm:text-sm font-bold text-sky-200 hover:text-white disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4 text-sky-300" />
              Tải nhanh khổ Story (9:16)
            </button>
          </div>
          <p className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Thiệp đăng MXH tự động ẩn Mã QR đổi quà &amp; MSSV để bảo vệ phần quà của bạn.
          </p>
        </div>

        {/* Electronic Christmas Greeting Card */}
        <section className="relative mt-6 rounded-3xl border border-red-500/40 bg-gradient-to-br from-red-950/60 via-slate-900/90 to-emerald-950/60 p-6 text-center shadow-xl">
          <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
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
      {/* Social Christmas Greeting Card Preview & Export Modal */}
      {showCardModal && (
        <div
          onClick={() => setShowCardModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card cyber-glow relative flex max-h-[92vh] w-full max-w-xl flex-col rounded-3xl p-5 sm:p-6 text-center"
          >
            <button
              type="button"
              onClick={() => setShowCardModal(false)}
              aria-label="Đóng xem trước thiệp"
              className="absolute right-4 top-4 rounded-xl border border-slate-700 bg-slate-900/85 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              🎄 Xuất Thiệp Chúc Mừng &amp; Khoe Thành Tích
            </p>
            <h3 className="font-serif mt-1 text-lg sm:text-xl font-bold text-white">
              Thiệp Giáng Sinh HUPH của {submission.player_name}
            </h3>

            {/* Format switcher */}
            <div className="mt-3 inline-flex self-center rounded-xl border border-slate-700 bg-slate-900/80 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleSwitchFormat("feed")}
                className={`rounded-lg px-3.5 py-1.5 transition cursor-pointer ${
                  cardFormat === "feed"
                    ? "bg-amber-400 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Facebook / Feed (4:5)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchFormat("story")}
                className={`rounded-lg px-3.5 py-1.5 transition cursor-pointer ${
                  cardFormat === "story"
                    ? "bg-amber-400 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Story / TikTok (9:16)
              </button>
            </div>

            {/* Live High-Res Preview */}
            <div className="mt-4 flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/75 p-2">
              {generatingCard || !cardPreviewUrl ? (
                <div className="flex flex-col items-center gap-2 py-12 text-xs text-slate-300">
                  <Sparkles className="h-7 w-7 animate-spin text-amber-400" />
                  <span>Đang vẽ thiệp Giáng sinh độ nét cao...</span>
                </div>
              ) : (
                <img
                  src={cardPreviewUrl}
                  alt="Xem trước Thiệp Giáng Sinh HUPH"
                  className="max-h-[48vh] w-auto rounded-xl object-contain shadow-2xl"
                />
              )}
            </div>

            {shareStatus && (
              <p className="mt-2.5 text-xs font-semibold text-emerald-300">
                {shareStatus}
              </p>
            )}

            {/* Download & Share Actions */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={generatingCard || !cardPreviewUrl}
                onClick={(e) => {
                  triggerSnowburstFromEvent(e);
                  handleDownloadShareCard(cardFormat);
                }}
                className="cta-shimmer festive-cta relative inline-flex items-center gap-2 rounded-2xl px-9 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <FestiveButtonOrnaments />
                <Download className="relative z-10 h-4 w-4 text-amber-200" />
                <span className="relative z-10">Lưu file ảnh PNG</span>
              </button>

              <button
                type="button"
                disabled={generatingCard || !cardPreviewUrl}
                onClick={handleShareZalo}
                className="inline-flex items-center gap-2 rounded-2xl border border-sky-400/60 bg-[#0068FF] px-5 py-3 text-sm font-extrabold text-white shadow-[0_0_20px_rgba(0,104,255,0.4)] transition hover:bg-[#0056D6] disabled:opacity-60 cursor-pointer"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white text-[11px] font-black text-[#0068FF]">
                  Z
                </span>
                Chia sẻ Zalo
              </button>

              <button
                type="button"
                disabled={generatingCard || !cardPreviewUrl}
                onClick={handleNativeShareCard}
                className="festive-nav-btn inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-amber-200 hover:text-white disabled:opacity-60 cursor-pointer"
              >
                <Share2 className="h-4 w-4 text-amber-300" />
                Gửi ảnh MXH
              </button>
            </div>

            <p className="mt-2 text-[11px] text-slate-400">
              🔒 Đã ẩn Mã QR đổi quà &amp; MSSV — an toàn tuyệt đối khi đăng công khai!
            </p>
          </div>
        </div>
      )}

      {/* Offscreen QR canvas embedded into exported PNG cards ("Quét chơi ngay") */}
      <div className="hidden" aria-hidden="true">
        <QRCodeCanvas
          ref={siteQrRef}
          value="https://huphminigame.vercel.app"
          size={180}
          level="M"
          includeMargin
        />
      </div>

      <ChristmasAiChat />
    </div>
  );
}
