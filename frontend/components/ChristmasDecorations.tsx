"use client";

import React from "react";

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

/** Warm animated Christmas fireplace sticker (Bếp lửa Giáng sinh) */
export function CozyFireplaceSticker({
  className = "h-16 w-16",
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
      aria-label="Lò sưởi Giáng sinh ấm áp"
    >
      {/* Mantel & chimney */}
      <rect x="10" y="18" width="60" height="7" rx="3" fill="#92400E" />
      <rect x="14" y="25" width="52" height="44" rx="4" fill="#991B1B" />
      {/* Brick accents */}
      <rect x="17" y="29" width="12" height="4" rx="1" fill="#B91C1C" />
      <rect x="51" y="29" width="12" height="4" rx="1" fill="#B91C1C" />
      <rect x="17" y="40" width="9" height="4" rx="1" fill="#B91C1C" />
      <rect x="54" y="40" width="9" height="4" rx="1" fill="#B91C1C" />
      {/* Hearth opening */}
      <path
        d="M26 69V46C26 38.268 32.268 32 40 32C47.732 32 54 38.268 54 46V69H26Z"
        fill="#1E1B18"
      />
      {/* Warm inner fire glow */}
      <ellipse cx="40" cy="57" rx="13" ry="11" fill="#F97316" fillOpacity="0.22" />
      {/* Animated flames */}
      <g className="animate-flame">
        <path
          d="M40 39C40 39 48 47 47 55C46.4 60 43.2 63 40 63C36.8 63 33.6 60 33 55C32 47 40 39 40 39Z"
          fill="#F97316"
        />
        <path
          d="M40 45C40 45 45 50.5 44.3 56C43.9 59.3 42 61.5 40 61.5C38 61.5 36.1 59.3 35.7 56C35 50.5 40 45 40 45Z"
          fill="#FBBF24"
        />
        <path
          d="M40 52C40 52 42.5 55.2 42 58.2C41.8 59.8 40.9 60.8 40 60.8C39.1 60.8 38.2 59.8 38 58.2C37.5 55.2 40 52 40 52Z"
          fill="#FEF3C7"
        />
      </g>
      {/* Firewood logs */}
      <rect
        x="30"
        y="61"
        width="20"
        height="4.5"
        rx="2"
        transform="rotate(-8 30 61)"
        fill="#78350F"
      />
      <rect
        x="31"
        y="60"
        width="20"
        height="4.5"
        rx="2"
        transform="rotate(9 31 60)"
        fill="#451A03"
      />
      {/* Base */}
      <rect x="8" y="67" width="64" height="5" rx="2.5" fill="#78350F" />
      {/* Hanging stockings on mantel */}
      <g className="animate-gentle-sway">
        <path d="M20 25H26V32C26 34 24 36 21 36C19 36 18 34.5 18 33C18 31.5 19.5 31 20 30.5V25Z" fill="#10B981" />
        <rect x="19" y="24" width="8" height="2.5" rx="1" fill="#F8FAFC" />
      </g>
      <g className="animate-gentle-sway" style={{ animationDelay: "0.7s" }}>
        <path d="M54 25H60V32C60 34 58 36 55 36C53 36 52 34.5 52 33C52 31.5 53.5 31 54 30.5V25Z" fill="#EF4444" />
        <rect x="53" y="24" width="8" height="2.5" rx="1" fill="#F8FAFC" />
      </g>
      {/* Holly garland & star on mantel */}
      <circle cx="40" cy="14" r="3.5" fill="#FBBF24" />
      <circle cx="34" cy="16" r="2" fill="#10B981" />
      <circle cx="46" cy="16" r="2" fill="#10B981" />
    </svg>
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

      {/* 6. Cozy Background Fireplace with 3 Hanging Stockings (Bottom-Left) */}
      <div className="absolute bottom-0 left-2 sm:left-6 opacity-55 sm:opacity-75">
        <svg
          viewBox="0 0 220 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-36 w-44 sm:h-52 sm:w-64"
        >
          {/* Chimney body */}
          <rect x="52" y="0" width="116" height="44" fill="#7F1D1D" fillOpacity="0.7" />
          {/* Wooden Mantel Shelf */}
          <rect x="18" y="40" width="184" height="14" rx="5" fill="#78350F" />
          <rect x="22" y="42" width="176" height="4" rx="2" fill="#B45309" fillOpacity="0.6" />

          {/* Pine garland on mantel */}
          <path
            d="M28 40C52 34 78 44 110 38C142 32 168 44 192 38"
            stroke="#10B981"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="52" cy="38" r="3" fill="#EF4444" />
          <circle cx="110" cy="38" r="3.5" fill="#FBBF24" />
          <circle cx="168" cy="38" r="3" fill="#EF4444" />

          {/* Brick Fireplace Frame */}
          <rect x="28" y="54" width="164" height="122" rx="4" fill="#991B1B" />
          {/* Brick pattern */}
          <rect x="34" y="64" width="24" height="8" rx="1.5" fill="#B91C1C" />
          <rect x="162" y="64" width="24" height="8" rx="1.5" fill="#B91C1C" />
          <rect x="34" y="92" width="20" height="8" rx="1.5" fill="#B91C1C" />
          <rect x="166" y="92" width="20" height="8" rx="1.5" fill="#B91C1C" />
          <rect x="34" y="124" width="22" height="8" rx="1.5" fill="#B91C1C" />
          <rect x="164" y="124" width="22" height="8" rx="1.5" fill="#B91C1C" />

          {/* Hearth Arch */}
          <path
            d="M64 176V116C64 90.5949 84.5949 70 110 70C135.405 70 156 90.5949 156 116V176H64Z"
            fill="#141210"
          />
          {/* Inner warm glow */}
          <ellipse cx="110" cy="144" rx="38" ry="28" fill="#F97316" fillOpacity="0.32" />

          {/* Flickering Multi-layer Fire */}
          <g className="animate-flame">
            <path
              d="M110 92C110 92 132 114 130 136C128.5 151 120 158 110 158C100 158 91.5 151 90 136C88 114 110 92 110 92Z"
              fill="#EA580C"
            />
            <path
              d="M110 108C110 108 124 124 122 140C121 150 116 155 110 155C104 155 99 150 98 140C96 124 110 108 110 108Z"
              fill="#FBBF24"
            />
            <path
              d="M110 124C110 124 117 134 116 144C115.5 150 113 153 110 153C107 153 104.5 150 104 144C103 134 110 124 110 124Z"
              fill="#FEF3C7"
            />
          </g>

          {/* Rising Golden Embers */}
          <circle cx="98" cy="128" r="2.2" fill="#FDE047" className="animate-ember" />
          <circle
            cx="118"
            cy="124"
            r="1.8"
            fill="#FDBA74"
            className="animate-ember"
            style={{ animationDelay: "1.1s" }}
          />
          <circle
            cx="108"
            cy="118"
            r="2"
            fill="#FEF08A"
            className="animate-ember"
            style={{ animationDelay: "2.1s" }}
          />

          {/* Firewood Logs */}
          <rect
            x="80"
            y="156"
            width="58"
            height="10"
            rx="4"
            transform="rotate(-7 80 156)"
            fill="#78350F"
          />
          <rect
            x="84"
            y="153"
            width="58"
            height="10"
            rx="4"
            transform="rotate(8 84 153)"
            fill="#451A03"
          />

          {/* Hearth Floor Base */}
          <rect x="12" y="172" width="196" height="8" rx="4" fill="#78350F" />

          {/* 3 Hanging Christmas Stockings swaying gently from the mantel */}
          <g className="animate-gentle-sway" style={{ transformOrigin: "52px 54px" }}>
            <path
              d="M44 54H60V74C60 80 54 84 46 84C40 84 37 80 37 76C37 72 41 70 44 69V54Z"
              fill="#10B981"
            />
            <rect x="42" y="52" width="20" height="6" rx="2.5" fill="#F8FAFC" />
          </g>
          <g
            className="animate-gentle-sway"
            style={{ transformOrigin: "110px 54px", animationDelay: "0.8s" }}
          >
            <path
              d="M102 54H118V74C118 80 112 84 104 84C98 84 95 80 95 76C95 72 99 70 102 69V54Z"
              fill="#EF4444"
            />
            <rect x="100" y="52" width="20" height="6" rx="2.5" fill="#F8FAFC" />
          </g>
          <g
            className="animate-gentle-sway"
            style={{ transformOrigin: "168px 54px", animationDelay: "1.5s" }}
          >
            <path
              d="M160 54H176V74C176 80 170 84 162 84C156 84 153 80 153 76C153 72 157 70 160 69V54Z"
              fill="#F59E0B"
            />
            <rect x="158" y="52" width="20" height="6" rx="2.5" fill="#F8FAFC" />
          </g>
        </svg>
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

      {/* Dedicated foreground-ambient flying Santa Sleigh layer (always visibly soaring across screen, never blocks clicks) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[15] overflow-hidden select-none ${
          subtle ? "opacity-45" : "opacity-90"
        }`}
      >
        <div className="animate-sleigh absolute left-0 top-0">
          <div className="relative flex items-center">
            {/* Sparkling gift particles trailing behind sleigh */}
            <span
              className="animate-gift-drop absolute left-8 top-12 h-3 w-3 rounded-sm bg-amber-300 shadow-[0_0_12px_#FBBF24]"
              style={{ animationDelay: "0s" }}
            />
            <span
              className="animate-gift-drop absolute left-16 top-10 h-2.5 w-2.5 rounded-sm bg-rose-400 shadow-[0_0_12px_#FB7185]"
              style={{ animationDelay: "0.7s" }}
            />
            <span
              className="animate-gift-drop absolute left-3 top-13 h-2.5 w-2.5 rounded-sm bg-emerald-300 shadow-[0_0_12px_#34D399]"
              style={{ animationDelay: "1.4s" }}
            />

            <svg
              viewBox="0 0 260 76"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-52 sm:h-20 sm:w-68 drop-shadow-[0_0_20px_rgba(251,191,36,0.55)]"
            >
              {/* Golden stardust swoosh behind sleigh */}
              <path
                d="M4 50C26 52 44 46 66 44"
                stroke="url(#sleighTrailFg)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="4 4"
              />
              <defs>
                <linearGradient id="sleighTrailFg" x1="4" y1="50" x2="66" y2="44" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FBBF24" stopOpacity="0" />
                  <stop offset="1" stopColor="#FDE68A" stopOpacity="0.95" />
                </linearGradient>
              </defs>

              {/* Gift sack & colorful presents inside sleigh */}
              <rect x="64" y="26" width="11" height="11" rx="2" fill="#10B981" />
              <rect x="68.5" y="26" width="2" height="11" fill="#FDE047" />
              <rect x="73" y="22" width="12" height="14" rx="2" fill="#38BDF8" />
              <rect x="78" y="22" width="2" height="14" fill="#F8FAFC" />
              <circle cx="82" cy="34" r="9" fill="#B45309" />

              {/* Santa Claus */}
              <circle cx="96" cy="24" r="6" fill="#FDE68A" />
              <path d="M92 26C93 32 100 32 101 26H92Z" fill="#F8FAFC" />
              <path d="M90 21C92 14 100 13 103 19L90 21Z" fill="#DC2626" />
              <rect x="89" y="19.5" width="14" height="3" rx="1.5" fill="#F8FAFC" />
              <circle cx="90" cy="15" r="2.2" fill="#F8FAFC" />
              <path d="M88 30H104V43H88V30Z" fill="#DC2626" />
              <path d="M101 32L110 24" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
              <circle cx="111" cy="23" r="2.3" fill="#F8FAFC" />

              {/* Ornate Red & Gold Sleigh */}
              <path
                d="M58 34C61 44 68 50 82 50H108C115 50 120 45 122 39H106C103 42 98 43 92 43H74C68 43 63 39 61 34H58Z"
                fill="#DC2626"
              />
              <path
                d="M57 55H118C124 55 128 50 127 45"
                stroke="#FBBF24"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path d="M72 50V55M104 50V55" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />

              {/* Harness reins connecting sleigh to reindeer */}
              <path
                d="M114 38C134 39 156 36 184 34L226 30"
                stroke="#FDE68A"
                strokeWidth="1.5"
                strokeOpacity="0.9"
              />

              {/* Reindeer 1 (back) */}
              <g transform="translate(158, 22)">
                <ellipse cx="18" cy="18" rx="11" ry="6" fill="#92400E" />
                <path d="M25 14L31 6L35 9L29 18Z" fill="#92400E" />
                <circle cx="34" cy="7" r="3.5" fill="#B45309" />
                <path d="M32 4L30 0M32 2L35 0" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M11 22L5 31M16 23L14 32M22 23L27 31M26 21L33 27" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* Reindeer 2 (Rudolph lead with glowing red nose!) */}
              <g transform="translate(206, 16)">
                <ellipse cx="18" cy="18" rx="11.5" ry="6.2" fill="#B45309" />
                <path d="M25 14L32 6L36 9L29 18Z" fill="#B45309" />
                <circle cx="35" cy="7" r="3.8" fill="#D97706" />
                <circle cx="39.5" cy="7.5" r="2.5" fill="#EF4444" />
                <circle cx="39.5" cy="7.5" r="5.5" fill="#EF4444" fillOpacity="0.4" />
                <path d="M33 4L31 -1M33 2L37 -1" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M11 22L4 31M16 23L14 32M22 23L28 31M26 21L34 26" stroke="#92400E" strokeWidth="2.3" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
