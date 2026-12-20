"use client";

import React, { useEffect, useState } from "react";

const FX_STORAGE_KEY = "huph_christmas_fx";
const FX_EVENT = "huph-fx-change";

/** Shared toggle state for festive background animations (Santa flyby + embers) */
export function useChristmasFx(): [boolean, () => void] {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(FX_STORAGE_KEY);
      if (saved === "0") setEnabled(false);
    } catch {
      // ignore
    }
    const onSync = () => {
      try {
        setEnabled(localStorage.getItem(FX_STORAGE_KEY) !== "0");
      } catch {
        // ignore
      }
    };
    window.addEventListener(FX_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(FX_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  const toggle = () => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FX_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      window.dispatchEvent(new Event(FX_EVENT));
      return next;
    });
  };

  return [enabled, toggle];
}

/** Compact pill button allowing players to toggle Santa & heavy background motion */
export function ChristmasFxToggle({ compact = false }: { compact?: boolean }) {
  const [enabled, toggle] = useChristmasFx();
  return (
    <button
      type="button"
      onClick={toggle}
      title={
        enabled
          ? "Đang bật hiệu ứng ông già Noel bay — nhấn để chuyển chế độ nhẹ"
          : "Đang ở chế độ nhẹ — nhấn để bật lại hiệu ứng ông già Noel bay"
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
        enabled
          ? "border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
          : "border-slate-700 bg-slate-900/80 text-slate-400 hover:border-slate-500 hover:text-slate-200"
      }`}
    >
      <span>{enabled ? "🛷" : "🌙"}</span>
      {!compact && (
        <span className="hidden sm:inline">
          {enabled ? "Hiệu ứng" : "Chế độ nhẹ"}
        </span>
      )}
    </button>
  );
}

const BULB_COLORS = [
  { fill: "#FBBF24", glow: "rgba(251,191,36,0.75)" },
  { fill: "#F87171", glow: "rgba(248,113,113,0.75)" },
  { fill: "#38BDF8", glow: "rgba(56,189,248,0.75)" },
  { fill: "#34D399", glow: "rgba(52,211,153,0.75)" },
];

/** Subtle glowing Christmas fairy lights garland along the top of pages */
export function ChristmasFairyLights() {
  const bulbs = Array.from({ length: 16 }, (_, i) => {
    const color = BULB_COLORS[i % BULB_COLORS.length];
    return { id: i, color, delay: `${(i % 4) * 0.55}s` };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 w-full overflow-hidden"
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between px-3 sm:px-8">
        {bulbs.map((b, idx) => (
          <div
            key={b.id}
            className={`flex flex-col items-center ${
              idx % 2 === 1 ? "mt-1.5" : "mt-0.5"
            } ${idx >= 10 ? "hidden sm:flex" : "flex"}`}
          >
            <span className="h-2 w-[1.5px] bg-slate-500/70" />
            <span className="h-1 w-2 rounded-t-sm bg-slate-400/80" />
            <span
              className="animate-twinkle h-2.5 w-2 rounded-full"
              style={{
                backgroundColor: b.color.fill,
                boxShadow: `0 0 10px 2px ${b.color.glow}`,
                animationDelay: b.delay,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Realistic warm Christmas fireplace sticker with subtle flickering hearth glow */
export function CozyFireplaceSticker({
  className = "h-12 w-12",
}: {
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <img
        src="/images/cozy-fireplace.webp"
        alt="Bếp lửa Giáng sinh treo tất ấm áp"
        className="h-full w-full object-contain drop-shadow-[0_0_10px_rgba(249,115,22,0.45)]"
        loading="lazy"
      />
      <span
        aria-hidden="true"
        className="animate-flame pointer-events-none absolute bottom-[22%] left-1/2 h-[26%] w-[26%] -translate-x-1/2 rounded-full bg-amber-400/35 blur-[4px] mix-blend-screen"
      />
    </div>
  );
}

/** Festive Data Science Christmas Tree sticker (Cây thông KHDL) */
export function DataPineTreeSticker({
  className = "h-14 w-14",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Cây thông dữ liệu Giáng sinh"
    >
      {/* Top star */}
      <path
        d="M40 7L42.3 12.2L48 12.8L43.6 16.5L44.9 22L40 19L35.1 22L36.4 16.5L32 12.8L37.7 12.2L40 7Z"
        fill="#FBBF24"
      />
      {/* Layered pine tree */}
      <path d="M40 19L55 37H25L40 19Z" fill="#0EA5E9" fillOpacity="0.9" />
      <path d="M40 30L61 52H19L40 30Z" fill="#0284C7" fillOpacity="0.92" />
      <path d="M40 43L66 65H14L40 43Z" fill="#0369A1" />
      {/* Data network edges */}
      <path
        d="M40 27L33 41L47 45L32 57L49 58"
        stroke="#BAE6FD"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
      {/* Glowing data nodes */}
      <circle cx="40" cy="27" r="2.8" fill="#FBBF24" />
      <circle cx="33" cy="41" r="2.6" fill="#F87171" />
      <circle cx="47" cy="45" r="2.8" fill="#34D399" />
      <circle cx="32" cy="57" r="2.6" fill="#FBBF24" />
      <circle cx="49" cy="58" r="2.8" fill="#38BDF8" />
      {/* Mini bar-chart trunk */}
      <rect x="33" y="65" width="4" height="8" rx="1.2" fill="#38BDF8" />
      <rect x="38.5" y="63" width="4" height="10" rx="1.2" fill="#FBBF24" />
      <rect x="44" y="66" width="4" height="7" rx="1.2" fill="#34D399" />
    </svg>
  );
}

/** Custom Christmas sticker badge tailored to each of the 6 HUPH majors */
export function MajorChristmasSticker({
  majorSlug,
  className = "h-10 w-10",
}: {
  majorSlug: string;
  className?: string;
}) {
  switch (majorSlug) {
    case "data-science":
      return <DataPineTreeSticker className={className} />;

    case "nutrition":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Nhãn dán Dinh dưỡng Noel">
          {/* Festive red apple + ginger cookie vibe */}
          <path d="M32 16C34 10 40 9 43 11C41 15 37 17 32 16Z" fill="#10B981" />
          <path d="M32 16C31 12 29 10 27 9" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M32 19C23 16 14 23 15 35C16 46 24 54 32 52C40 54 48 46 49 35C50 23 41 16 32 19Z"
            fill="#EF4444"
          />
          <path d="M22 28C22 25 25 23 27 23" stroke="#FCA5A5" strokeWidth="2.5" strokeLinecap="round" />
          {/* Cute winter scarf ribbon around apple */}
          <path d="M16 39C24 43 40 43 48 39" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
          <circle cx="44" cy="44" r="3" fill="#10B981" />
          <circle cx="48" cy="41" r="2.2" fill="#FEF3C7" />
        </svg>
      );

    case "medical-lab":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Nhãn dán Xét nghiệm Noel">
          {/* Test tube with festive liquid & snowflake */}
          <rect x="24" y="10" width="16" height="5" rx="2.5" fill="#A855F7" />
          <path
            d="M26 15H38V44C38 48.4 35.3 52 32 52C28.7 52 26 48.4 26 44V15Z"
            fill="#1E293B"
            stroke="#C084FC"
            strokeWidth="2.4"
          />
          <path
            d="M27.5 34H36.5V44C36.5 47.4 34.5 50 32 50C29.5 50 27.5 47.4 27.5 44V34Z"
            fill="#38BDF8"
            fillOpacity="0.85"
          />
          {/* Bubbles */}
          <circle cx="31" cy="40" r="1.8" fill="#E0F2FE" />
          <circle cx="34" cy="45" r="1.4" fill="#E0F2FE" />
          {/* Little Christmas bow */}
          <circle cx="32" cy="24" r="2.5" fill="#EF4444" />
          <path d="M29.5 24L25 21.5V26.5L29.5 24Z" fill="#EF4444" />
          <path d="M34.5 24L39 21.5V26.5L34.5 24Z" fill="#EF4444" />
          {/* Sparkle */}
          <path d="M47 18V24M44 21H50" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "rehab":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Nhãn dán Phục hồi chức năng Noel">
          {/* Warm winter heart with active pulse line & Santa cap */}
          <path
            d="M32 52C32 52 13 40.5 13 27.5C13 21.5 17.5 17 23 17C26.8 17 30 19 32 22C34 19 37.2 17 41 17C46.5 17 51 21.5 51 27.5C51 40.5 32 52 32 52Z"
            fill="#F97316"
          />
          {/* Active recovery pulse line */}
          <path
            d="M19 32H25L28.5 25L33 38L36.5 30H45"
            stroke="#FEF3C7"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Mini Santa hat on top right */}
          <path d="M36 16L45 8L51 17H36Z" fill="#DC2626" />
          <rect x="35" y="16" width="17" height="3.2" rx="1.6" fill="#F8FAFC" />
          <circle cx="45" cy="8" r="2.4" fill="#F8FAFC" />
        </svg>
      );

    case "public-health":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Nhãn dán Y tế công cộng Noel">
          {/* Christmas wreath around community shield */}
          <circle cx="32" cy="33" r="21" stroke="#10B981" strokeWidth="5.5" strokeDasharray="6 3" />
          <path
            d="M32 16L46 22V33C46 42.5 39.8 49.5 32 52C24.2 49.5 18 42.5 18 33V22L32 16Z"
            fill="#0D9488"
            stroke="#5EEAD4"
            strokeWidth="2"
          />
          <path d="M32 26V40M25 33H39" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
          {/* Holly berries */}
          <circle cx="32" cy="12" r="2.6" fill="#EF4444" />
          <circle cx="28" cy="13.5" r="2" fill="#EF4444" />
          <circle cx="36" cy="13.5" r="2" fill="#EF4444" />
        </svg>
      );

    case "social-work":
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Nhãn dán Công tác xã hội Noel">
          {/* Cozy Christmas gift box with glowing sharing heart */}
          <rect x="14" y="27" width="36" height="25" rx="4" fill="#EC4899" />
          <rect x="11" y="21" width="42" height="8" rx="3" fill="#F472B6" />
          <rect x="29" y="21" width="6" height="31" fill="#FBBF24" />
          <rect x="14" y="36" width="36" height="5" fill="#FBBF24" />
          {/* Bow */}
          <path d="M32 21C27 14 21 15 22 20C23 22 28 21 32 21Z" fill="#FDE047" />
          <path d="M32 21C37 14 43 15 42 20C41 22 36 21 32 21Z" fill="#FDE047" />
          {/* Floating warm heart */}
          <path
            d="M32 16C32 16 26 12.5 26 9.5C26 7.8 27.3 6.8 28.8 6.8C30 6.8 31.2 7.5 32 8.6C32.8 7.5 34 6.8 35.2 6.8C36.7 6.8 38 7.8 38 9.5C38 12.5 32 16 32 16Z"
            fill="#F43F5E"
          />
        </svg>
      );
  }
}

/** Cozy holiday sticker strip shown in HomeView hero */
export function CozyHolidayStrip() {
  return (
    <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-center gap-3 sm:gap-4">
      <div className="glass-card warm-hearth-glow inline-flex items-center gap-2.5 rounded-2xl border-amber-400/30 px-3.5 py-2">
        <CozyFireplaceSticker className="h-10 w-10 shrink-0" />
        <div className="text-left">
          <p className="font-serif text-xs font-bold text-amber-200">
            Góc Bếp Lửa Noel
          </p>
          <p className="text-[11px] text-slate-300">Ấm áp cùng 6 ngành HUPH</p>
        </div>
      </div>

      <div className="glass-card cyber-glow inline-flex items-center gap-2.5 rounded-2xl border-sky-400/30 px-3.5 py-2">
        <DataPineTreeSticker className="h-10 w-10 shrink-0 animate-float-slow" />
        <div className="text-left">
          <p className="font-serif text-xs font-bold text-sky-200">
            Cây Thông Dữ Liệu
          </p>
          <p className="text-[11px] text-slate-300">Đảo 480 câu chống trùng</p>
        </div>
      </div>
    </div>
  );
}

/** Animated friendly Python snake (blue & yellow) wearing a festive Santa hat */
export function PythonSantaMascot({
  className = "h-12 w-12",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`animate-snake-wiggle ${className}`}
      role="img"
      aria-label="Rắn Python đội mũ Ông già Noel"
    >
      {/* Soft cyan-gold aura */}
      <circle cx="40" cy="46" r="26" fill="#38BDF8" fillOpacity="0.14" />

      {/* Lower yellow coiled Python tail */}
      <path
        d="M24 62C18 62 15 56 19 51C23 46 34 48 45 48C56 48 63 53 60 61C57 68 43 69 31 67"
        stroke="#FACC15"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Yellow tail highlight */}
      <path
        d="M24 62C20 61 19 56 22 53C26 50 36 51 45 51C53 51 58 55 56 60"
        stroke="#FEF08A"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />

      {/* Upper blue coiled Python body + cute head */}
      <path
        d="M26 51C22 44 26 35 37 34C48 33 55 39 51 46"
        stroke="#0284C7"
        strokeWidth="11"
        strokeLinecap="round"
      />
      {/* Head */}
      <ellipse cx="40" cy="36" rx="14.5" ry="11.5" fill="#0EA5E9" />
      <ellipse cx="38" cy="34" rx="10" ry="7" fill="#38BDF8" fillOpacity="0.55" />

      {/* Blinking cute eyes */}
      <g className="animate-eye-blink" style={{ transformOrigin: "40px 35px" }}>
        <circle cx="34.5" cy="35" r="2.7" fill="#0F172A" />
        <circle cx="33.7" cy="34.1" r="1" fill="#FFFFFF" />
        <circle cx="45.5" cy="35" r="2.7" fill="#0F172A" />
        <circle cx="44.7" cy="34.1" r="1" fill="#FFFFFF" />
      </g>
      {/* Rosy cheeks */}
      <ellipse cx="30" cy="39" rx="2.3" ry="1.4" fill="#FB7185" fillOpacity="0.65" />
      <ellipse cx="50" cy="39" rx="2.3" ry="1.4" fill="#FB7185" fillOpacity="0.65" />
      {/* Happy smile & tiny forked tongue */}
      <path
        d="M36 40.5C38 42.5 42 42.5 44 40.5"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M40 42.2V46.2M40 46.2L38.3 48M40 46.2L41.7 48"
        stroke="#F43F5E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Fluffy Santa Hat perched on Python's head */}
      <path
        d="M27 26C30 13 43 9 53 16C57 19 59 23 60 25L50 25C45 21 34 22 27 26Z"
        fill="#DC2626"
      />
      <path
        d="M31 23C34 15 43 12 50 17"
        stroke="#FCA5A5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* White fur trim */}
      <rect x="25" y="23.5" width="29" height="5.5" rx="2.75" fill="#F8FAFC" />
      {/* Bouncing pom-pom */}
      <circle cx="60" cy="25" r="4.2" fill="#F8FAFC" />
      {/* Tiny sparkling star */}
      <path d="M17 20V25M14.5 22.5H19.5" stroke="#FBBF24" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** Mini festive coding laptop badge (Hiệu ứng máy tính + code Noel KHDL) */
export function CyberLaptopChristmasBadge({
  className = "h-11 w-14",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 84 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`animate-float-slow ${className}`}
      role="img"
      aria-label="Máy tính lập trình Giáng sinh KHDL"
    >
      {/* Floating binary sparks above screen */}
      <text x="12" y="10" fill="#38BDF8" fontSize="8" fontFamily="monospace" fontWeight="bold" className="animate-twinkle">
        01
      </text>
      <text x="62" y="11" fill="#FBBF24" fontSize="8" fontFamily="monospace" fontWeight="bold" className="animate-twinkle" style={{ animationDelay: "0.8s" }}>
        {"{}"}
      </text>
      {/* Laptop Screen Frame */}
      <rect x="13" y="13" width="58" height="36" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.2" />
      {/* Screen inner glow */}
      <rect x="16.5" y="16.5" width="51" height="29" rx="2.5" fill="#0B1B36" />
      {/* Terminal window dots */}
      <circle cx="21" cy="20.5" r="1.4" fill="#EF4444" />
      <circle cx="25.5" cy="20.5" r="1.4" fill="#FBBF24" />
      <circle cx="30" cy="20.5" r="1.4" fill="#10B981" />
      {/* Code lines on laptop screen */}
      <rect x="20" y="25.5" width="18" height="2.4" rx="1.2" fill="#38BDF8" />
      <rect x="41" y="25.5" width="14" height="2.4" rx="1.2" fill="#FACC15" />
      <rect x="20" y="31" width="11" height="2.4" rx="1.2" fill="#34D399" />
      <rect x="34" y="31" width="22" height="2.4" rx="1.2" fill="#F472B6" />
      <rect x="20" y="36.5" width="16" height="2.4" rx="1.2" fill="#BAE6FD" />
      {/* Blinking terminal cursor */}
      <rect x="39" y="35.8" width="3.2" height="4.2" rx="0.8" fill="#FBBF24" className="animate-cursor-blink" />
      {/* Laptop Base */}
      <path d="M7 50H77L73 56H11L7 50Z" fill="#334155" stroke="#64748B" strokeWidth="1.4" />
      <rect x="34" y="51.5" width="16" height="2" rx="1" fill="#38BDF8" fillOpacity="0.8" />
    </svg>
  );
}

/** Hero decorative banner right above the main headline: Animated Python Santa + Coding Terminal */
export function HeroCyberChristmasBadge() {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
      <CyberLaptopChristmasBadge className="h-11 w-14 sm:h-13 sm:w-16 shrink-0 drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]" />

      <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-slate-900/80 px-4 py-1.5 shadow-[0_0_24px_rgba(56,189,248,0.2)] backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <code className="font-mono text-[11px] sm:text-xs font-bold text-sky-300">
          python huph_noel.py
        </code>
        <span className="animate-cursor-blink inline-block h-3.5 w-1.5 rounded-xs bg-amber-300" />
        <span className="hidden sm:inline text-xs text-slate-400">•</span>
        <span className="hidden sm:inline text-xs font-bold text-amber-200">
          3 Mốc Quà Bí Mật 🎁
        </span>
      </div>

      <PythonSantaMascot className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 drop-shadow-[0_0_14px_rgba(250,204,21,0.45)]" />
    </div>
  );
}

const SKY_STARS = [
  { top: "8%", left: "12%", size: 3, delay: "0s" },
  { top: "14%", left: "28%", size: 2, delay: "0.7s" },
  { top: "6%", left: "46%", size: 3, delay: "1.4s" },
  { top: "18%", left: "63%", size: 2.5, delay: "0.4s" },
  { top: "10%", left: "78%", size: 3, delay: "1.1s" },
  { top: "22%", left: "88%", size: 2, delay: "1.8s" },
  { top: "26%", left: "18%", size: 2, delay: "1.3s" },
  { top: "16%", left: "41%", size: 2, delay: "0.9s" },
  { top: "24%", left: "71%", size: 2.5, delay: "0.2s" },
];

/**
 * Full-viewport atmospheric Christmas background:
 * - Soft drifting Aurora Borealis & twinkling winter night stars + glowing moon
 * - Animated Santa Claus sleigh with Rudolph & reindeer gliding across the sky dropping sparkling gifts
 * - Cozy brick fireplace with 3 swaying Christmas stockings, flickering fire & rising embers (bottom-left)
 * - Snow-dusted pine trees & glowing gift boxes silhouette (bottom-right)
 */
export function ChristmasBackgroundScene({
  subtle = false,
}: {
  subtle?: boolean;
}) {
  const [fxEnabled] = useChristmasFx();
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${
          subtle ? "opacity-55" : "opacity-100"
        }`}
      >
      {/* 1. Soft Aurora Borealis Ribbons */}
      <div
        className="animate-aurora absolute -left-24 -top-24 h-[420px] w-[62vw] rounded-full blur-[95px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(56,189,248,0.24), rgba(16,185,129,0.12) 48%, transparent 72%)",
        }}
      />
      <div
        className="animate-aurora absolute -right-24 top-10 h-[380px] w-[55vw] rounded-full blur-[100px]"
        style={{
          animationDelay: "-5.5s",
          background:
            "radial-gradient(ellipse at center, rgba(251,191,36,0.16), rgba(239,68,68,0.10) 48%, transparent 72%)",
        }}
      />

      {/* 2. Twinkling Starfield */}
      {SKY_STARS.map((s, idx) => (
        <span
          key={idx}
          className="animate-twinkle absolute rounded-full bg-amber-100"
          style={{
            top: s.top,
            left: s.left,
            width: `${s.size}px`,
            height: `${s.size}px`,
            boxShadow: "0 0 8px rgba(254, 243, 199, 0.85)",
            animationDelay: s.delay,
          }}
        />
      ))}

      {/* 3. Luminous Winter Moon */}
      <div
        className="absolute right-8 top-14 sm:right-16 sm:top-16 h-16 w-16 sm:h-24 sm:w-24 rounded-full opacity-35 sm:opacity-45"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #FEF9C3 0%, #FDE68A 45%, rgba(251,191,36,0.12) 78%, transparent 100%)",
          boxShadow: "0 0 60px 18px rgba(253, 224, 71, 0.18)",
        }}
      />

      {/* 5. Warm Hearth Radial Glow (Bottom-Left) */}
      <div
        className="absolute -bottom-24 -left-24 h-80 w-80 sm:h-[420px] sm:w-[420px] rounded-full blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(249,115,22,0.34) 0%, rgba(251,191,36,0.16) 45%, transparent 72%)",
        }}
      />

      {/* 6. Realistic Cozy Background Fireplace with 3 Knitted Stockings & Live Ember Glow (Bottom-Left) */}
      <div className="absolute bottom-0 left-1 sm:left-5 opacity-60 sm:opacity-80">
        <div className="relative h-40 w-44 sm:h-60 sm:w-68">
          <img
            src="/images/cozy-fireplace.webp"
            alt=""
            className="h-full w-full object-contain object-bottom drop-shadow-[0_0_24px_rgba(249,115,22,0.35)]"
            loading="eager"
          />
          {/* Flickering warm firelight overlay over the hearth */}
          <div
            className="animate-flame pointer-events-none absolute bottom-[18%] left-1/2 h-[32%] w-[34%] -translate-x-1/2 rounded-full blur-md mix-blend-screen"
            style={{
              background:
                "radial-gradient(circle, rgba(254,240,138,0.65) 0%, rgba(249,115,22,0.45) 55%, transparent 80%)",
            }}
          />
          {/* Rising golden embers */}
          <span
            className="animate-ember pointer-events-none absolute bottom-[34%] left-[44%] h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_6px_#FBBF24]"
            style={{ animationDelay: "0s" }}
          />
          <span
            className="animate-ember pointer-events-none absolute bottom-[36%] left-[53%] h-1.5 w-1.5 rounded-full bg-orange-300 shadow-[0_0_6px_#FB923C]"
            style={{ animationDelay: "1.1s" }}
          />
          <span
            className="animate-ember pointer-events-none absolute bottom-[32%] left-[49%] h-1 w-1 rounded-full bg-yellow-100 shadow-[0_0_6px_#FEF08A]"
            style={{ animationDelay: "2.1s" }}
          />
        </div>
      </div>

      {/* 7. Snow-Dusted Pine Trees & Gifts Silhouette (Bottom-Right) */}
      <div className="absolute bottom-0 right-2 sm:right-8 hidden sm:block opacity-35">
        <svg
          viewBox="0 0 180 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-44 w-48"
        >
          {/* Back smaller pine */}
          <path d="M46 54L74 104H18L46 54Z" fill="#0F766E" />
          <path d="M46 84L80 144H12L46 84Z" fill="#115E59" />
          <rect x="41" y="144" width="10" height="16" fill="#78350F" />
          {/* Main glowing Christmas pine */}
          <path
            d="M118 14L121 21L129 22L123 27L125 34L118 30L111 34L113 27L107 22L115 21L118 14Z"
            fill="#FBBF24"
          />
          <path d="M118 32L148 76H88L118 32Z" fill="#047857" />
          <path d="M118 58L158 108H78L118 58Z" fill="#065F46" />
          <path d="M118 86L168 142H68L118 86Z" fill="#064E3B" />
          <rect x="111" y="142" width="14" height="18" fill="#78350F" />
          {/* Twinkling ornaments on background tree */}
          <circle cx="110" cy="66" r="3" fill="#FBBF24" className="animate-twinkle" />
          <circle cx="128" cy="84" r="3" fill="#F87171" className="animate-twinkle" style={{ animationDelay: "0.7s" }} />
          <circle cx="102" cy="108" r="3.2" fill="#38BDF8" className="animate-twinkle" style={{ animationDelay: "1.3s" }} />
          <circle cx="136" cy="122" r="3" fill="#FBBF24" className="animate-twinkle" style={{ animationDelay: "0.4s" }} />
          {/* Gift boxes under tree */}
          <rect x="78" y="140" width="22" height="20" rx="2" fill="#DC2626" />
          <rect x="87" y="140" width="4" height="20" fill="#FDE047" />
          <rect x="134" y="143" width="20" height="17" rx="2" fill="#0284C7" />
          <rect x="142" y="143" width="4" height="17" fill="#F8FAFC" />
        </svg>
      </div>
      </div>

      {/* Dedicated realistic flying Santa Sleigh layer (always visibly soaring across screen, never blocks clicks) */}
      {fxEnabled && (
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[15] overflow-hidden select-none ${
          subtle ? "opacity-45" : "opacity-95"
        }`}
      >
        <div className="animate-sleigh absolute left-0 top-0">
          <div className="relative flex items-center">
            {/* Sparkling golden gift dust trailing behind sleigh */}
            <span
              className="animate-gift-drop absolute left-10 bottom-5 h-3 w-3 rounded-sm bg-amber-300 shadow-[0_0_12px_#FBBF24]"
              style={{ animationDelay: "0s" }}
            />
            <span
              className="animate-gift-drop absolute left-20 bottom-7 h-2.5 w-2.5 rounded-sm bg-rose-400 shadow-[0_0_12px_#FB7185]"
              style={{ animationDelay: "0.7s" }}
            />
            <span
              className="animate-gift-drop absolute left-4 bottom-3 h-2.5 w-2.5 rounded-sm bg-emerald-300 shadow-[0_0_12px_#34D399]"
              style={{ animationDelay: "1.4s" }}
            />

            <img
              src="/images/santa-sleigh.webp"
              alt=""
              className="w-56 sm:w-80 md:w-96 h-auto object-contain drop-shadow-[0_6px_24px_rgba(251,191,36,0.38)]"
              loading="eager"
            />
          </div>
        </div>
      </div>
      )}
    </>
  );
}
