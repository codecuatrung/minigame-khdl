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
