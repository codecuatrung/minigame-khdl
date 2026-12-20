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

/** Clean, delicate curved fairy-light string along the top edge (zero boxy clipping) */
export function ChristmasFairyLights() {
  const bulbs = Array.from({ length: 14 }, (_, i) => {
    const color = BULB_COLORS[i % BULB_COLORS.length];
    return { id: i, color, delay: `${(i % 4) * 0.55}s` };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 w-full overflow-hidden select-none"
    >
      <div className="relative mx-auto flex max-w-6xl items-start justify-between px-4 sm:px-10 pt-0.5 pb-1">
        {/* Subtle curved wire */}
        <svg
          viewBox="0 0 1200 18"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-4 w-full opacity-35"
        >
          <path
            d="M0 2 Q 150 16, 300 4 T 600 4 T 900 4 T 1200 2"
            stroke="#94A3B8"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>
        {bulbs.map((b, idx) => (
          <div
            key={b.id}
            className={`relative flex flex-col items-center ${
              idx % 2 === 1 ? "mt-2" : "mt-0.5"
            } ${idx >= 9 ? "hidden sm:flex" : "flex"}`}
          >
            <span className="h-1.5 w-[1px] bg-slate-400/60" />
            <span
              className="animate-twinkle h-2 w-2 rounded-full"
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

/** Realistic 3D Data Science Christmas Tree sticker (Cây thông KHDL) */
export function DataPineTreeSticker({
  className = "h-12 w-12",
}: {
  className?: string;
}) {
  return (
    <img
      src="/images/christmas-tree-data.webp"
      alt="Cây thông dữ liệu Giáng sinh"
      className={`object-contain drop-shadow-[0_0_12px_rgba(56,189,248,0.45)] ${className}`}
      loading="lazy"
    />
  );
}

const MAJOR_ICON_META: Record<string, { src: string; alt: string; glow: string }> = {
  "data-science": {
    src: "/images/major-data-science.webp?v=2",
    alt: "Biểu tượng 3D Laptop và biểu đồ dữ liệu Khoa học dữ liệu Giáng sinh",
    glow: "rgba(56,189,248,0.52)",
  },
  nutrition: {
    src: "/images/major-nutrition.webp",
    alt: "Biểu tượng 3D Dinh dưỡng Giáng sinh",
    glow: "rgba(251,191,36,0.42)",
  },
  "medical-lab": {
    src: "/images/major-medical-lab.webp",
    alt: "Biểu tượng 3D Kỹ thuật xét nghiệm y học Giáng sinh",
    glow: "rgba(192,132,252,0.45)",
  },
  rehab: {
    src: "/images/major-rehab.webp",
    alt: "Biểu tượng 3D Kỹ thuật phục hồi chức năng Giáng sinh",
    glow: "rgba(251,146,60,0.45)",
  },
  "public-health": {
    src: "/images/major-public-health.webp",
    alt: "Biểu tượng 3D Y tế công cộng Giáng sinh",
    glow: "rgba(16,185,129,0.45)",
  },
  "social-work": {
    src: "/images/major-social-work.webp",
    alt: "Biểu tượng 3D Công tác xã hội Giáng sinh",
    glow: "rgba(244,114,182,0.45)",
  },
};

/** Ornate Christmas corner filigree, frost hairline & mini holly accent for cards */
export function FestiveCardTrim({
  active = false,
  accentColor = "#FBBF24",
  variant = "major",
}: {
  active?: boolean;
  accentColor?: string;
  variant?: "major" | "panel";
}) {
  const cornerColor = active ? accentColor : variant === "panel" ? "#FCD34D" : "#BAE6FD";
  const cornerOpacity = active ? 0.92 : variant === "panel" ? 0.55 : 0.42;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Top frost & snow-glint highlight rim */}
      <div
        className="absolute inset-x-4 top-0 h-[1.5px]"
        style={{
          background: active
            ? `linear-gradient(90deg, transparent, ${accentColor}cc, rgba(255,255,255,0.85), ${accentColor}cc, transparent)`
            : "linear-gradient(90deg, transparent, rgba(224,242,254,0.45), rgba(254,243,199,0.5), rgba(224,242,254,0.45), transparent)",
        }}
      />

      {/* Inner delicate double-border glow when active */}
      <div
        className={`absolute inset-[4px] rounded-[inherit] border transition-opacity duration-300 ${
          active ? "opacity-100" : "opacity-35 group-hover:opacity-75"
        }`}
        style={{
          borderColor: active ? `${accentColor}40` : "rgba(254, 243, 199, 0.14)",
        }}
      />

      {/* Top-Left ornate Christmas corner bracket */}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="absolute left-1.5 top-1.5 h-5 w-5 transition-opacity duration-300 group-hover:opacity-95"
        style={{ opacity: cornerOpacity }}
      >
        <path
          d="M2 18V7C2 4.2 4.2 2 7 2H18"
          stroke={cornerColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M5.5 11.5C5.5 8 8 5.5 11.5 5.5"
          stroke="#FEF08A"
          strokeWidth="1"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <circle cx="5.5" cy="5.5" r="1.35" fill="#FEF08A" />
      </svg>

      {/* Top-Right ornate corner (or mini holly-berry emblem when active on major card) */}
      {active && variant === "major" ? (
        <svg
          viewBox="0 0 38 38"
          fill="none"
          className="absolute right-1.5 top-1.5 h-7 w-7 drop-shadow-[0_2px_6px_rgba(220,38,38,0.45)]"
        >
          {/* Corner gold arc */}
          <path
            d="M12 3H29C32.3 3 35 5.7 35 9V26"
            stroke="#FDE047"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          {/* Left holly leaf */}
          <path
            d="M25 11C20 8.5 15.5 10.5 14 14C17.5 14.2 20 15.8 23.5 14.5Z"
            fill="#15803D"
            stroke="#86EFAC"
            strokeWidth="0.7"
          />
          {/* Right holly leaf */}
          <path
            d="M27.5 13C30.5 17 29.5 22 26.5 24.5C25.5 21.2 24.2 18.5 25.2 14.8Z"
            fill="#16A34A"
            stroke="#86EFAC"
            strokeWidth="0.7"
          />
          {/* 3 festive red berries */}
          <circle cx="25.8" cy="12.2" r="2.3" fill="#EF4444" />
          <circle cx="28.3" cy="14.4" r="2.1" fill="#DC2626" />
          <circle cx="23.6" cy="14.5" r="2.0" fill="#DC2626" />
          <circle cx="25.3" cy="11.6" r="0.65" fill="#FECACA" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          className="absolute right-1.5 top-1.5 h-5 w-5 transition-opacity duration-300 group-hover:opacity-95"
          style={{ opacity: cornerOpacity }}
        >
          <path
            d="M10 2H21C23.8 2 26 4.2 26 7V18"
            stroke={cornerColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M16.5 5.5C20 5.5 22.5 8 22.5 11.5"
            stroke="#FEF08A"
            strokeWidth="1"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <circle cx="22.5" cy="5.5" r="1.35" fill="#FEF08A" />
        </svg>
      )}

      {/* Bottom-Left corner bracket + subtle starlight */}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="absolute bottom-1.5 left-1.5 h-5 w-5 transition-opacity duration-300 group-hover:opacity-95"
        style={{ opacity: cornerOpacity * 0.9 }}
      >
        <path
          d="M2 10V21C2 23.8 4.2 26 7 26H18"
          stroke={cornerColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M6.5 19.5L7.3 21.3L9.1 22.1L7.3 22.9L6.5 24.7L5.7 22.9L3.9 22.1L5.7 21.3L6.5 19.5Z"
          fill="#FEF08A"
        />
      </svg>

      {/* Bottom-Right corner bracket */}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="absolute bottom-1.5 right-1.5 h-5 w-5 transition-opacity duration-300 group-hover:opacity-95"
        style={{ opacity: cornerOpacity * 0.9 }}
      >
        <path
          d="M26 10V21C26 23.8 23.8 26 21 26H10"
          stroke={cornerColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="22.5" cy="22.5" r="1.25" fill="#FEF08A" />
      </svg>
    </div>
  );
}

/** Delicate golden inner frame & twin starlight sparkles for festive CTA buttons */
export function FestiveButtonOrnaments() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Inner gilded double-rim */}
      <span className="absolute inset-[3px] rounded-[13px] border border-amber-200/35" />
      {/* Top snow-gloss sheen */}
      <span className="absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-100/80 to-transparent" />
      {/* Left 4-point golden star */}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="animate-twinkle absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
      >
        <path
          d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
          fill="#FEF08A"
        />
      </svg>
      {/* Right miniature sparkle */}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="animate-twinkle absolute right-3 top-2 h-2.5 w-2.5"
        style={{ animationDelay: "0.9s" }}
      >
        <path
          d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
          fill="#FDE047"
        />
      </svg>
    </span>
  );
}

/** Realistic 3D Christmas emblem tailored to each of the 6 HUPH majors */
export function MajorChristmasSticker({
  majorSlug,
  className = "h-12 w-12",
}: {
  majorSlug: string;
  className?: string;
}) {
  const item = MAJOR_ICON_META[majorSlug] ?? MAJOR_ICON_META["social-work"];
  return (
    <img
      src={item.src}
      alt={item.alt}
      className={`object-contain ${className}`}
      style={{ filter: `drop-shadow(0 2px 10px ${item.glow})` }}
      loading="lazy"
    />
  );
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
      {/* Soft HUPH emerald-gold aura */}
      <circle cx="40" cy="46" r="26" fill="#10B981" fillOpacity="0.16" />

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

      {/* Upper HUPH emerald green coiled Python body + cute head */}
      <path
        d="M26 51C22 44 26 35 37 34C48 33 55 39 51 46"
        stroke="#059669"
        strokeWidth="11"
        strokeLinecap="round"
      />
      {/* Head */}
      <ellipse cx="40" cy="36" rx="14.5" ry="11.5" fill="#10B981" />
      <ellipse cx="38" cy="34" rx="10" ry="7" fill="#34D399" fillOpacity="0.55" />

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
      {/* 0. Full-Screen Cinematic Winter Wonderland Aurora & Snowy Village Panorama */}
      <img
        src="/images/winter-wonderland-bg.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-bottom saturate-115 contrast-105"
        loading="eager"
      />
      {/* Balanced cinema vignette: lets Aurora & Moon shine vividly at top, keeps center cards ultra-readable */}
      <div
        className="absolute inset-0"
        style={{
          background: subtle
            ? "linear-gradient(180deg, rgba(5,11,24,0.62) 0%, rgba(6,14,30,0.58) 55%, rgba(5,11,24,0.72) 100%)"
            : "radial-gradient(ellipse 80% 55% at 50% 42%, rgba(5,11,24,0.46) 0%, rgba(5,11,24,0.18) 65%, rgba(4,9,20,0.52) 100%)",
        }}
      />

      {/* 1. Soft Drifting Aurora Shimmer Enhancement */}
      <div
        className="animate-aurora absolute -left-20 -top-24 h-[380px] w-[60vw] rounded-full blur-[95px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(45,212,191,0.22), rgba(56,189,248,0.10) 50%, transparent 72%)",
        }}
      />
      <div
        className="animate-aurora absolute -right-16 top-6 h-[340px] w-[50vw] rounded-full blur-[100px]"
        style={{
          animationDelay: "-5.5s",
          background:
            "radial-gradient(ellipse at center, rgba(251,191,36,0.14), rgba(52,211,153,0.10) 48%, transparent 72%)",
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

      {/* 3. Warm Hearth Radial Glow (Bottom-Left) */}
      <div
        className="absolute -bottom-24 -left-24 h-80 w-80 sm:h-[420px] sm:w-[420px] rounded-full blur-[95px]"
        style={{
          background:
            "radial-gradient(circle, rgba(249,115,22,0.38) 0%, rgba(251,191,36,0.16) 45%, transparent 72%)",
        }}
      />

      {/* 4. Cozy Background Fireplace blended naturally at bottom-left */}
      <div className="absolute -bottom-1 left-1 sm:left-4 opacity-75 sm:opacity-90">
        <div className="relative h-36 w-40 sm:h-52 sm:w-60">
          <img
            src="/images/cozy-fireplace.webp"
            alt=""
            className="h-full w-full object-contain object-bottom drop-shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
            style={{
              maskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, black 14%, black 100%)",
              WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, black 14%, black 100%)",
            }}
            loading="eager"
          />
          {/* Flickering warm firelight overlay over the hearth */}
          <div
            className="animate-flame pointer-events-none absolute bottom-[18%] left-1/2 h-[32%] w-[34%] -translate-x-1/2 rounded-full blur-md mix-blend-screen"
            style={{
              background:
                "radial-gradient(circle, rgba(254,240,138,0.68) 0%, rgba(249,115,22,0.48) 55%, transparent 80%)",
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

      {/* 5. Realistic 3D Snow-Dusted Data Christmas Tree & Gifts blended at bottom-right */}
      <div className="absolute -bottom-1 right-1 sm:right-5 hidden sm:block opacity-85">
        <div className="relative h-56 w-44 lg:h-68 lg:w-54">
          {/* Soft snowy cyan-gold glow behind tree */}
          <div
            className="pointer-events-none absolute inset-x-2 bottom-4 h-36 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(251,191,36,0.12) 55%, transparent 80%)",
            }}
          />
          <img
            src="/images/christmas-tree-data.webp"
            alt=""
            className="relative h-full w-full object-contain object-bottom drop-shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
            loading="eager"
          />
          {/* Twinkling star topper halo */}
          <span
            className="animate-twinkle pointer-events-none absolute left-1/2 top-[5%] h-7 w-7 -translate-x-1/2 rounded-full bg-amber-300/50 blur-md"
          />
        </div>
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
