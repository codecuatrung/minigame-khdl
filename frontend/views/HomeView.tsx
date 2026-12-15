"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  Apple,
  ArrowRight,
  BarChart3,
  Gift,
  HeartHandshake,
  Microscope,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  IdCard,
  Lock,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import ChristmasAiChat from "@frontend/components/ChristmasAiChat";
import {
  DataChristmasTreeIcon,
  HuphChristmasLogo,
} from "@frontend/components/HuphChristmasLogo";
import { MAJORS, type MajorConfig } from "@database/seeds/majors";
import { REWARD_TIERS } from "@database/seeds/rewards";
import {
  loadPlayHistory,
  loadPlayerInfo,
  sanitizePlayerNameInput,
  sanitizeStudentIdInput,
  savePlayerInfo,
  validatePlayerInput,
  type PlayHistoryItem,
} from "@frontend/lib/playHistory";

interface MajorWithCount extends MajorConfig {
  playCount?: number;
}

interface RewardStock {
  id: string;
  tier_name?: string;
  min_score: number;
  name?: string;
  short_name: string;
  description?: string;
  emoji: string;
  stock_remaining: number;
  stock_total: number;
}

interface LeaderboardEntry {
  id: number;
  code: string;
  player_name: string;
  major_slug: string;
  score: number;
  total_questions: number;
  duration_seconds: number;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  BarChart3,
  Apple,
  Microscope,
  Activity,
  ShieldCheck,
  HeartHandshake,
};

