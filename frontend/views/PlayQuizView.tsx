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
import RewardProgressBar from "@frontend/components/RewardProgressBar";
import QuestionCard, { type QuizQuestion } from "@frontend/components/QuestionCard";
import GiftModal from "@frontend/components/GiftModal";
import { DataChristmasTreeIcon } from "@frontend/components/HuphChristmasLogo";
import { getMajorBySlug, type MajorConfig } from "@database/seeds/majors";
import { REWARD_TIERS, type RewardTier } from "@database/seeds/rewards";
import {
  playCorrectSound,
  playUnlockSound,
  playWrongSound,
} from "@frontend/lib/sound";

const QUESTION_TIME_LIMIT = 20;

export default function PlayQuizPage() {
  const params = useParams();
  const router = useRouter();
  const majorSlug = String(params.major || "data-science");
  const fallbackMajor = getMajorBySlug(majorSlug);

  const [major, setMajor] = useState<MajorConfig | undefined>(fallbackMajor);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [liveRewards, setLiveRewards] = useState<RewardTier[]>(REWARD_TIERS);
  const [poolSize, setPoolSize] = useState<number>(60);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [playerName, setPlayerName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [needPlayerInfo, setNeedPlayerInfo] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_LIMIT);

  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<
    Array<{ questionId: string; selectedIndex: number }>
  >([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeRewardModal, setActiveRewardModal] = useState<RewardTier | null>(
    null
  );
  const [toastText, setToastText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startTimeRef = useRef<number>(Date.now());

  // Load player info from sessionStorage
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("huph_player");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.playerName && parsed.studentId) {
          setPlayerName(parsed.playerName);
          setStudentId(parsed.studentId);
          setNeedPlayerInfo(false);
          return;
        }
      }
      setNeedPlayerInfo(true);
    } catch {
      setNeedPlayerInfo(true);
    }
  }, []);

  // Load shuffled questions from backend API (SQLite DB) with anti-repeat memory per device
  useEffect(() => {
    setLoading(true);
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

    fetch(`/api/questions?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Không tìm thấy ngành học này.");
        }
        return res.json();
      })
      .then((data) => {
        const drawn: QuizQuestion[] = data.questions || [];
        const totalPool = Number(data.poolSize || drawn.length || 30);
        setMajor(data.major);
        setQuestions(drawn);
        if (Array.isArray(data.rewards) && data.rewards.length > 0) {
          setLiveRewards(
            data.rewards.map(
              (r: {
                id: string;
                tier_name: string;
                min_score: number;
                name: string;
                short_name: string;
                description: string;
                emoji: string;
                stock_total: number;
              }) => ({
                id: r.id,
                tierName: r.tier_name,
                minScore: r.min_score,
                name: r.name,
                shortName: r.short_name,
                description: r.description,
                emoji: r.emoji,
                defaultStock: r.stock_total,
              })
            )
          );
        }
        setPoolSize(totalPool);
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
        setLoadError(err.message || "Lỗi tải bộ câu hỏi.");
        setLoading(false);
      });
  }, [majorSlug]);

  const triggerConfetti = useCallback((tierIndex: number) => {
    if (tierIndex >= 3) {
      // VIP 10/10 full fireworks!
      const end = Date.now() + 1800;
      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 65,
          origin: { x: 0, y: 0.7 },
          colors: ["#FBBF24", "#38BDF8", "#DC2626", "#10B981"],
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 65,
          origin: { x: 1, y: 0.7 },
          colors: ["#FBBF24", "#38BDF8", "#DC2626", "#10B981"],
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    } else if (tierIndex === 2) {
      confetti({
        particleCount: 95,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#FBBF24", "#FDE68A", "#F59E0B", "#FFFFFF"],
      });
    } else {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#38BDF8", "#10B981", "#FBBF24", "#DC2626"],
      });
    }
  }, []);

  const currentQuestion = questions[currentIndex];

  // Countdown timer per question (20s)
  useEffect(() => {
    if (loading || needPlayerInfo || !currentQuestion || isAnswered) return;

    if (timeLeft <= 0) {
      setIsAnswered(true);
      setTimedOut(true);
      setSelectedOption(-1);
      playWrongSound(soundEnabled);
      setAnswers((prev) => [
        ...prev,
        { questionId: currentQuestion.id, selectedIndex: -1 },
      ]);
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [loading, needPlayerInfo, currentQuestion, isAnswered, timeLeft, soundEnabled]);

  const handleSelectOption = (optionIndex: number) => {
    if (isAnswered || !currentQuestion) return;

    setSelectedOption(optionIndex);
    setIsAnswered(true);
    setTimedOut(false);

    const canonicalOptionIndex =
      Array.isArray(currentQuestion.optionOrder) &&
      typeof currentQuestion.optionOrder[optionIndex] === "number"
        ? currentQuestion.optionOrder[optionIndex]
        : optionIndex;

    setAnswers((prev) => [
      ...prev,
      { questionId: currentQuestion.id, selectedIndex: canonicalOptionIndex },
    ]);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    if (isCorrect) {
      const newScore = score + 1;
      setScore(newScore);
      playCorrectSound(soundEnabled);

      const newlyUnlockedIndex = liveRewards.findIndex(
        (r) => r.minScore === newScore
      );
      if (newlyUnlockedIndex !== -1) {
        const tier = liveRewards[newlyUnlockedIndex];
        setTimeout(() => {
          triggerConfetti(newlyUnlockedIndex);
          playUnlockSound(newlyUnlockedIndex, soundEnabled);
          setActiveRewardModal(tier);
          setToastText(`🎉 Chúc mừng! Bạn vừa mở khóa: ${tier.shortName}`);
          setTimeout(() => setToastText(null), 3500);
        }, 300);
      }
    } else {
      playWrongSound(soundEnabled);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimedOut(false);
      setTimeLeft(QUESTION_TIME_LIMIT);
      return;
    }

    // Submit to backend API for authoritative grading & QR code creation
    setSubmitting(true);
    try {
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName,
          studentId,
          majorSlug,
          answers,
          durationSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể gửi kết quả.");
      }
      router.push(`/result/${data.code}`);
    } catch (err) {
      setSubmitting(false);
      alert(
        err instanceof Error
          ? err.message
          : "Có lỗi xảy ra khi lưu kết quả. Vui lòng thử lại!"
      );
    }
  };

  const handleInlinePlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (playerName.trim().length < 2 || studentId.trim().length < 3) return;
    try {
      sessionStorage.setItem(
        "huph_player",
        JSON.stringify({
          playerName: playerName.trim(),
          studentId: studentId.trim(),
        })
      );
    } catch {
      // ignore
    }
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
      <SnowfallCanvas mode={snowMode} density={score >= 8 ? 90 : 65} />

      {/* Sticky Top Reward Progress Bar */}
      <RewardProgressBar
        score={score}
        totalQuestions={questions.length}
        accentColor={major.theme.primary}
        rewards={liveRewards}
      />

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
            {major.slug === "data-science" && (
              <DataChristmasTreeIcon className="h-8 w-8 shrink-0" />
            )}
            <div>
              <p
                className="text-xs font-extrabold uppercase tracking-wider"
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
              Đảo {questions.length}/{poolSize} câu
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
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Họ và tên của bạn"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
              <input
                type="text"
                required
                minLength={3}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Mã sinh viên hoặc SĐT"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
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
              {/* Visual 20s Timer Bar */}
              <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                <div
                  className="h-full transition-all duration-1000 ease-linear"
                  style={{
                    width: `${(timeLeft / QUESTION_TIME_LIMIT) * 100}%`,
                    backgroundColor:
                      timeLeft <= 5 ? "#EF4444" : major.theme.primary,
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
        keychainDesc={major.keychainDesc}
        onClose={() => setActiveRewardModal(null)}
      />
    </div>
  );
}
