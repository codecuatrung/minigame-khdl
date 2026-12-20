"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  Clock,
  Volume2,
  VolumeX,
  Sparkles,
  AlertCircle,
  Shuffle,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import RewardProgressBar, { type Milestone } from "@frontend/components/RewardProgressBar";
import QuestionCard, { type QuizQuestion } from "@frontend/components/QuestionCard";
import GiftModal from "@frontend/components/GiftModal";
import {
  ChristmasBackgroundScene,
  ChristmasFairyLights,
  ChristmasFxToggle,
  MajorChristmasSticker,
} from "@frontend/components/ChristmasDecorations";
import {
  ChristmasClickSnowburst,
  ChristmasCursorSparkle,
  ChristmasViewportFrame,
} from "@frontend/components/ChristmasInteractiveEffects";
import { getMajorBySlug, type MajorConfig } from "@database/seeds/majors";
import type { RewardDTO } from "@backend/application/quizService";
import {
  playCorrectSound,
  playUnlockSound,
  playWrongSound,
} from "@frontend/lib/sound";
import {
  clearPlayerInfo,
  loadPlayerInfo,
  sanitizePlayerNameInput,
  sanitizeStudentIdInput,
  savePlayHistoryItem,
  savePlayerInfo,
  validatePlayerInput,
} from "@frontend/lib/playHistory";

const QUESTION_TIME_LIMIT = 20;

const MAJOR_COMBO_QUOTES: Record<string, Record<number, string>> = {
  "data-science": {
    3: "🔥 Combo ×3 · Chuẩn dân Data, chạy không một lỗi!",
    5: "⚡ Combo ×5 · Não xử lý nhanh hơn cả GPU!",
    7: "🚀 Combo ×7 · Thần đồng AI đêm Giáng sinh!",
    10: "👑 PERFECT 10/10 · Huyền thoại KHDL HUPH!",
  },
  nutrition: {
    3: "🔥 Combo ×3 · Chuẩn gu ăn khỏe mùa Noel!",
    5: "⚡ Combo ×5 · Bậc thầy thực đơn Giáng sinh!",
    7: "🚀 Combo ×7 · Chuyên gia Dinh dưỡng siêu cấp!",
    10: "👑 PERFECT 10/10 · Vua Dinh dưỡng HUPH!",
  },
  "medical-lab": {
    3: "🔥 Combo ×3 · Soi chuẩn từng tế bào!",
    5: "⚡ Combo ×5 · Phản ứng dương tính với điểm 10!",
    7: "🚀 Combo ×7 · Cao thủ phòng Lab mùa đông!",
    10: "👑 PERFECT 10/10 · Chuẩn xác 100% không sai số!",
  },
  rehab: {
    3: "🔥 Combo ×3 · Phản xạ dẻo dai cực mượt!",
    5: "⚡ Combo ×5 · Năng lượng vận động đỉnh cao!",
    7: "🚀 Combo ×7 · Bậc thầy Phục hồi đêm Noel!",
    10: "👑 PERFECT 10/10 · Siêu sao PHCN HUPH!",
  },
  "public-health": {
    3: "🔥 Combo ×3 · Chuẩn tinh thần Y tế Công cộng!",
    5: "⚡ Combo ×5 · Lan tỏa năng lượng xanh cực đỉnh!",
    7: "🚀 Combo ×7 · Thủ lĩnh sức khỏe cộng đồng!",
    10: "👑 PERFECT 10/10 · Biểu tượng YTCC HUPH!",
  },
  "social-work": {
    3: "🔥 Combo ×3 · Ấm áp chuẩn Công tác xã hội!",
    5: "⚡ Combo ×5 · Lan tỏa yêu thương cực mạnh!",
    7: "🚀 Combo ×7 · Sứ giả Giáng sinh HUPH!",
    10: "👑 PERFECT 10/10 · Trái tim vàng HUPH!",
  },
};

function getComboBannerText(majorSlug: string, streakCount: number): string | null {
  const map = MAJOR_COMBO_QUOTES[majorSlug] || MAJOR_COMBO_QUOTES["data-science"];
  return map[streakCount] || null;
}