export default function HomePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [selectedMajor, setSelectedMajor] = useState<string>("data-science");
  const [error, setError] = useState("");
  const [existingCode, setExistingCode] = useState<{
    code: string;
    playerName: string;
    score: number;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const startingRef = useRef(false);
  const checkAbortRef = useRef<AbortController | null>(null);
  const [recentHistory, setRecentHistory] = useState<PlayHistoryItem[]>([]);

  const [majors, setMajors] = useState<MajorWithCount[]>(MAJORS);
  const [rewards, setRewards] = useState<RewardStock[]>(
    REWARD_TIERS.map((t) => ({
      id: t.id,
      tier_name: t.tierName,
      min_score: t.minScore,
      name: t.name,
      short_name: t.shortName,
      description: t.description,
      emoji: t.emoji,
      stock_total: t.defaultStock,
      stock_remaining: t.defaultStock,
    }))
  );
  const [totalPlays, setTotalPlays] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    // Restore saved player info & local play history
    const saved = loadPlayerInfo();
    if (saved) {
      setPlayerName(saved.playerName);
      setStudentId(saved.studentId);
    }
    setRecentHistory(loadPlayHistory());

    fetch("/api/majors", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.majors)) setMajors(data.majors);
        if (Array.isArray(data.rewards)) setRewards(data.rewards);
        if (typeof data.totalPlays === "number") setTotalPlays(data.totalPlays);
      })
      .catch(() => {});

    fetch("/api/leaderboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.entries)) setLeaderboard(data.entries.slice(0, 6));
      })
      .catch(() => {});

    return () => {
      checkAbortRef.current?.abort();
    };
  }, []);

  // Check if studentId already played on blur (abortable so it never races with Start click)
  const handleCheckStudent = async () => {
    if (startingRef.current) return;
    const trimmed = sanitizeStudentIdInput(studentId);
    if (trimmed.length < 4) {
      setExistingCode(null);
      return;
    }
    checkAbortRef.current?.abort();
    const controller = new AbortController();
    checkAbortRef.current = controller;
    try {
      const res = await fetch(
        `/api/check-player?studentId=${encodeURIComponent(trimmed)}`,
        { cache: "no-store", signal: controller.signal }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.exists && data.code) {
        setExistingCode({
          code: data.code,
          playerName: data.playerName,
          score: data.score,
        });
      } else {
        setExistingCode(null);
      }
    } catch {
      // ignore aborted/transient blur check
    }
  };

  const handleStartGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startingRef.current || checking) return;
    setError("");

    const validation = validatePlayerInput(playerName, studentId);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    startingRef.current = true;
    setChecking(true);
    checkAbortRef.current?.abort();

    const startController = new AbortController();
    const timeoutId = setTimeout(() => startController.abort(), 5000);
    let navigating = false;

    try {
      try {
        const res = await fetch(
          `/api/check-player?studentId=${encodeURIComponent(validation.studentId)}`,
          { cache: "no-store", signal: startController.signal }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.exists && data.code) {
            setExistingCode({
              code: data.code,
              playerName: data.playerName,
              score: data.score,
            });
            return;
          }
        }
      } catch {
        // allow proceeding if check-player times out transiently
      }

      savePlayerInfo(validation.playerName, validation.studentId);
      navigating = true;
      router.push(`/play/${selectedMajor}`);
    } finally {
      clearTimeout(timeoutId);
      if (!navigating) {
        startingRef.current = false;
        setChecking(false);
      } else {
        // Safety fallback in case navigation is interrupted
        setTimeout(() => {
          startingRef.current = false;
          setChecking(false);
        }, 4000);
      }
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#0B1B36] to-[#090F1E]">
      <SnowfallCanvas mode="cyber" density={75} />

      {/* Top Navigation */}
      <header className="relative z-10 border-b border-slate-800/80 bg-slate-950/50 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <HuphChristmasLogo className="h-11 w-11 shrink-0" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                Trường ĐH Y tế Công cộng (HUPH)
              </p>
              <p className="text-sm font-extrabold text-white">
                HUPH Winter Quest 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              {totalPlays} lượt đã tham gia
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              Trang BTC
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8 sm:pt-12">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-500/15 px-4 py-1.5 text-xs sm:text-sm font-bold text-red-200">
            <span>🎄</span>
            <span>MINIGAME GIÁNG SINH • 360 CÂU HỎI ĐẢO NGẪU NHIÊN • 4 MỐC QUÀ</span>
            <span>🎁</span>
          </div>

          <h1 className="bg-gradient-to-r from-white via-sky-200 to-amber-200 bg-clip-text text-3xl sm:text-5xl font-black tracking-tight text-transparent leading-tight">
            Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học HUPH
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Chọn 1 ngành yêu thích, trả lời nhanh 10 câu hỏi siêu dễ &amp; đời
            thường, tự động mở khóa 4 mốc quà tặng và nhận ngay{" "}
            <span className="font-bold text-amber-300">Mã QR đổi quà</span> tại
            gian hàng!
          </p>
        </motion.div>

        {/* Live Reward Tiers Strip (managed directly from BTC Admin) */}
        <div
          className={`mt-7 grid gap-2.5 sm:gap-3.5 ${
            rewards.length <= 2
              ? "grid-cols-2"
              : rewards.length === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {rewards.map((tier) => (
            <div
              key={tier.id}
              className="glass-card rounded-2xl p-3.5 text-left transition hover:border-amber-400/50"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{tier.emoji || "🎁"}</span>
                <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300 border border-amber-400/30">
                  ≥ {tier.min_score}/10
                </span>
              </div>
              <p className="mt-2 text-xs sm:text-sm font-bold text-white">
                {tier.short_name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                {tier.tier_name || tier.name}
              </p>
              <p className="mt-1.5 text-[11px] font-mono text-emerald-400">
                Còn {tier.stock_remaining}/{tier.stock_total} suất
              </p>
            </div>
          ))}
        </div>

        {/* Main Form & 6 Majors Selection */}
        <form onSubmit={handleStartGame} className="mt-8 space-y-6">
          {/* Step 1: Player Info */}
          <div className="glass-card cyber-glow rounded-3xl p-5 sm:p-7">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-500 text-xs font-black text-slate-950">
                1
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                Nhập thông tin để lưu điểm &amp; nhận Mã QR đổi quà
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="playerName"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Họ và tên <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
                  <input
                    id="playerName"
                    type="text"
                    value={playerName}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (/\d/.test(raw)) {
                        setError("Họ và tên không được chứa chữ số.");
                      } else if (error.includes("Họ và tên")) {
                        setError("");
                      }
                      setPlayerName(sanitizePlayerNameInput(raw));
                    }}
                    placeholder="VD: Nguyễn Minh Anh (chỉ nhập chữ)"
                    maxLength={80}
                    className="w-full rounded-xl border border-slate-600/80 bg-slate-900/80 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="studentId"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Mã sinh viên <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
                  <input
                    id="studentId"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{4,20}"
                    value={studentId}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (/[^0-9\s]/.test(raw)) {
                        setError("Mã sinh viên chỉ được nhập chữ số, không chứa chữ cái.");
                      } else if (error.includes("Mã sinh viên")) {
                        setError("");
                      }
                      setStudentId(sanitizeStudentIdInput(raw));
                      setExistingCode(null);
                    }}
                    onBlur={handleCheckStudent}
                    placeholder="VD: 23010123 (chỉ nhập chữ số)"
                    maxLength={20}
                    className="w-full rounded-xl border border-slate-600/80 bg-slate-900/80 py-3 pl-10 pr-4 font-mono text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25"
                    required
                  />
                </div>
              </div>
            </div>

            {existingCode && (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 text-sm text-amber-100">
                <div>
                  <p className="font-bold text-amber-300">
                    Mã sinh viên này đã tham gia chơi trước đó!
                  </p>
                  <p className="text-xs text-amber-100/90 mt-0.5">
                    Người chơi: <strong>{existingCode.playerName}</strong> •
                    Điểm: <strong>{existingCode.score}/10</strong> • Mã QR:{" "}
                    <strong className="font-mono">{existingCode.code}</strong>
                  </p>
                </div>
                <Link
                  href={`/result/${existingCode.code}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <QrCode className="h-4 w-4" />
                  Xem lại Mã QR của bạn
                </Link>
              </div>
            )}

            {recentHistory.length > 0 && !existingCode && (
              <div className="mt-4 rounded-2xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs">
                <p className="mb-2 font-bold text-sky-300">
                  🕘 Lịch sử lượt chơi gần đây trên thiết bị này:
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentHistory.slice(0, 3).map((item) => (
                    <Link
                      key={item.code}
                      href={`/result/${item.code}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-slate-900/85 px-3 py-1.5 text-slate-200 hover:border-sky-300 hover:text-white"
                    >
                      <QrCode className="h-3.5 w-3.5 text-amber-300" />
                      <span className="font-bold">{item.playerName}</span>
                      <span className="font-mono text-sky-300">
                        ({item.score}/{item.totalQuestions})
                      </span>
                      <span className="font-mono text-[10px] text-amber-300">
                        {item.code}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p className="mt-3 text-xs sm:text-sm font-semibold text-red-400">
                {error}
              </p>
            )}
          </div>

          {/* Step 2: Select 1 of 6 Majors */}
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-xs font-black text-white">
                  2
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Chọn 1 trong 6 ngành học HUPH để bắt đầu
                </h2>
              </div>
              <span className="hidden sm:inline text-xs text-slate-400">
                Giao diện &amp; 10 câu hỏi sẽ đổi theo ngành bạn chọn
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => {
                const isSelected = selectedMajor === major.slug;
                const IconComp = ICON_MAP[major.icon] || Sparkles;

                return (
                  <motion.button
                    key={major.slug}
                    type="button"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setSelectedMajor(major.slug)}
                    className={`group relative flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-slate-900/90 shadow-xl"
                        : "glass-card hover:bg-slate-800/80"
                    }`}
                    style={{
                      borderColor: isSelected
                        ? major.theme.primary
                        : major.featured
                        ? "rgba(56, 189, 248, 0.45)"
                        : "rgba(148, 163, 184, 0.2)",
                      boxShadow: isSelected
                        ? `0 0 28px ${major.theme.glow}`
                        : major.featured
                        ? "0 0 18px rgba(56, 189, 248, 0.16)"
                        : undefined,
                    }}
                  >
                    {major.featured && (
                      <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-300 border border-sky-400/40">
                        <Sparkles className="h-3 w-3" /> Cyber-Christmas
                      </span>
                    )}

                    <div>
                      <div className="mb-3 flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: major.theme.badgeBg,
                            borderColor: major.theme.border,
                            color: major.theme.primary,
                          }}
                        >
                          {major.slug === "data-science" ? (
                            <DataChristmasTreeIcon className="h-9 w-9" />
                          ) : (
                            <IconComp className="h-6 w-6" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-white leading-snug">
                            {major.name}
                          </h3>
                          <p
                            className="text-xs font-semibold"
                            style={{ color: major.theme.primary }}
                          >
                            {major.englishName}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-300">
                        {major.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-3 text-[11px]">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Gift className="h-3.5 w-3.5 text-amber-400" />
                        10 câu hỏi vui
                      </span>
                      <span
                        className="font-bold"
                        style={{
                          color: isSelected ? major.theme.primary : "#94A3B8",
                        }}
                      >
                        {isSelected
                          ? "✓ Đang chọn"
                          : `${major.playCount ?? 0} lượt chơi`}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* CTA Start Button */}
          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={checking}
              className="group relative inline-flex w-full sm:w-auto min-w-[290px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#DC2626] via-red-600 to-rose-600 px-8 py-4 text-base sm:text-lg font-extrabold text-white shadow-[0_0_32px_rgba(220,38,38,0.45)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <span>
                {checking
                  ? "Đang kiểm tra thông tin..."
                  : "Bắt Đầu Chơi & Rinh Quà Ngay"}
              </span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </form>

        {/* Mini Live Leaderboard */}
        {leaderboard.length > 0 && (
          <section className="mt-12 glass-card rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-400" />
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Bảng Vàng Siêu Sao Giáng Sinh HUPH
                </h2>
              </div>
              <span className="text-xs text-slate-400">Cập nhật trực tiếp</span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {leaderboard.map((entry, i) => {
                const m = MAJORS.find((x) => x.slug === entry.major_slug);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                          i === 0
                            ? "bg-amber-400 text-slate-950"
                            : i === 1
                            ? "bg-slate-300 text-slate-950"
                            : i === 2
                            ? "bg-amber-700 text-white"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {entry.player_name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {m?.shortName || entry.major_slug} • {entry.duration_seconds}s
                        </p>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-300 border border-emerald-400/30">
                      {entry.score}/{entry.total_questions}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
      <ChristmasAiChat />
    </div>
  );
}
