"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import {
  Gift,
  Home,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import { HuphChristmasLogo } from "@frontend/components/HuphChristmasLogo";
import { MAJORS, type MajorConfig } from "@database/seeds/majors";

interface MajorWithCount extends MajorConfig {
  playCount?: number;
}

interface RewardStock {
  id: string;
  tier_name: string;
  min_score: number;
  name: string;
  short_name: string;
  emoji: string;
  stock_total: number;
  stock_remaining: number;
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

export default function LiveTvView() {
  const [majors, setMajors] = useState<MajorWithCount[]>(MAJORS);
  const [rewards, setRewards] = useState<RewardStock[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalPlays, setTotalPlays] = useState(0);
  const [avgScore, setAvgScore] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");
  const [joinUrl, setJoinUrl] = useState("https://minigame-huph.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setJoinUrl(window.location.origin);
    }
  }, []);

  const fetchLive = useCallback(async () => {
    try {
      const [mRes, lRes] = await Promise.all([
        fetch("/api/majors", { cache: "no-store" }),
        fetch("/api/leaderboard?limit=8", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const mData = await mRes.json();
        if (Array.isArray(mData.majors)) setMajors(mData.majors);
        if (Array.isArray(mData.rewards)) setRewards(mData.rewards);
        if (typeof mData.totalPlays === "number") setTotalPlays(mData.totalPlays);
      }
      if (lRes.ok) {
        const lData = await lRes.json();
        if (Array.isArray(lData.entries)) setLeaderboard(lData.entries);
        if (lData.summary) {
          setAvgScore(Number(lData.summary.avgScore || 0));
          setPerfectCount(Number(lData.summary.perfectCount || 0));
        }
      }
      setLastUpdated(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      // ignore transient network blip on TV display
    }
  }, []);

  useEffect(() => {
    fetchLive();
  }, [fetchLive]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(fetchLive, 6000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchLive]);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const sortedMajors = [...majors].sort(
    (a, b) => (b.playCount || 0) - (a.playCount || 0)
  );
  const maxMajorPlays = Math.max(1, ...sortedMajors.map((m) => m.playCount || 0));

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0B1224] via-[#0F1E3A] to-[#090F1E] text-white">
      <SnowfallCanvas mode="cyber" density={55} />

      {/* Top TV Bar */}
      <header className="relative z-10 border-b border-sky-400/20 bg-slate-950/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3.5">
            <HuphChristmasLogo className="h-12 w-12 shrink-0" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-sky-400">
                Trường Đại học Y tế Công cộng (HUPH) • Live Event Board
              </p>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                🎄 HUPH WINTER QUEST — VUI GIÁNG SINH, RINH QUÀ XINH
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE {lastUpdated ? `• ${lastUpdated}` : ""}
            </span>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400 cursor-pointer"
            >
              {autoRefresh ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Tạm dừng
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Tiếp tục
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Toàn màn hình
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" /> Trang chủ
            </Link>
          </div>
        </div>
      </header>

      {/* Main TV Grid */}
      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left: Huge QR Code + Live KPIs + Gift Stocks */}
        <section className="space-y-5 lg:col-span-5">
          <div className="glass-card cyber-glow rounded-3xl p-6 text-center">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1 text-xs font-extrabold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              QUÉT MÃ QR CHƠI NGAY TRÊN ĐIỆN THOẠI!
            </div>
            <p className="text-xs text-slate-300">
              360 câu hỏi đảo ngẫu nhiên • 10 câu vui (20s/câu) • 4 mốc quà tặng tức thì
            </p>

            <div className="my-5 inline-flex flex-col items-center rounded-3xl bg-white p-4 shadow-[0_0_36px_rgba(56,189,248,0.35)]">
              <QRCodeCanvas
                value={joinUrl}
                size={210}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                level="M"
              />
              <span className="mt-2 font-mono text-xs font-extrabold text-slate-800">
                {joinUrl.replace(/^https?:\/\//, "")}
              </span>
            </div>

            {/* 3 Live KPI tiles */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3">
                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Users className="h-3.5 w-3.5 text-sky-400" /> Lượt chơi
                </p>
                <p className="mt-1 text-2xl font-black text-sky-300">{totalPlays}</p>
              </div>
              <div className="rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3">
                <p className="text-[11px] text-slate-400">Điểm TB</p>
                <p className="mt-1 text-2xl font-black text-emerald-300">
                  {avgScore}/10
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3">
                <p className="text-[11px] text-amber-200">Siêu Sao 10/10</p>
                <p className="mt-1 text-2xl font-black text-amber-300">
                  {perfectCount}
                </p>
              </div>
            </div>
          </div>

          {/* 4 Reward Stocks Live */}
          <div className="glass-card rounded-3xl p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-amber-300">
              <Gift className="h-4 w-4" /> Quà Tặng Còn Lại Tại Gian Hàng
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {rewards.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-slate-700/70 bg-slate-900/75 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg">{r.emoji}</span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                      {r.stock_remaining}/{r.stock_total}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-extrabold text-white truncate">
                    {r.short_name}
                  </p>
                  <p className="text-[11px] text-amber-300">Đạt ≥ {r.min_score}/10 câu</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: 6-Major Race + Live Top Leaderboard */}
        <section className="space-y-5 lg:col-span-7">
          {/* Cuộc đua 6 ngành */}
          <div className="glass-card rounded-3xl p-6">
            <h2 className="mb-4 text-base font-extrabold uppercase tracking-wider text-sky-300">
              🏁 Cuộc Đua Lượt Tham Gia Giữa 6 Ngành Học HUPH
            </h2>
            <div className="space-y-3.5">
              {sortedMajors.map((m, idx) => {
                const cnt = m.playCount || 0;
                const pct = Math.max(4, Math.round((cnt / maxMajorPlays) * 100));
                return (
                  <div key={m.slug}>
                    <div className="mb-1 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-bold text-white">
                        #{idx + 1} {m.name}
                      </span>
                      <span className="font-mono font-extrabold text-sky-300">
                        {cnt} lượt
                      </span>
                    </div>
                    <div className="h-3.5 overflow-hidden rounded-full bg-slate-900/90 border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: m.theme.primary,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bảng Vàng Top Siêu Sao */}
          <div className="glass-card gold-glow rounded-3xl p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold uppercase tracking-wider text-amber-300">
              <Trophy className="h-5 w-5" /> Bảng Vàng Top Siêu Sao HUPH
            </h2>
            {leaderboard.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Chưa có người chơi — hãy là người đầu tiên quét mã QR để ghi tên lên Bảng Vàng!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {leaderboard.map((entry, idx) => {
                  const major = MAJORS.find((m) => m.slug === entry.major_slug);
                  const medal =
                    idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-white">
                          <span className="mr-1.5">{medal}</span>
                          {entry.player_name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {major?.shortName || entry.major_slug} • {entry.duration_seconds}s
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 font-mono text-sm font-black ${
                          entry.score === 10
                            ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                            : "bg-sky-500/20 text-sky-300"
                        }`}
                      >
                        {entry.score}/{entry.total_questions}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