export default function PlayQuizPage() {
  const params = useParams();
  const router = useRouter();
  const majorSlug = String(params.major || "data-science");
  const fallbackMajor = getMajorBySlug(majorSlug);
  const activeQuizKey = `huph_active_quiz_v3_${majorSlug}`;

  const [major, setMajor] = useState<MajorConfig | undefined>(fallbackMajor);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [liveRewards, setLiveRewards] = useState<Milestone[]>([]);
  const [revealed, setRevealed] = useState<RewardDTO[]>([]);
  const [revealing, setRevealing] = useState(false);
  const [poolSize, setPoolSize] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [playerName, setPlayerName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [needPlayerInfo, setNeedPlayerInfo] = useState(false);
  const [inlineError, setInlineError] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_LIMIT);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answers, setAnswers] = useState<
    Array<{ questionId: string; selectedIndex: number }>
  >([]);
  const answersRef = useRef<Array<{ questionId: string; selectedIndex: number }>>([]);
  const answeredLockRef = useRef(false);
  const nextLockRef = useRef(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeRewardModal, setActiveRewardModal] = useState<RewardDTO | null>(
    null
  );
  const [toastText, setToastText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const startTimeRef = useRef<number>(Date.now());

  // Load player info from sessionStorage or localStorage fallback
  useEffect(() => {
    const saved = loadPlayerInfo();
    if (saved) {
      const check = validatePlayerInput(saved.playerName, saved.studentId);
      if (check.ok) {
        setPlayerName(check.playerName);
        setStudentId(check.studentId);
        setNeedPlayerInfo(false);
        return;
      }
    }
    setNeedPlayerInfo(true);
  }, []);

  // Load shuffled questions from backend API (SQLite DB) with AbortController & session recovery
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");

    // Restore in-progress quiz if user refreshed mid-game so no progress is lost
    try {
      const savedActive = sessionStorage.getItem(activeQuizKey);
      if (savedActive) {
        const parsed = JSON.parse(savedActive);
        if (
          parsed &&
          parsed.studentId === loadPlayerInfo()?.studentId &&
          Array.isArray(parsed.questions) &&
          parsed.questions.length > 0 &&
          typeof parsed.currentIndex === "number" &&
          parsed.currentIndex < parsed.questions.length
        ) {
          setMajor(parsed.major || fallbackMajor);
          setQuestions(parsed.questions);
          if (Array.isArray(parsed.liveRewards) && parsed.liveRewards.length > 0) {
            setLiveRewards(parsed.liveRewards);
          }
          setRevealed(parsed.revealed || []);
          setPoolSize(Number(parsed.poolSize));
          setCurrentIndex(parsed.currentIndex);
          setScore(Number(parsed.score || 0));
          const restoredAnswers = Array.isArray(parsed.answers) ? parsed.answers : [];
          setAnswers(restoredAnswers);
          answersRef.current = restoredAnswers;
          startTimeRef.current = Number(parsed.startedAt || Date.now());
          const last = restoredAnswers[parsed.currentIndex];
          answeredLockRef.current = Boolean(last);
          if (last) {
            const order = parsed.questions[parsed.currentIndex].optionOrder;
            setIsAnswered(true);
            setTimedOut(last.selectedIndex === -1);
            setSelectedOption(order.indexOf(last.selectedIndex));
          }
          nextLockRef.current = false;
          setLoading(false);
          return () => {
            cancelled = true;
            controller.abort();
          };
        }
      }
    } catch {
      // ignore corrupted session snapshot
    }

    const storageKey = `huph_seen_q_${majorSlug}`;
    let seenIds: string[] = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          seenIds = parsed.filter((id): id is string => typeof id === "string");
        }
      }
    } catch {
      seenIds = [];
    }

    const params = new URLSearchParams({ major: majorSlug, count: "10" });
    if (seenIds.length > 0) {
      params.set("exclude", seenIds.join(","));
    }

    fetch(`/api/questions?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || data.error || "Không tìm thấy ngành học này.");
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const drawn: QuizQuestion[] = data.questions || [];
        const totalPool = Number(data.poolSize || drawn.length);
        setLiveRewards(data.rewards);
        setRevealed([]);
        setMajor(data.major);
        setQuestions(drawn);
        setPoolSize(totalPool);
        answersRef.current = [];
        setAnswers([]);
        answeredLockRef.current = false;
        nextLockRef.current = false;
        startTimeRef.current = Date.now();
        setLoading(false);

        // Remember recently drawn IDs so subsequent plays on this device get fresh non-repeating questions
        try {
          const maxRemember = Math.max(0, totalPool - drawn.length);
          const merged = [...seenIds, ...drawn.map((q) => q.id)];
          const uniqueRecent = Array.from(new Set(merged));
          const trimmed =
            maxRemember > 0 ? uniqueRecent.slice(-maxRemember) : [];
          localStorage.setItem(storageKey, JSON.stringify(trimmed));
        } catch {
          // ignore localStorage quota errors
        }
      })
      .catch((err) => {
        if (cancelled || (err instanceof Error && err.name === "AbortError")) return;
        setLoadError(err.message || "Lỗi tải bộ câu hỏi.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [majorSlug, fallbackMajor, activeQuizKey]);

  const triggerConfetti = useCallback((tierIndex: number) => {
    if (tierIndex >= 2) {
      const end = Date.now() + 1800;
      const frame = () => {
        confetti({
          zIndex: 40,
          particleCount: 5,
          angle: 60,
          spread: 65,
          origin: { x: 0, y: 0.7 },
          colors: ["#FBBF24", "#38BDF8", "#DC2626", "#10B981"],
        });
        confetti({
          zIndex: 40,
          particleCount: 5,
          angle: 120,
          spread: 65,
          origin: { x: 1, y: 0.7 },
          colors: ["#FBBF24", "#38BDF8", "#DC2626", "#10B981"],
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    } else if (tierIndex === 1) {
      confetti({
        zIndex: 40,
        particleCount: 95,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#FBBF24", "#FDE68A", "#F59E0B", "#FFFFFF"],
      });
    } else {
      confetti({
        zIndex: 40,
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#38BDF8", "#10B981", "#FBBF24", "#DC2626"],
      });
    }
  }, []);

  const currentQuestion = questions[currentIndex];

  // Persist the current answer as well as the unlocked gifts, including on the last question.
  useEffect(() => {
    if (loading || needPlayerInfo || !studentId || !questions.length || submitting) return;
    try {
      sessionStorage.setItem(activeQuizKey, JSON.stringify({
        studentId, major, questions, liveRewards, revealed, poolSize,
        currentIndex, score, answers, startedAt: startTimeRef.current,
      }));
    } catch {
      // Storage is optional on shared devices.
    }
  }, [activeQuizKey, loading, needPlayerInfo, studentId, major, questions, liveRewards,
      revealed, poolSize, currentIndex, score, answers, submitting]);

  // Locked rewards are absent from the initial response and the browser's saved game.
  useEffect(() => {
    if (loading || !score || needPlayerInfo) return;
    const index = liveRewards.findLastIndex((r) => score >= r.min_score);
    if (index < 0 || revealed.some((r) => r.id === liveRewards[index].id)) return;

    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 4000);
    setRevealing(true);
    fetch("/api/rewards/reveal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ majorSlug, answers }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const { unlocked }: { unlocked: RewardDTO[] } = await res.json();
        if (cancelled) return;
        const gift = unlocked.find((r) => r.id === liveRewards[index].id);
        if (!gift) throw new Error();
        setRevealing(false);
        setRevealed(unlocked);
        setActiveRewardModal(gift);
        triggerConfetti(index);
        playUnlockSound(index, soundEnabled);
      })
      .catch(() => {
        if (cancelled) return;
        setToastText("Chưa tải được quà. Bạn có thể xem lại ở trang kết quả.");
        setTimeout(() => setToastText(null), 3500);
      })
      .finally(() => {
        clearTimeout(timer);
        if (!cancelled) setRevealing(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [majorSlug, score, answers, liveRewards, revealed, loading, needPlayerInfo, soundEnabled, triggerConfetti]);

  // Countdown timer per question (20s)
  useEffect(() => {
    if (loading || needPlayerInfo || !currentQuestion || isAnswered) return;

    if (timeLeft <= 0) {
      if (answeredLockRef.current) return;
      answeredLockRef.current = true;
      setIsAnswered(true);
      setTimedOut(true);
      setSelectedOption(-1);
      setStreak(0);
      playWrongSound(soundEnabled);
      const nextAnswers = [
        ...answersRef.current.filter((a) => a.questionId !== currentQuestion.id),
        { questionId: currentQuestion.id, selectedIndex: -1 },
      ];
      answersRef.current = nextAnswers;
      setAnswers(nextAnswers);
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [loading, needPlayerInfo, currentQuestion, isAnswered, timeLeft, soundEnabled]);

  const handleSelectOption = (optionIndex: number) => {
    if (answeredLockRef.current || isAnswered || !currentQuestion) return;
    answeredLockRef.current = true;

    setSelectedOption(optionIndex);
    setIsAnswered(true);
    setTimedOut(false);

    const canonicalOptionIndex =
      Array.isArray(currentQuestion.optionOrder) &&
      typeof currentQuestion.optionOrder[optionIndex] === "number"
        ? currentQuestion.optionOrder[optionIndex]
        : optionIndex;

    const nextAnswers = [
      ...answersRef.current.filter((a) => a.questionId !== currentQuestion.id),
      { questionId: currentQuestion.id, selectedIndex: canonicalOptionIndex },
    ];
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const nextScore = isCorrect ? score + 1 : score;
    if (isCorrect) {
      const nextStreak = streak + 1;
      setScore(nextScore);
      setStreak(nextStreak);
      playCorrectSound(soundEnabled);

      const banner = getComboBannerText(majorSlug, nextStreak);
      if (banner) {
        setToastText(banner);
        setTimeout(() => {
          setToastText((prev) => (prev === banner ? null : prev));
        }, 2800);
        confetti({
          zIndex: 60,
          particleCount: nextStreak >= 7 ? 60 : 30,
          spread: 62,
          origin: { y: 0.7 },
          colors: ["#FDE047", "#38BDF8", "#FB923C", "#FFFFFF"],
        });
      }
    } else {
      setStreak(0);
      playWrongSound(soundEnabled);
    }
  };

  const handleNext = async () => {
    if (nextLockRef.current || submitting || !isAnswered || revealing || activeRewardModal) return;

    if (currentIndex + 1 < questions.length) {
      nextLockRef.current = true;
      answeredLockRef.current = false;
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimedOut(false);
      setTimeLeft(QUESTION_TIME_LIMIT);
      setTimeout(() => {
        nextLockRef.current = false;
      }, 150);
      return;
    }

    // Submit to backend API for authoritative grading & QR code creation (with automatic retry)
    nextLockRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    const finalAnswers =
      answersRef.current.length >= answers.length ? answersRef.current : answers;

    try {
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );

      let lastErr: Error | null = null;
      let data: {
        code?: string;
        receipt?: string;
        submission?: {
          code: string;
          player_name: string;
          student_id: string;
          major_slug: string;
          score: number;
          total_questions: number;
          created_at: string;
        };
        detail?: string;
        error?: string;
      } | null = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch("/api/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            body: JSON.stringify({
              playerName,
              studentId,
              majorSlug,
              answers: finalAnswers,
              durationSeconds,
            }),
          });
          data = await res.json();
          if (!res.ok) {
            throw new Error(
              data?.detail || data?.error || "Không thể gửi kết quả."
            );
          }
          lastErr = null;
          break;
        } catch (err) {
          lastErr =
            err instanceof Error ? err : new Error("Lỗi kết nối máy chủ.");
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 400));
          }
        }
      }

      if (lastErr || !data?.code) {
        throw lastErr || new Error("Không nhận được Mã QR kết quả.");
      }

      // Save signed receipt for Vercel serverless cold-start resilience
      if (data.receipt && typeof data.receipt === "string") {
        try {
          localStorage.setItem(`huph_receipt_${data.code}`, data.receipt);
        } catch {
          // ignore
        }
      }
      // Save completed play to persistent device history & clear active mid-quiz snapshot
      if (data.submission) {
        savePlayHistoryItem({
          code: data.submission.code,
          playerName: data.submission.player_name,
          studentId: data.submission.student_id,
          majorSlug: data.submission.major_slug,
          score: data.submission.score,
          totalQuestions: data.submission.total_questions,
          createdAt: data.submission.created_at,
        });
      }
      try {
        sessionStorage.removeItem(activeQuizKey);
      } catch {
        // ignore
      }
      // Clear active player form info so the next booth player starts with a clean form
      clearPlayerInfo();

      router.push(`/result/${data.code}`);
    } catch (err) {
      nextLockRef.current = false;
      setSubmitting(false);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Có lỗi xảy ra khi lưu kết quả. Hãy bấm lại nút nhận Mã QR!"
      );
    }
  };

  const handleInlinePlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInlineError("");
    const check = validatePlayerInput(playerName, studentId);
    if (!check.ok) {
      setInlineError(check.error);
      return;
    }
    setPlayerName(check.playerName);
    setStudentId(check.studentId);
    savePlayerInfo(check.playerName, check.studentId);
    startTimeRef.current = Date.now();
    setNeedPlayerInfo(false);
  };

  const snowMode =
    score >= 8
      ? "gold"
      : major?.theme.snowType === "cyber"
      ? "cyber"
      : "classic";

  const bgGradient = major
    ? `linear-gradient(180deg, ${major.theme.bgFrom} 0%, ${major.theme.bgVia} 55%, ${major.theme.bgTo} 100%)`
    : "linear-gradient(180deg, #0F172A 0%, #0B1E3B 100%)";

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center p-6"
        style={{ background: bgGradient }}
      >
        <div className="glass-card rounded-2xl px-8 py-6 text-center">
          <Sparkles className="mx-auto mb-2 h-8 w-8 animate-spin text-sky-400" />
          <p className="text-sm font-semibold text-slate-200">
            Đang tải bộ 10 câu hỏi Giáng sinh...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !major || questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-6">
        <div className="glass-card max-w-md rounded-2xl p-6 text-center">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
          <h1 className="text-lg font-bold text-white">Không thể bắt đầu</h1>
          <p className="mt-2 text-sm text-slate-300">
            {loadError || "Ngành học không tồn tại."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" /> Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen" style={{ background: bgGradient }}>
      <ChristmasViewportFrame />
      <ChristmasCursorSparkle />
      <ChristmasClickSnowburst />
      <ChristmasBackgroundScene subtle accentColor={major.theme.primary} />
      <SnowfallCanvas mode={snowMode} density={score >= 9 ? 90 : 65} />

      {/* Sticky Top Reward Progress Bar */}
      {!needPlayerInfo && (
        <RewardProgressBar
          score={score}
          totalQuestions={questions.length}
          accentColor={major.theme.primary}
          rewards={liveRewards}
          revealed={revealed}
        />
      )}

      <ChristmasFairyLights />

      {/* Toast Notification */}
      {toastText && (
        <div className="fixed left-1/2 top-28 z-40 -translate-x-1/2 rounded-full border border-amber-400/70 bg-slate-900/95 px-5 py-2 text-xs sm:text-sm font-bold text-amber-300 shadow-2xl">
          {toastText}
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-5">
        {/* Top Meta Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 hover:border-sky-400 hover:text-white"
              title="Quay lại chọn ngành"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <MajorChristmasSticker
              majorSlug={major.slug}
              className="h-9 w-9 shrink-0 animate-float-slow"
            />
            <div>
              <p
                className="font-serif text-sm font-bold tracking-wide"
                style={{ color: major.theme.primary }}
              >
                {major.name}
              </p>
              <p className="text-xs text-slate-300">
                {playerName ? `Người chơi: ${playerName}` : major.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Shuffled pool badge */}
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300"
              title="Đảo ngẫu nhiên câu hỏi từ kho và đảo thứ tự đáp án A/B/C/D chống trùng lặp"
            >
              <Shuffle className="h-3.5 w-3.5" />
              {questions.length}/{poolSize} câu · 3 chặng
            </span>
            {/* 20s Countdown Pill */}
            {!needPlayerInfo && (
              <div
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-extrabold ${
                  timeLeft <= 5 && !isAnswered
                    ? "border-red-500 bg-red-500/20 text-red-300 animate-pulse"
                    : "border-slate-700 bg-slate-900/75 text-sky-300"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{timeLeft}s</span>
              </div>
            )}

            <ChristmasFxToggle compact />

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
              className="rounded-xl border border-slate-700 bg-slate-900/75 p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {/* If user opened /play/[major] directly without filling name/MSV */}
        {needPlayerInfo ? (
          <form
            onSubmit={handleInlinePlayerSubmit}
            className="glass-card rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-extrabold text-white">
              Nhập nhanh thông tin trước khi chơi ({major.name})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={playerName}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (/\d/.test(raw)) {
                    setInlineError("Họ và tên không được chứa chữ số.");
                  } else {
                    setInlineError("");
                  }
                  setPlayerName(sanitizePlayerNameInput(raw));
                }}
                placeholder="Họ và tên của bạn (chỉ nhập chữ)"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{4,20}"
                required
                minLength={4}
                maxLength={20}
                value={studentId}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (/[^0-9\s]/.test(raw)) {
                    setInlineError("Mã sinh viên chỉ được nhập chữ số.");
                  } else {
                    setInlineError("");
                  }
                  setStudentId(sanitizeStudentIdInput(raw));
                }}
                placeholder="Mã sinh viên (chỉ nhập chữ số)"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/80 px-4 py-3 font-mono text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
            {inlineError && (
              <p className="text-xs font-semibold text-red-400">{inlineError}</p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-red-600 py-3 text-sm font-extrabold text-white hover:bg-red-500 cursor-pointer"
            >
              Vào Chơi Ngay!
            </button>
          </form>
        ) : (
          currentQuestion && (
            <>
              {submitError && (
                <div className="mb-3 rounded-xl border border-red-400/50 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-200">
                  ⚠️ {submitError}
                </div>
              )}
              {/* Visual 20s Timer Bar (Green -> Amber -> Red) */}
              <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/60">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-linear"
                  style={{
                    width: `${(timeLeft / QUESTION_TIME_LIMIT) * 100}%`,
                    background:
                      timeLeft <= 5
                        ? "linear-gradient(90deg, #DC2626, #F87171)"
                        : timeLeft <= 10
                        ? "linear-gradient(90deg, #D97706, #FBBF24)"
                        : `linear-gradient(90deg, #10B981, ${major.theme.primary})`,
                    boxShadow:
                      timeLeft <= 5
                        ? "0 0 12px rgba(239,68,68,0.65)"
                        : timeLeft <= 10
                        ? "0 0 10px rgba(251,191,36,0.45)"
                        : "0 0 10px rgba(16,185,129,0.4)",
                  }}
                />
              </div>

              <QuestionCard
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={questions.length}
                selectedOption={selectedOption}
                isAnswered={isAnswered}
                timedOut={timedOut}
                accentColor={major.theme.primary}
                isLastQuestion={currentIndex + 1 === questions.length}
                submitting={submitting}
                revealing={revealing}
                streak={streak}
                onSelectOption={handleSelectOption}
                onNext={handleNext}
              />
            </>
          )
        )}
      </main>

      {/* Milestone Unlocked Celebration Modal */}
      <GiftModal
        reward={activeRewardModal}
        onClose={() => setActiveRewardModal(null)}
      />
    </div>
  );
}
