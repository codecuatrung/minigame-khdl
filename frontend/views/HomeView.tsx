"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gift,
  QrCode,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  Trophy,
  Tv,
  User,
  IdCard,
  Lock,
  X,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import ChristmasAiChat from "@frontend/components/ChristmasAiChat";
import {
  HuphChristmasLogo,
} from "@frontend/components/HuphChristmasLogo";
import {
  ChristmasBackgroundScene,
  ChristmasFairyLights,
  ChristmasFxToggle,
  CozyHolidayStrip,
  FestiveButtonOrnaments,
  FestiveCardTrim,
  HeroCyberChristmasBadge,
  MajorChristmasSticker,
  PythonSantaMascot,
} from "@frontend/components/ChristmasDecorations";
import {
  ChristmasBellButton,
  ChristmasClickSnowburst,
  ChristmasCursorSparkle,
  ChristmasMusicBoxToggle,
  ChristmasSnowdriftFooter,
  ChristmasViewportFrame,
  triggerSnowburstFromEvent,
} from "@frontend/components/ChristmasInteractiveEffects";
import { playBellChime, playClickSparkle } from "@frontend/lib/sound";
import { MAJORS, type MajorConfig } from "@database/seeds/majors";
import {
  clearPlayHistory,
  clearPlayerInfo,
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

interface LeaderboardEntry {
  id: number;
  player_name: string;
  major_slug: string;
  score: number;
  total_questions: number;
  duration_seconds: number;
}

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
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState("");

  const [majors, setMajors] = useState<MajorWithCount[]>(MAJORS);
  const [totalPlays, setTotalPlays] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showRulesModal, setShowRulesModal] = useState(false);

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

  const activeMajorConfig =
    majors.find((m) => m.slug === selectedMajor) ?? MAJORS[0];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060D1C]">
      <ChristmasViewportFrame />
      <ChristmasCursorSparkle />
      <ChristmasClickSnowburst />
      <ChristmasBackgroundScene accentColor={activeMajorConfig?.theme.primary} />
      <SnowfallCanvas mode="cyber" density={75} />

      {/* Top Navigation (optimized for both 360px mobile & desktop) */}
      <header className="relative z-20 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <HuphChristmasLogo className="h-9 w-9 sm:h-11 sm:w-11 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  Trường ĐH Y tế Công cộng (HUPH)
                </p>
                <div className="flex items-center gap-1.5">
                  <p className="font-serif truncate text-sm sm:text-base font-bold text-white">
                    HUPH Winter Quest 2026
                  </p>
                  <PythonSantaMascot className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
                </div>
              </div>
            </div>
            <Link
              href="/gian-hang"
              className="festive-nav-btn inline-flex sm:hidden shrink-0 items-center gap-1 rounded-xl border-amber-400/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200"
            >
              <Store className="h-3.5 w-3.5 text-amber-300" />
              Gian hàng
            </Link>
          </div>

          <nav
            aria-label="Điều hướng chính"
            className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0 overflow-x-auto"
          >
            <Link
              href="/gian-hang"
              className="festive-nav-btn hidden sm:inline-flex items-center gap-1.5 rounded-xl border-amber-400/45 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:text-white"
              title="Xem Menu Gian Hàng Bánh Noel HUPH"
            >
              <Store className="h-3.5 w-3.5 text-amber-300" />
              <span>Gian hàng</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
              title="Xem nhanh thể lệ & 3 mốc quà"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden md:inline">Thể lệ</span>
            </button>

            <a
              href="#leaderboard"
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
              title="Xem Bảng Vàng Siêu Sao"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden md:inline">Bảng vàng</span>
            </a>

            <Link
              href="/tv"
              className="festive-nav-btn hidden sm:inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
              title="Mở màn hình TV trực tiếp cho gian hàng"
            >
              <Tv className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden lg:inline">TV Live</span>
            </Link>

            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/12 px-3 py-1 text-xs font-semibold text-sky-300 shadow-[inset_0_1px_0_rgba(186,230,253,0.22)]">
              <Sparkles className="h-3.5 w-3.5" />
              {totalPlays} lượt
            </span>

            <ChristmasBellButton />
            <ChristmasMusicBoxToggle />
            <ChristmasFxToggle />

            <Link
              href="/admin"
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Trang BTC</span>
            </Link>
          </nav>
        </div>
      </header>

      <ChristmasFairyLights />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-4 sm:pt-6">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto max-w-4xl text-center"
        >
          <HeroCyberChristmasBadge />

          <h1 className="sr-only">
            Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học HUPH
          </h1>
          <div className="relative mx-auto my-1 max-w-[740px]">
            <img
              src="/images/hero-title-python.webp?v=emerald"
              alt="Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học HUPH"
              className="animate-float-slow mx-auto h-auto w-full object-contain drop-shadow-[0_12px_32px_rgba(251,191,36,0.28)]"
              loading="eager"
            />
          </div>

          <p className="mx-auto mt-1 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
            Chọn một ngành, trả lời 10 câu và thử xử lý những tình huống vui mùa Noel.
            Quà sẽ được bật mí khi bạn đạt mốc. Dùng <span className="font-bold text-amber-300">mã QR</span>{" "}
            để nhận <span className="font-bold text-white">1 phần quà ở mốc cao nhất bạn đạt được</span>.{" "}
            <span className="text-sky-300 font-semibold">
              Mỗi Mã sinh viên chỉ được chơi 1 lần duy nhất, không trùng lặp.
            </span>
          </p>

          <CozyHolidayStrip />
        </motion.div>

        {/* Main Form & 6 Majors Selection */}
        <form onSubmit={handleStartGame} className="mt-8 space-y-6">
          {/* Step 1: Player Info */}
          <div className="glass-card cyber-glow relative rounded-3xl p-5 sm:p-7">
            <FestiveCardTrim variant="panel" accentColor="#38BDF8" />
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-black text-slate-950">
                  1
                </span>
                <h2 className="font-serif text-base sm:text-lg font-bold text-white">
                  Nhập thông tin để lưu điểm &amp; nhận Mã QR đổi quà
                </h2>
              </div>
              {(playerName || studentId) && (
                <button
                  type="button"
                  onClick={() => {
                    clearPlayerInfo();
                    setPlayerName("");
                    setStudentId("");
                    setExistingCode(null);
                    setError("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/25 hover:text-white"
                  title="Xóa nhanh ô nhập để khách tiếp theo chơi ngay"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Khách mới
                </button>
              )}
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

            {recentHistory.length > 0 && !existingCode && (() => {
              const q = historySearch.trim().toLowerCase();
              const filteredHistory = q
                ? recentHistory.filter(
                    (item) =>
                      item.playerName.toLowerCase().includes(q) ||
                      item.studentId.toLowerCase().includes(q) ||
                      item.code.toLowerCase().includes(q)
                  )
                : recentHistory;
              const visibleHistory = showAllHistory
                ? filteredHistory
                : filteredHistory.slice(0, 4);

              return (
                <div className="mt-4 rounded-2xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-sky-300">
                      🕘 Lịch sử lượt chơi trên thiết bị này ({recentHistory.length} lượt):
                    </p>
                    <div className="flex items-center gap-2">
                      {recentHistory.length > 4 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAllHistory((prev) => !prev);
                            if (showAllHistory) setHistorySearch("");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-slate-900/70 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:border-sky-300 hover:text-white"
                        >
                          {showAllHistory ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" /> Thu gọn
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" /> Xem tất cả ({recentHistory.length})
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Xóa toàn bộ lịch sử lượt chơi hiển thị trên máy này? (Dữ liệu điểm và Mã QR trên hệ thống vẫn được giữ nguyên)"
                            )
                          ) {
                            clearPlayHistory();
                            setRecentHistory([]);
                            setShowAllHistory(false);
                            setHistorySearch("");
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:border-rose-400/50 hover:text-rose-300"
                        title="Dọn lịch sử hiển thị trên máy quầy"
                      >
                        <Trash2 className="h-3 w-3" />
                        Dọn máy
                      </button>
                    </div>
                  </div>

                  {showAllHistory && (
                    <div className="relative mb-2.5">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Tìm nhanh theo tên, MSSV hoặc Mã QR..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-400"
                      />
                    </div>
                  )}

                  {visibleHistory.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Không tìm thấy lượt chơi nào khớp với &ldquo;{historySearch}&rdquo;.
                    </p>
                  ) : (
                    <div
                      className={`flex flex-wrap gap-2 ${
                        showAllHistory ? "max-h-56 overflow-y-auto pr-1" : ""
                      }`}
                    >
                      {visibleHistory.map((item) => {
                        const majorLabel =
                          majors.find((m) => m.slug === item.majorSlug)?.shortName ||
                          item.majorSlug;
                        return (
                          <Link
                            key={item.code}
                            href={`/result/${item.code}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-slate-900/85 px-3 py-1.5 text-slate-200 hover:border-sky-300 hover:text-white"
                          >
                            <QrCode className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                            <span className="font-bold">{item.playerName}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                              {majorLabel}
                            </span>
                            <span className="font-mono text-sky-300">
                              ({item.score}/{item.totalQuestions})
                            </span>
                            <span className="font-mono text-[10px] text-amber-300">
                              {item.code}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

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
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-500 text-xs font-black text-white">
                  2
                </span>
                <h2 className="font-serif text-base sm:text-lg font-bold text-white">
                  Chọn 1 trong 6 ngành học HUPH để bắt đầu
                </h2>
              </div>
              <span className="hidden sm:inline text-xs text-slate-400">
                Giao diện &amp; 10 câu hỏi sẽ đổi theo ngành bạn chọn
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major, idx) => {
                const isSelected = selectedMajor === major.slug;

                return (
                  <motion.div
                    key={major.slug}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                    className="h-full"
                  >
                    <button
                      type="button"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const px = (e.clientX - rect.left) / rect.width;
                        const py = (e.clientY - rect.top) / rect.height;
                        const rx = ((0.5 - py) * 9).toFixed(2);
                        const ry = ((px - 0.5) * 9).toFixed(2);
                        e.currentTarget.style.setProperty("--mx", `${Math.round(px * 100)}%`);
                        e.currentTarget.style.setProperty("--my", `${Math.round(py * 100)}%`);
                        e.currentTarget.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-5px)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "";
                      }}
                      onClick={(e) => {
                        setSelectedMajor(major.slug);
                        triggerSnowburstFromEvent(e);
                        playClickSparkle(true);
                      }}
                      className={`festive-major-card group relative flex h-full w-full flex-col justify-between rounded-2xl border-2 p-5 text-left transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out active:scale-[0.985] cursor-pointer ${
                        isSelected
                          ? "bg-slate-900/92 shadow-xl"
                          : "glass-card hover:bg-slate-800/82"
                      }`}
                      style={
                        {
                          borderColor: isSelected
                            ? major.theme.primary
                            : major.featured
                            ? "rgba(56, 189, 248, 0.5)"
                            : "rgba(186, 230, 253, 0.22)",
                          boxShadow: isSelected
                            ? `0 0 32px ${major.theme.glow}, inset 0 1px 0 rgba(254, 249, 195, 0.3)`
                            : major.featured
                            ? "0 0 20px rgba(56, 189, 248, 0.18), inset 0 1px 0 rgba(224, 242, 254, 0.22)"
                            : undefined,
                          "--mx": "50%",
                          "--my": "30%",
                        } as React.CSSProperties
                      }
                    >
                      {/* Clipped internal sheen, mouse spotlight & floating sparkles */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
                      >
                        {/* Mouse-following frost spotlight */}
                        <div
                          className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                          style={{
                            background: `radial-gradient(240px circle at var(--mx) var(--my), ${major.theme.primary}26, transparent 70%)`,
                          }}
                        />
                        {/* Diagonal frosted glass shimmer pass */}
                        <div
                          className={`major-card-sheen ${
                            isSelected ? "major-card-sheen-active" : ""
                          }`}
                        />
                        {/* Twinkling mini frost stars inside the selected major card */}
                        {isSelected && (
                          <>
                            <span
                              className="animate-card-sparkle absolute right-12 top-9 text-[10px] text-amber-200/85"
                              style={{ animationDelay: "0s" }}
                            >
                              ✦
                            </span>
                            <span
                              className="animate-card-sparkle absolute bottom-12 right-8 text-[11px] text-sky-200/80"
                              style={{ animationDelay: "1.1s" }}
                            >
                              ❄
                            </span>
                            <span
                              className="animate-card-sparkle absolute bottom-14 left-5 text-[9px] text-amber-300/75"
                              style={{ animationDelay: "0.55s" }}
                            >
                              ✧
                            </span>
                          </>
                        )}
                      </div>

                      <FestiveCardTrim
                        active={isSelected}
                        accentColor={major.theme.primary}
                      />

                      {major.featured && (
                        <span className="relative z-10 mb-3 inline-flex self-start items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-200 border border-sky-300/45 shadow-[0_0_12px_rgba(56,189,248,0.22)]">
                          <Sparkles className="h-3 w-3 text-amber-300" /> Cyber-Christmas
                        </span>
                      )}

                      <div className="relative z-10">
                        <div className="mb-3 flex items-center gap-3.5">
                          <div
                            className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border p-1 ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                            style={{
                              background: `radial-gradient(circle at 30% 20%, rgba(255,255,255,0.16), ${major.theme.badgeBg} 68%)`,
                              borderColor: isSelected ? major.theme.primary : major.theme.border,
                              color: major.theme.primary,
                              boxShadow: isSelected
                                ? `0 0 18px ${major.theme.glow}, inset 0 1px 0 rgba(255,255,255,0.32)`
                                : "inset 0 1px 0 rgba(255,255,255,0.2)",
                            }}
                          >
                            <div
                              className="animate-major-icon"
                              style={{ animationDelay: `${idx * 0.4}s` }}
                            >
                              <MajorChristmasSticker
                                majorSlug={major.slug}
                                className="h-14 w-14"
                              />
                            </div>
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-serif text-base font-bold text-white leading-snug transition-colors group-hover:text-amber-100">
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

                      <div className="relative z-10 mt-4 flex items-center justify-between border-t border-slate-700/60 pt-3 text-[11px]">
                        <span className="flex items-center gap-1 text-slate-300">
                          <Gift className="h-3.5 w-3.5 text-amber-400 transition-transform duration-300 group-hover:scale-115 group-hover:-rotate-12" />
                          10 câu hỏi vui
                        </span>
                        {isSelected ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm"
                            style={{
                              borderColor: `${major.theme.primary}80`,
                              backgroundColor: `${major.theme.primary}22`,
                              color: major.theme.primary,
                            }}
                          >
                            <Sparkles className="h-3 w-3 animate-pulse" />
                            Đang chọn
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-400 group-hover:text-slate-200 transition-colors">
                            {major.playCount ?? 0} lượt chơi
                          </span>
                        )}
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* CTA Start Button */}
          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={checking}
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                playBellChime(true);
              }}
              className="cta-shimmer festive-cta group relative inline-flex w-full sm:w-auto min-w-[330px] items-center justify-center gap-2.5 rounded-2xl px-11 sm:px-12 py-4 text-base sm:text-lg font-extrabold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <FestiveButtonOrnaments />
              <Gift className="relative z-10 h-5 w-5 text-amber-200 transition-transform group-hover:-rotate-6 group-hover:scale-110" />
              <span className="relative z-10">
                {checking
                  ? "Đang kiểm tra thông tin..."
                  : "Bắt Đầu Chơi & Rinh Quà Ngay"}
              </span>
              <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </form>

        {/* Mini Live Leaderboard */}
        <section
          id="leaderboard"
          className="mt-12 scroll-mt-20 glass-card relative rounded-3xl p-5 sm:p-6"
        >
          <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="font-serif text-base sm:text-lg font-bold text-white">
                Bảng Vàng Siêu Sao Giáng Sinh HUPH
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {totalPlays} lượt • Cập nhật trực tiếp
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <p className="py-5 text-center text-sm text-slate-400">
              Chưa có lượt chơi nào — hãy trở thành người đầu tiên ghi danh lên Bảng Vàng!
            </p>
          ) : (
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
          )}
        </section>
      </main>

      <ChristmasSnowdriftFooter />

      {/* Quick Rules Modal */}
      <AnimatePresence>
        {showRulesModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRulesModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card cyber-glow relative w-full max-w-lg rounded-3xl p-6 text-left"
            >
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                aria-label="Đóng thể lệ"
                className="absolute right-4 top-4 rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-3 flex items-center gap-2.5">
                <PythonSantaMascot className="h-10 w-10 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    HUPH Winter Quest 2026
                  </p>
                  <h3 className="font-serif text-xl font-bold text-white">
                    Thể Lệ &amp; 3 Mốc Quà Bí Mật
                  </h3>
                </div>
              </div>

              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                <li>
                  • <strong>10 câu hỏi / lượt</strong> (20 giây mỗi câu): câu 1–4{" "}
                  <span className="text-emerald-300 font-semibold">Dễ</span>, câu 5–7{" "}
                  <span className="text-sky-300 font-semibold">Trung bình</span>, câu 8–10{" "}
                  <span className="text-amber-300 font-semibold">Vận dụng Giáng sinh</span> theo ngành.
                </li>
                <li>
                  • <strong>3 mốc quà bí mật</strong> (bật mí ngay khi bạn chạm mốc):
                  <div className="mt-1.5 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 p-2">
                      <p className="font-bold text-sky-300">Mốc 1</p>
                      <p className="font-mono text-white">3–5 câu đúng</p>
                    </div>
                    <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-2">
                      <p className="font-bold text-emerald-300">Mốc 2</p>
                      <p className="font-mono text-white">6–8 câu đúng</p>
                    </div>
                    <div className="rounded-xl border border-amber-400/45 bg-amber-500/15 p-2">
                      <p className="font-bold text-amber-300">Mốc 3 Limit</p>
                      <p className="font-mono text-white">9–10 câu đúng</p>
                    </div>
                  </div>
                </li>
                <li>
                  • <strong>Quà nhận được là 1 phần quà ở mốc cao nhất</strong> bạn đạt được (không cộng dồn nhiều mốc). Nếu mốc cao nhất hết kho sẽ <strong>tự động đổi thành Combo Móc khoá + Sticker</strong>, rồi lui dần xuống mốc kế tiếp; khi hết toàn bộ quà sẽ nhận <strong>Con dấu đã tham gia trò chơi của Ban tổ chức</strong>.
                </li>
                <li>
                  • <strong>Mỗi một Mã sinh viên chỉ được chơi 1 lần duy nhất và không trùng lặp</strong> (nhận 1 Mã QR đổi quà tại gian hàng BTC).
                </li>
                <li>
                  • Hệ thống tự động <strong>đảo 480 câu hỏi &amp; đáp án A/B/C/D</strong> chống trùng lặp giữa các lượt chơi.
                </li>
              </ul>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRulesModal(false)}
                  className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  Đã hiểu, chơi ngay!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ChristmasAiChat />
    </div>
  );
}
