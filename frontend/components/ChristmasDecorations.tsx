"use client";

import React, { useEffect, useId, useState } from "react";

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

/** Ornate Christmas pine-vine garland, golden jingle bells, holly & filigree frame for cards */
export function FestiveCardTrim({
  active = false,
  accentColor = "#FBBF24",
  variant = "major",
}: {
  active?: boolean;
  accentColor?: string;
  variant?: "major" | "panel";
}) {
  const uid = useId().replace(/:/g, "");
  const cornerColor = active ? accentColor : variant === "panel" ? "#FCD34D" : "#BAE6FD";
  const showTwinBells = active || variant === "panel";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
    >
      {/* Animated rotating gold & ice luminous rim on selected major card */}
      {active && variant === "major" && <div className="festive-running-rim" />}

      {/* Clipped inner frame: frost hairline, glowing double-border, and twinkling string beads */}
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
        {/* Top snow-frost luminous rim */}
        <div
          className="absolute inset-x-6 top-0 h-[2px]"
          style={{
            background: active
              ? `linear-gradient(90deg, transparent, ${accentColor}dd, rgba(255,255,255,0.9), ${accentColor}dd, transparent)`
              : "linear-gradient(90deg, transparent, rgba(224,242,254,0.45), rgba(254,243,199,0.58), rgba(224,242,254,0.45), transparent)",
          }}
        />

        {/* Delicate inner gilded/icy double-border */}
        <div
          className={`absolute inset-[4px] rounded-[inherit] border transition-opacity duration-300 ${
            active ? "opacity-100" : "opacity-40 group-hover:opacity-80"
          }`}
          style={{
            borderColor: active ? `${accentColor}48` : "rgba(254, 243, 199, 0.16)",
          }}
        />

        {/* Delicate fairy-light vine strand draping along the top center edge */}
        <svg
          viewBox="0 0 320 22"
          preserveAspectRatio="none"
          fill="none"
          className={`absolute inset-x-10 top-0 h-5 w-[calc(100%-5rem)] transition-opacity duration-300 ${
            showTwinBells ? "opacity-90" : "opacity-55 group-hover:opacity-85"
          }`}
        >
          {/* Thin curving pine/gold vine wire */}
          <path
            d="M0 3 Q80 12 160 4 Q240 12 320 3"
            stroke="#15803D"
            strokeWidth="1.6"
            strokeOpacity="0.75"
          />
          <path
            d="M0 2.5 Q80 11 160 3.5 Q240 11 320 2.5"
            stroke="#FDE047"
            strokeWidth="0.75"
            strokeOpacity="0.6"
          />
          {/* Tiny glowing Christmas fairy bulbs along the vine */}
          <circle cx="48" cy="7.5" r="2.2" fill="#FDE047" className="animate-twinkle" />
          <circle cx="105" cy="8.5" r="2.1" fill="#F87171" className="animate-twinkle" style={{ animationDelay: "0.6s" }} />
          <circle cx="160" cy="4.2" r="2.4" fill="#38BDF8" className="animate-twinkle" style={{ animationDelay: "1.1s" }} />
          <circle cx="215" cy="8.5" r="2.1" fill="#FDE047" className="animate-twinkle" style={{ animationDelay: "0.3s" }} />
          <circle cx="272" cy="7.5" r="2.2" fill="#4ADE80" className="animate-twinkle" style={{ animationDelay: "0.9s" }} />
        </svg>

        {/* Bottom-left curving ivy vine + 4-point star */}
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="absolute bottom-1 left-1 h-9 w-9 transition-opacity duration-300 group-hover:opacity-100"
          style={{ opacity: showTwinBells ? 0.92 : 0.65 }}
        >
          <path
            d="M4 16V35C4 40 8 44 13 44H34"
            stroke={cornerColor}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          {/* Ivy leaves */}
          <path
            d="M7 33C4 28 7 24 11 25C11 29 9.5 32 7 33Z"
            fill="#15803D"
            stroke="#86EFAC"
            strokeWidth="0.6"
          />
          <path
            d="M14 41C18 37 23 38 24 42C20 43.5 16.5 43 14 41Z"
            fill="#16A34A"
            stroke="#86EFAC"
            strokeWidth="0.6"
          />
          {/* Berry & twinkling gold star */}
          <circle cx="9.5" cy="38.5" r="2" fill="#EF4444" />
          <circle cx="12.5" cy="40.2" r="1.5" fill="#DC2626" />
          <path
            d="M15 31L16 33.4L18.4 34.4L16 35.4L15 37.8L14 35.4L11.6 34.4L14 33.4L15 31Z"
            fill="#FEF08A"
          />
        </svg>

        {/* Bottom-right curving ivy vine + holly berries */}
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="absolute bottom-1 right-1 h-9 w-9 transition-opacity duration-300 group-hover:opacity-100"
          style={{ opacity: showTwinBells ? 0.92 : 0.65 }}
        >
          <path
            d="M44 16V35C44 40 40 44 35 44H14"
            stroke={cornerColor}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          <path
            d="M41 33C44 28 41 24 37 25C37 29 38.5 32 41 33Z"
            fill="#15803D"
            stroke="#86EFAC"
            strokeWidth="0.6"
          />
          <path
            d="M34 41C30 37 25 38 24 42C28 43.5 31.5 43 34 41Z"
            fill="#16A34A"
            stroke="#86EFAC"
            strokeWidth="0.6"
          />
          <circle cx="38.5" cy="38.5" r="2" fill="#EF4444" />
          <circle cx="35.5" cy="40.2" r="1.5" fill="#DC2626" />
          <circle cx="38" cy="37.8" r="0.6" fill="#FECACA" />
        </svg>
      </div>

      {/* Overhanging Top-Left Pine & Ivy Vine Garland with dangling crystal snowflake */}
      <svg
        viewBox="0 0 64 56"
        fill="none"
        className="absolute -left-1.5 -top-1.5 z-20 h-11 w-12 drop-shadow-[0_3px_8px_rgba(2,6,23,0.65)] transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          <linearGradient id={`pineL-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22C55E" />
            <stop offset="55%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
        </defs>
        {/* Curved vine stem */}
        <path
          d="M8 42C6 25 11 12 24 8C35 5 46 6 56 8"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Layered pine & holly leaves */}
        <path
          d="M15 17C19 9 28 6 36 8C30 13 24 16 15 17Z"
          fill={`url(#pineL-${uid})`}
          stroke="#86EFAC"
          strokeWidth="0.65"
        />
        <path
          d="M10 28C6 21 8 13 14 10C15 16 14 22 10 28Z"
          fill="#16A34A"
          stroke="#86EFAC"
          strokeWidth="0.65"
        />
        <path
          d="M28 10C34 4 43 4 49 7C43 10.5 36 11.5 28 10Z"
          fill="#15803D"
          stroke="#4ADE80"
          strokeWidth="0.55"
        />
        {/* Glossy red holly berries */}
        <circle cx="15.5" cy="13.5" r="2.7" fill="#EF4444" />
        <circle cx="19.2" cy="15.2" r="2.2" fill="#DC2626" />
        <circle cx="13.8" cy="17.2" r="2.1" fill="#B91C1C" />
        <circle cx="14.9" cy="12.7" r="0.75" fill="#FECACA" />
        {/* Tiny hanging snowflake */}
        <line x1="9" y1="28" x2="9" y2="35" stroke="#BAE6FD" strokeWidth="0.9" strokeOpacity="0.8" />
        <g stroke="#E0F2FE" strokeWidth="1" strokeLinecap="round" className="animate-twinkle">
          <line x1="9" y1="35" x2="9" y2="43" />
          <line x1="5.5" y1="37" x2="12.5" y2="41" />
          <line x1="12.5" y1="37" x2="5.5" y2="41" />
        </g>
        {/* Warm gold fairy dot */}
        <circle cx="38" cy="8.5" r="1.8" fill="#FEF08A" className="animate-twinkle" />
      </svg>

      {/* Overhanging Top-Right Pine Garland + Swaying Golden Christmas Bells & Crimson Bow */}
      <svg
        viewBox="0 0 74 66"
        fill="none"
        className={`absolute -right-2 -top-2 z-20 drop-shadow-[0_4px_10px_rgba(2,6,23,0.72)] transition-transform duration-300 group-hover:scale-105 ${
          showTwinBells ? "h-14 w-16" : "h-12 w-13 opacity-90"
        }`}
      >
        <defs>
          <linearGradient id={`bellGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="40%" stopColor="#FBBF24" />
            <stop offset="85%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={`bowRed-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="50%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
        </defs>

        {/* Draped pine & holly garland framing top-right corner */}
        <path
          d="M12 10C26 6 44 7 56 16C64 22 67 34 65 48"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22 11C29 4 39 3 47 8C40 11.5 31 12.5 22 11Z"
          fill="#15803D"
          stroke="#86EFAC"
          strokeWidth="0.65"
        />
        <path
          d="M52 15C60 15 67 21 68 29C62 27 56 22 52 15Z"
          fill="#16A34A"
          stroke="#86EFAC"
          strokeWidth="0.65"
        />
        <path
          d="M58 28C66 32 69 40 66 48C61 42 58 36 58 28Z"
          fill="#15803D"
          stroke="#4ADE80"
          strokeWidth="0.55"
        />

        {/* Swaying Golden Jingle Bells */}
        <g className={showTwinBells ? "animate-bell-swing" : ""}>
          {/* Primary Golden Bell (angled left) */}
          <g transform="rotate(14 48 18)">
            <path
              d="M44 19C40 20 38 25 37 31L34 35C34 36.2 35 37 36.5 37H52.5C54 37 55 36.2 55 35L52 31C51 25 49 20 44 19Z"
              fill={`url(#bellGold-${uid})`}
              stroke="#FEF08A"
              strokeWidth="0.8"
            />
            <ellipse cx="44.5" cy="36.2" rx="7.5" ry="1.8" fill="#B45309" />
            <circle cx="44.5" cy="38.2" r="2.3" fill="#FDE047" stroke="#B45309" strokeWidth="0.7" />
            {/* Specular gloss */}
            <path
              d="M41.5 23C40.5 26 40 29 39.5 32"
              stroke="#FEF9C3"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
          </g>

          {/* Secondary Golden Bell (angled right, shown on selected cards & main panels) */}
          {showTwinBells && (
            <g transform="rotate(-18 53 20)">
              <path
                d="M53 20C49.5 21 47.5 25.5 46.5 30.5L44 34C44 35 44.8 35.8 46.2 35.8H59.8C61.2 35.8 62 35 62 34L59.5 30.5C58.5 25.5 56.5 21 53 20Z"
                fill={`url(#bellGold-${uid})`}
                stroke="#FEF08A"
                strokeWidth="0.75"
              />
              <ellipse cx="53" cy="35" rx="6.5" ry="1.5" fill="#B45309" />
              <circle cx="53" cy="36.8" r="2" fill="#FDE047" stroke="#B45309" strokeWidth="0.65" />
            </g>
          )}
        </g>

        {/* Crimson Velvet Ribbon Bow tying the bells */}
        <path
          d="M49 16C43 11 36 12 37 17C38 20.5 44 20 49 17.5Z"
          fill={`url(#bowRed-${uid})`}
          stroke="#FCA5A5"
          strokeWidth="0.6"
        />
        <path
          d="M50 16C56 11 63 12 62 17C61 20.5 55 20 50 17.5Z"
          fill={`url(#bowRed-${uid})`}
          stroke="#FCA5A5"
          strokeWidth="0.6"
        />
        <circle cx="49.5" cy="16.8" r="2.7" fill="#EF4444" stroke="#FECACA" strokeWidth="0.6" />

        {/* Glossy red berries & golden starlight */}
        <circle cx="34" cy="11.5" r="2.2" fill="#EF4444" />
        <circle cx="31.5" cy="13.5" r="1.8" fill="#DC2626" />
        <path
          d="M20 14L21 16.5L23.5 17.5L21 18.5L20 21L19 18.5L16.5 17.5L19 16.5L20 14Z"
          fill="#FEF08A"
          className="animate-twinkle"
        />
      </svg>
    </div>
  );
}

/** Delicate golden inner frame, miniature holly & jingle bell ornaments for festive CTA buttons */
export function FestiveButtonOrnaments() {
  const uid = useId().replace(/:/g, "");

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Animated gold & ice running rim */}
      <span className="festive-running-rim opacity-85" />
      {/* Inner gilded double-rim */}
      <span className="absolute inset-[3px] rounded-[13px] border border-amber-200/40" />
      {/* Top snow-gloss sheen */}
      <span className="absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-100/85 to-transparent" />

      {/* Left miniature holly sprig + golden jingle bell */}
      <svg
        viewBox="0 0 36 32"
        fill="none"
        className="absolute left-2 top-1/2 h-7 w-8 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <linearGradient id={`btnBell-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {/* Holly leaves */}
        <path
          d="M13 13C8 9 4 11 4 15C8 16 11 16 13 13Z"
          fill="#15803D"
          stroke="#86EFAC"
          strokeWidth="0.6"
        />
        <path
          d="M14 17C9 19 6 23 9 26C12 24 14 21 14 17Z"
          fill="#16A34A"
          stroke="#86EFAC"
          strokeWidth="0.6"
        />
        {/* Golden jingle bell */}
        <path
          d="M19 10C16 11 15 15 14 19L12.5 22C12.5 22.8 13.2 23.4 14.3 23.4H23.7C24.8 23.4 25.5 22.8 25.5 22L24 19C23 15 22 11 19 10Z"
          fill={`url(#btnBell-${uid})`}
          stroke="#FEF08A"
          strokeWidth="0.7"
        />
        <circle cx="19" cy="24.6" r="1.6" fill="#FDE047" />
        {/* Red berries */}
        <circle cx="14.5" cy="14" r="1.9" fill="#FCA5A5" />
        <circle cx="14.5" cy="14" r="1.3" fill="#EF4444" />
        <circle cx="16.2" cy="11.8" r="1.3" fill="#FDE047" />
      </svg>

      {/* Right miniature pine sprig + twinkling twin golden stars */}
      <svg
        viewBox="0 0 36 32"
        fill="none"
        className="absolute right-2 top-1/2 h-7 w-8 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      >
        <path
          d="M23 13C28 9 32 11 32 15C28 16 25 16 23 13Z"
          fill="#15803D"
          stroke="#86EFAC"
          strokeWidth="0.6"
        />
        <path
          d="M22 17C27 19 30 23 27 26C24 24 22 21 22 17Z"
          fill="#16A34A"
          stroke="#86EFAC"
          strokeWidth="0.6"
        />
        <circle cx="22.5" cy="15" r="1.6" fill="#FDE047" />
        {/* Twinkling star */}
        <path
          d="M15 9L16.3 13.7L21 15L16.3 16.3L15 21L13.7 16.3L9 15L13.7 13.7L15 9Z"
          fill="#FEF08A"
          className="animate-twinkle"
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
  accentColor,
}: {
  subtle?: boolean;
  accentColor?: string;
}) {
  const [fxEnabled] = useChristmasFx();
  const primaryTint = accentColor || "#38BDF8";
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

      {/* 0b. Full Sweeping Multi-Layer Milky Way Galaxy Arch spanning the winter night sky */}
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        className="animate-milky-way pointer-events-none absolute -left-[8%] -top-[6%] h-[74vh] min-h-[460px] w-[116vw] mix-blend-screen"
      >
        <defs>
          <linearGradient id="mwOuterNebula" x1="0%" y1="80%" x2="100%" y2="15%">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity="0" />
            <stop offset="14%" stopColor="#7C3AED" stopOpacity="0.45" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.52" />
            <stop offset="56%" stopColor="#A855F7" stopOpacity="0.55" />
            <stop offset="76%" stopColor="#EC4899" stopOpacity="0.34" />
            <stop offset="92%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mwMidBand" x1="0%" y1="75%" x2="100%" y2="18%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0" />
            <stop offset="18%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="46%" stopColor="#DDD6FE" stopOpacity="0.65" />
            <stop offset="70%" stopColor="#F0ABFC" stopOpacity="0.52" />
            <stop offset="88%" stopColor="#7DD3FC" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mwCoreGlow" x1="0%" y1="70%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0" />
            <stop offset="20%" stopColor="#E0F2FE" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#FEF9C3" stopOpacity="0.72" />
            <stop offset="75%" stopColor="#DDD6FE" stopOpacity="0.62" />
            <stop offset="92%" stopColor="#BAE6FD" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0" />
          </linearGradient>
          <filter id="mwHeavyBlur" x="-15%" y="-25%" width="130%" height="150%">
            <feGaussianBlur stdDeviation="44" />
          </filter>
          <filter id="mwMedBlur" x="-12%" y="-20%" width="124%" height="140%">
            <feGaussianBlur stdDeviation="20" />
          </filter>
          <filter id="mwSoftBlur" x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Layer 1: Wide cosmic cloud arch (bottom-left to top-right) */}
        <path
          d="M -100 580 C 180 390, 420 510, 730 310 C 1020 120, 1240 260, 1540 85"
          fill="none"
          stroke="url(#mwOuterNebula)"
          strokeWidth="290"
          strokeLinecap="round"
          filter="url(#mwHeavyBlur)"
        />

        {/* Layer 2: Upper nebula cloud drift */}
        <path
          d="M -80 490 C 210 310, 480 430, 760 240 C 1040 60, 1260 190, 1520 40"
          fill="none"
          stroke="url(#mwMidBand)"
          strokeWidth="155"
          strokeLinecap="round"
          opacity="0.78"
          filter="url(#mwMedBlur)"
        />

        {/* Layer 3: Lower complementary stardust veil */}
        <path
          d="M -60 645 C 220 475, 450 570, 760 385 C 1060 205, 1270 330, 1540 165"
          fill="none"
          stroke="url(#mwMidBand)"
          strokeWidth="125"
          strokeLinecap="round"
          opacity="0.58"
          filter="url(#mwMedBlur)"
        />

        {/* Layer 4: Luminous galactic core river */}
        <path
          d="M -80 565 C 190 385, 435 495, 735 305 C 1025 120, 1245 250, 1530 90"
          fill="none"
          stroke="url(#mwCoreGlow)"
          strokeWidth="54"
          strokeLinecap="round"
          opacity="0.82"
          filter="url(#mwSoftBlur)"
        />
      </svg>

      {/* Layer 5: Counter-drifting dense Milky Way star cluster & cosmic sparkles */}
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        className="animate-milky-way-counter pointer-events-none absolute -left-[4%] -top-[4%] h-[72vh] min-h-[450px] w-[108vw] mix-blend-screen"
      >
        <g fill="#FFFFFF">
          {/* Broad river of 55+ multi-scale stars along the sweeping diagonal galaxy band */}
          <circle cx="65" cy="520" r="1.5" opacity="0.75" />
          <circle cx="115" cy="485" r="2.1" opacity="0.9" fill="#FEF08A" />
          <circle cx="148" cy="540" r="1.3" opacity="0.65" />
          <circle cx="190" cy="455" r="1.8" opacity="0.85" fill="#E0F2FE" />
          <circle cx="230" cy="495" r="2.3" opacity="0.92" fill="#DDD6FE" />
          <circle cx="268" cy="432" r="1.4" opacity="0.7" />
          <circle cx="310" cy="472" r="2.0" opacity="0.88" />
          <circle cx="342" cy="525" r="1.5" opacity="0.72" fill="#BAE6FD" />
          <circle cx="385" cy="445" r="2.5" opacity="0.95" fill="#FEF08A" />
          <circle cx="422" cy="488" r="1.6" opacity="0.8" />
          <circle cx="465" cy="422" r="1.9" opacity="0.85" fill="#F0ABFC" />
          <circle cx="505" cy="462" r="2.2" opacity="0.92" />
          <circle cx="545" cy="402" r="1.5" opacity="0.78" fill="#E0F2FE" />
          <circle cx="585" cy="435" r="2.6" opacity="0.98" fill="#FEF9C3" />
          <circle cx="622" cy="368" r="1.7" opacity="0.82" />
          <circle cx="665" cy="395" r="2.1" opacity="0.9" fill="#DDD6FE" />
          <circle cx="702" cy="322" r="2.7" opacity="1" fill="#FEF08A" />
          <circle cx="745" cy="352" r="1.6" opacity="0.82" />
          <circle cx="785" cy="285" r="2.3" opacity="0.92" fill="#BAE6FD" />
          <circle cx="822" cy="318" r="1.5" opacity="0.75" />
          <circle cx="865" cy="245" r="2.6" opacity="0.96" fill="#FEF08A" />
          <circle cx="905" cy="278" r="1.8" opacity="0.85" fill="#F0ABFC" />
          <circle cx="945" cy="215" r="2.2" opacity="0.9" />
          <circle cx="988" cy="252" r="1.4" opacity="0.74" fill="#E0F2FE" />
          <circle cx="1028" cy="196" r="2.5" opacity="0.95" fill="#FEF9C3" />
          <circle cx="1068" cy="232" r="1.7" opacity="0.82" />
          <circle cx="1112" cy="182" r="2.1" opacity="0.9" fill="#DDD6FE" />
          <circle cx="1152" cy="218" r="1.6" opacity="0.8" />
          <circle cx="1195" cy="168" r="2.4" opacity="0.94" fill="#FEF08A" />
          <circle cx="1238" cy="198" r="1.5" opacity="0.75" fill="#BAE6FD" />
          <circle cx="1282" cy="142" r="2.0" opacity="0.88" />
          <circle cx="1325" cy="168" r="1.8" opacity="0.84" fill="#E0F2FE" />
          <circle cx="1372" cy="118" r="2.2" opacity="0.9" fill="#FEF08A" />
          <circle cx="1410" cy="145" r="1.4" opacity="0.7" />
          {/* Outer nebula dust micro-stars */}
          <circle cx="172" cy="395" r="1.1" opacity="0.55" />
          <circle cx="292" cy="382" r="1.2" opacity="0.6" />
          <circle cx="445" cy="368" r="1.3" opacity="0.65" fill="#BAE6FD" />
          <circle cx="565" cy="335" r="1.2" opacity="0.62" />
          <circle cx="645" cy="445" r="1.3" opacity="0.65" fill="#DDD6FE" />
          <circle cx="765" cy="235" r="1.4" opacity="0.7" fill="#FEF08A" />
          <circle cx="885" cy="342" r="1.2" opacity="0.6" />
          <circle cx="1005" cy="148" r="1.3" opacity="0.68" fill="#BAE6FD" />
          <circle cx="1135" cy="272" r="1.2" opacity="0.62" />
          <circle cx="1255" cy="108" r="1.3" opacity="0.65" fill="#F0ABFC" />
          <circle cx="1355" cy="215" r="1.1" opacity="0.58" />
          {/* 6 Sparkling 4-Point Hero Stars across the full Milky Way */}
          <path d="M230 485 L232 493 L240 495 L232 497 L230 505 L228 497 L220 495 L228 493 Z" fill="#E0F2FE" opacity="0.92" />
          <path d="M385 434 L387.5 442.5 L396 445 L387.5 447.5 L385 456 L382.5 447.5 L374 445 L382.5 442.5 Z" fill="#FEF08A" opacity="0.95" />
          <path d="M585 424 L587.5 432.5 L596 435 L587.5 437.5 L585 446 L582.5 437.5 L574 435 L582.5 432.5 Z" fill="#FFFFFF" opacity="0.95" />
          <path d="M702 309 L705 319 L715 322 L705 325 L702 335 L699 325 L689 322 L699 319 Z" fill="#FEF08A" opacity="0.98" />
          <path d="M865 234 L867.5 242.5 L876 245 L867.5 247.5 L865 256 L862.5 247.5 L854 245 L862.5 242.5 Z" fill="#FFFFFF" opacity="0.95" />
          <path d="M1028 185 L1030.5 193.5 L1039 196 L1030.5 198.5 L1028 207 L1025.5 198.5 L1017 196 L1025.5 193.5 Z" fill="#FEF08A" opacity="0.95" />
          <path d="M1195 157 L1197.5 165.5 L1206 168 L1197.5 170.5 L1195 179 L1192.5 170.5 L1184 168 L1192.5 165.5 Z" fill="#E0F2FE" opacity="0.92" />
        </g>
      </svg>

      {/* 1. Flowing Multi-Layer Aurora Borealis Ribbons (dynamically tinted by selected major) */}
      <div
        className="animate-aurora-ribbon absolute -left-[12%] -top-16 h-[290px] w-[124vw] blur-[42px] mix-blend-screen transition-all duration-700 ease-out"
        style={{
          background: `linear-gradient(108deg, transparent 6%, ${primaryTint}6e 26%, rgba(45,212,191,0.42) 48%, ${primaryTint}58 68%, rgba(168,85,247,0.26) 82%, transparent 94%)`,
        }}
      />
      <div
        className="animate-aurora-ribbon absolute -left-[8%] top-4 h-[210px] w-[116vw] blur-[36px] mix-blend-screen transition-all duration-700 ease-out"
        style={{
          animationDelay: "-5s",
          animationDuration: "18s",
          background: `linear-gradient(96deg, transparent 12%, rgba(52,211,153,0.3) 28%, rgba(253,224,71,0.22) 48%, ${primaryTint}66 70%, rgba(192,132,252,0.24) 86%, transparent 96%)`,
        }}
      />
      <div
        className="animate-aurora absolute -left-20 -top-24 h-[380px] w-[60vw] rounded-full blur-[95px] transition-all duration-700 ease-out"
        style={{
          background: `radial-gradient(ellipse at center, ${primaryTint}48, rgba(16,185,129,0.16) 50%, transparent 72%)`,
        }}
      />
      <div
        className="animate-aurora absolute -right-16 top-6 h-[340px] w-[50vw] rounded-full blur-[100px] transition-all duration-700 ease-out"
        style={{
          animationDelay: "-5.5s",
          background: `radial-gradient(ellipse at center, ${primaryTint}38, rgba(251,191,36,0.14) 48%, transparent 72%)`,
        }}
      />

      {/* 1b. Shooting Stars streaking softly across the Christmas night sky */}
      {fxEnabled && !subtle && (
        <>
          <span
            className="shooting-star"
            style={{ top: "8%", left: "12%", animationDelay: "1.5s", animationDuration: "9.5s" }}
          />
          <span
            className="shooting-star"
            style={{ top: "14%", left: "54%", animationDelay: "5.8s", animationDuration: "11.5s" }}
          />
          <span
            className="shooting-star"
            style={{ top: "6%", left: "34%", animationDelay: "9.2s", animationDuration: "13.5s" }}
          />
        </>
      )}

      {/* 1c. Dreamy Winter Bokeh Fireflies drifting in deep background */}
      {fxEnabled && (
        <>
          <span
            className="animate-bokeh absolute left-[14%] top-[36%] h-14 w-14 rounded-full bg-amber-300/20 blur-xl"
            style={{ animationDelay: "0s" }}
          />
          <span
            className="animate-bokeh absolute right-[16%] top-[28%] h-16 w-16 rounded-full bg-emerald-300/20 blur-xl"
            style={{ animationDelay: "-2.8s", animationDuration: "11s" }}
          />
          <span
            className="animate-bokeh absolute left-[28%] bottom-[26%] h-12 w-12 rounded-full bg-sky-300/20 blur-xl"
            style={{ animationDelay: "-4.5s", animationDuration: "10s" }}
          />
          <span
            className="animate-bokeh absolute right-[24%] bottom-[32%] h-14 w-14 rounded-full bg-amber-200/18 blur-xl"
            style={{ animationDelay: "-6.2s", animationDuration: "12s" }}
          />
        </>
      )}

      {/* 1d. Swaying Glossy Christmas Baubles hanging along wide desktop edges */}
      {!subtle && (
        <>
          {/* Left edge baubles */}
          <div className="pointer-events-none absolute left-3 top-14 hidden xl:flex items-start gap-3 opacity-80">
            <svg viewBox="0 0 36 120" className="animate-gentle-sway h-28 w-9 drop-shadow-[0_6px_12px_rgba(220,38,38,0.4)]">
              <line x1="18" y1="0" x2="18" y2="74" stroke="#FDE047" strokeWidth="1.2" strokeOpacity="0.7" />
              <rect x="13" y="72" width="10" height="6" rx="2" fill="#FBBF24" />
              <circle cx="18" cy="95" r="16" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1" />
              <ellipse cx="13" cy="89" rx="4.5" ry="6.5" transform="rotate(-22 13 89)" fill="#FFFFFF" opacity="0.35" />
              <path d="M8 96 Q18 103 28 96" fill="none" stroke="#FDE047" strokeWidth="1.6" strokeDasharray="3 2" />
            </svg>
            <svg
              viewBox="0 0 32 90"
              className="animate-gentle-sway h-20 w-7 drop-shadow-[0_6px_12px_rgba(251,191,36,0.4)]"
              style={{ animationDelay: "-1.6s" }}
            >
              <line x1="16" y1="0" x2="16" y2="52" stroke="#FDE047" strokeWidth="1.1" strokeOpacity="0.65" />
              <rect x="12" y="50" width="8" height="5" rx="1.5" fill="#FDE047" />
              <circle cx="16" cy="68" r="12" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
              <ellipse cx="12.5" cy="63.5" rx="3.2" ry="4.8" transform="rotate(-20 12.5 63.5)" fill="#FFFFFF" opacity="0.45" />
            </svg>
          </div>

          {/* Right edge baubles */}
          <div className="pointer-events-none absolute right-3 top-14 hidden xl:flex items-start gap-3 opacity-80">
            <svg
              viewBox="0 0 32 92"
              className="animate-gentle-sway h-20 w-7 drop-shadow-[0_6px_12px_rgba(16,185,129,0.4)]"
              style={{ animationDelay: "-0.9s" }}
            >
              <line x1="16" y1="0" x2="16" y2="54" stroke="#FDE047" strokeWidth="1.1" strokeOpacity="0.65" />
              <rect x="12" y="52" width="8" height="5" rx="1.5" fill="#FDE047" />
              <circle cx="16" cy="70" r="12" fill="#10B981" stroke="#A7F3D0" strokeWidth="1" />
              <ellipse cx="12.5" cy="65.5" rx="3.2" ry="4.8" transform="rotate(-20 12.5 65.5)" fill="#FFFFFF" opacity="0.4" />
            </svg>
            <svg
              viewBox="0 0 36 122"
              className="animate-gentle-sway h-28 w-9 drop-shadow-[0_6px_12px_rgba(220,38,38,0.4)]"
              style={{ animationDelay: "-2.3s" }}
            >
              <line x1="18" y1="0" x2="18" y2="76" stroke="#FDE047" strokeWidth="1.2" strokeOpacity="0.7" />
              <rect x="13" y="74" width="10" height="6" rx="2" fill="#FBBF24" />
              <circle cx="18" cy="97" r="16" fill="#B91C1C" stroke="#FCA5A5" strokeWidth="1" />
              <ellipse cx="13" cy="91" rx="4.5" ry="6.5" transform="rotate(-22 13 91)" fill="#FFFFFF" opacity="0.35" />
              <path d="M18 88 L19.8 94.2 L26 96 L19.8 97.8 L18 104 L16.2 97.8 L10 96 L16.2 94.2 Z" fill="#FEF08A" opacity="0.85" />
            </svg>
          </div>
        </>
      )}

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
            {/* Luminous golden comet-stardust wake trailing behind Santa's sleigh */}
            <div
              className="pointer-events-none absolute -left-28 bottom-8 h-10 w-44 rounded-full blur-md"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(253,224,71,0.22) 45%, rgba(254,249,195,0.52) 100%)",
              }}
            />
            {/* Sparkling golden starlight & gift dust trailing behind sleigh */}
            <span
              className="animate-gift-drop absolute -left-8 bottom-8 text-xs text-amber-200 drop-shadow-[0_0_8px_#FDE047]"
              style={{ animationDelay: "0.2s" }}
            >
              ✦
            </span>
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
            <span
              className="animate-gift-drop absolute -left-14 bottom-10 text-[10px] text-sky-200 drop-shadow-[0_0_8px_#38BDF8]"
              style={{ animationDelay: "1.05s" }}
            >
              ✧
            </span>
            <span
              className="animate-gift-drop absolute -left-2 bottom-12 text-xs text-yellow-200 drop-shadow-[0_0_8px_#FDE047]"
              style={{ animationDelay: "1.8s" }}
            >
              ✦
            </span>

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
