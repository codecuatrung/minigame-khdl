"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Music2, VolumeX } from "lucide-react";
import { useChristmasFx } from "@frontend/components/ChristmasDecorations";
import {
  isChristmasMusicBoxPlaying,
  playBellChime,
  startChristmasMusicBox,
  stopChristmasMusicBox,
} from "@frontend/lib/sound";

const SNOWBURST_EVENT = "huph-snowburst";

/** Dispatch a lightweight snowburst sparkle at screen coordinates (x, y) */
export function triggerSnowburst(x: number, y: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SNOWBURST_EVENT, { detail: { x, y } }));
}

/** Dispatch snowburst from a React mouse click event */
export function triggerSnowburstFromEvent(e: React.MouseEvent<HTMLElement>) {
  if (e.clientX === 0 && e.clientY === 0) {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerSnowburst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  } else {
    triggerSnowburst(e.clientX, e.clientY);
  }
}

/**
 * 1) Candy-Cane Scroll Progress Bar at very top of viewport
 * 2) Frosted Winter Crystal Window Frame around viewport edges (desktop)
 */
export function ChristmasViewportFrame() {
  const [fxEnabled] = useChristmasFx();
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max <= 0) {
        setScrollPct(0);
      } else {
        setScrollPct(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      {/* Top Candy-Cane Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3.5px] bg-slate-950/60"
      >
        <div
          className="candy-cane-bar relative h-full transition-[width] duration-150 ease-out"
          style={{ width: `${Math.max(scrollPct, 2)}%` }}
        >
          {scrollPct > 1 && (
            <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 text-[10px] leading-none text-amber-200 drop-shadow-[0_0_6px_rgba(253,224,71,0.95)]">
              ✦
            </span>
          )}
        </div>
      </div>

      {/* Animated Frosted-Windowpane & Golden Christmas Viewport Frame (mobile & desktop, pointer-events-none) */}
      {fxEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[25] overflow-hidden"
        >
          {/* Cozy frosted winter windowpane vignette around all 4 corners */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 0% 0%, rgba(186, 230, 253, 0.16), transparent 28%), " +
                "radial-gradient(circle at 100% 0%, rgba(251, 191, 36, 0.15), transparent 28%), " +
                "radial-gradient(circle at 0% 100%, rgba(251, 191, 36, 0.13), transparent 28%), " +
                "radial-gradient(circle at 100% 100%, rgba(186, 230, 253, 0.16), transparent 28%)",
            }}
          />

          {/* Outer luminous gold-frost crystal border */}
          <div
            className="absolute inset-1 sm:inset-1.5 rounded-xl sm:rounded-2xl border border-amber-200/35"
            style={{
              boxShadow:
                "inset 0 0 34px rgba(186, 230, 253, 0.12), inset 0 0 3px rgba(254, 243, 199, 0.35), 0 0 18px rgba(251, 191, 36, 0.12)",
            }}
          />

          {/* Inner delicate icy filigree border (desktop) */}
          <div className="hidden sm:block absolute inset-3 rounded-xl border border-sky-200/18" />

          {/* Shimmering gold & ice accent lines along all 4 edges */}
          <div
            className="absolute inset-x-12 sm:inset-x-24 top-1 sm:top-1.5 h-[1.5px] opacity-80"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(254, 240, 138, 0.8), rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.8), transparent)",
            }}
          />
          <div
            className="absolute inset-x-12 sm:inset-x-24 bottom-1 sm:bottom-1.5 h-[1.5px] opacity-75"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.8), rgba(186, 230, 253, 0.7), transparent)",
            }}
          />
          <div
            className="absolute inset-y-16 sm:inset-y-24 left-1 sm:left-1.5 w-[1.5px] opacity-65"
            style={{
              background:
                "linear-gradient(180deg, transparent, rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.75), rgba(186, 230, 253, 0.7), transparent)",
            }}
          />
          <div
            className="absolute inset-y-16 sm:inset-y-24 right-1 sm:right-1.5 w-[1.5px] opacity-65"
            style={{
              background:
                "linear-gradient(180deg, transparent, rgba(254, 240, 138, 0.75), rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.75), transparent)",
            }}
          />

          {/* Twinkling micro fairy-light bulbs pinned along left & right frame borders */}
          {[
            { top: "18%", color: "#FDE047", glow: "rgba(253,224,71,0.85)", delay: "0s" },
            { top: "34%", color: "#F87171", glow: "rgba(248,113,113,0.85)", delay: "0.6s" },
            { top: "50%", color: "#7DD3FC", glow: "rgba(125,211,252,0.85)", delay: "1.2s" },
            { top: "66%", color: "#34D399", glow: "rgba(52,211,153,0.85)", delay: "1.8s" },
            { top: "82%", color: "#FDE047", glow: "rgba(253,224,71,0.85)", delay: "2.4s" },
          ].map((bulb, i) => (
            <React.Fragment key={i}>
              <span
                className="animate-twinkle absolute left-[2.5px] sm:left-[4px] h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full"
                style={{
                  top: bulb.top,
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 8px 2px ${bulb.glow}`,
                  animationDelay: bulb.delay,
                }}
              />
              <span
                className="animate-twinkle absolute right-[2.5px] sm:right-[4px] h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full"
                style={{
                  top: bulb.top,
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 8px 2px ${bulb.glow}`,
                  animationDelay: `${(i * 0.6 + 0.3).toFixed(1)}s`,
                }}
              />
            </React.Fragment>
          ))}

          {/* Delicate swaying mini red & gold ornaments tucked at top-left & top-right corners (desktop) */}
          <svg
            viewBox="0 0 28 52"
            fill="none"
            className="animate-sway hidden sm:block absolute left-4 top-5 h-12 w-7 origin-top opacity-85 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]"
          >
            <line x1="14" y1="0" x2="14" y2="24" stroke="#FDE68A" strokeWidth="1.2" strokeOpacity="0.8" />
            <rect x="11" y="22" width="6" height="4" rx="1" fill="#FBBF24" />
            <circle cx="14" cy="36" r="10" fill="#DC2626" stroke="#FDE68A" strokeWidth="1.2" />
            <path d="M5 35 Q14 40 23 35" stroke="#FEF08A" strokeWidth="1.2" fill="none" opacity="0.8" />
            <circle cx="10.5" cy="32" r="2.2" fill="#FECACA" opacity="0.55" />
          </svg>
          <svg
            viewBox="0 0 28 52"
            fill="none"
            className="animate-sway hidden sm:block absolute right-4 top-5 h-12 w-7 origin-top opacity-85 drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]"
            style={{ animationDelay: "1.1s" }}
          >
            <line x1="14" y1="0" x2="14" y2="24" stroke="#FDE68A" strokeWidth="1.2" strokeOpacity="0.8" />
            <rect x="11" y="22" width="6" height="4" rx="1" fill="#FBBF24" />
            <circle cx="14" cy="36" r="10" fill="#F59E0B" stroke="#FEF9C3" strokeWidth="1.2" />
            <path d="M14 29 L15.5 34 L20.5 35.5 L15.5 37 L14 42 L12.5 37 L7.5 35.5 L12.5 34 Z" fill="#FEF9C3" opacity="0.85" />
          </svg>

          {/* Sparse, gentle continuous ambient Christmas icon drift (lightweight pure CSS, behind UI) */}
          {[
            { left: "6%", emoji: "🎁", size: 15, dur: "16s", delay: "-2s", drift: "26px" },
            { left: "19%", emoji: "⭐", size: 13, dur: "14s", delay: "-9s", drift: "-20px" },
            { left: "34%", emoji: "🔔", size: 14, dur: "18s", delay: "-5s", drift: "22px" },
            { left: "52%", emoji: "✨", size: 14, dur: "15s", delay: "-11s", drift: "-18px" },
            { left: "69%", emoji: "🎄", size: 15, dur: "19s", delay: "-3s", drift: "24px" },
            { left: "83%", emoji: "🎀", size: 14, dur: "17s", delay: "-13s", drift: "-26px" },
            { left: "93%", emoji: "⭐", size: 13, dur: "15s", delay: "-7s", drift: "-16px" },
          ].map((item, idx) => (
            <span
              key={idx}
              className="animate-ambient-festive-fall absolute top-0 select-none drop-shadow-[0_2px_6px_rgba(2,6,23,0.45)]"
              style={
                {
                  left: item.left,
                  fontSize: `${item.size}px`,
                  animationDelay: item.delay,
                  "--dur": item.dur,
                  "--drift": item.drift,
                  "--max-op": "0.38",
                } as React.CSSProperties
              }
            >
              {item.emoji}
            </span>
          ))}

          {/* 4 rich Christmas pine, holly, berry, snowflake & golden filigree corner ornaments */}
          {(
            [
              { cls: "left-1 top-1 sm:left-1.5 sm:top-1.5 rotate-0", delay: "0s" },
              { cls: "right-1 top-1 sm:right-1.5 sm:top-1.5 rotate-90", delay: "0.7s" },
              { cls: "right-1 bottom-1 sm:right-1.5 sm:bottom-1.5 rotate-180", delay: "1.4s" },
              { cls: "left-1 bottom-1 sm:left-1.5 sm:bottom-1.5 -rotate-90", delay: "2.1s" },
            ] as const
          ).map((corner, idx) => (
            <svg
              key={idx}
              viewBox="0 0 76 76"
              fill="none"
              className={`absolute h-12 w-12 sm:h-20 sm:w-20 drop-shadow-[0_0_10px_rgba(251,191,36,0.38)] ${corner.cls}`}
            >
              {/* Double golden & frost corner brackets */}
              <path
                d="M3 52V15C3 8.4 8.4 3 15 3H52"
                stroke="#FDE68A"
                strokeOpacity="0.82"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M9 38V16C9 12 12 9 16 9H38"
                stroke="#BAE6FD"
                strokeOpacity="0.65"
                strokeWidth="1.1"
                strokeLinecap="round"
              />

              {/* Layered pine needles behind holly */}
              <path
                d="M12 12L28 6M12 12L24 14M12 12L6 28M12 12L14 24"
                stroke="#34D399"
                strokeOpacity="0.55"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Festive emerald holly leaves */}
              <path
                d="M16 16C19 8 28 7 34 11C28 16 21 18 16 16Z"
                fill="#10B981"
                fillOpacity="0.85"
                stroke="#065F46"
                strokeWidth="0.7"
              />
              <path
                d="M16 16C8 19 7 28 11 34C16 28 18 21 16 16Z"
                fill="#059669"
                fillOpacity="0.85"
                stroke="#064E3B"
                strokeWidth="0.7"
              />

              {/* Glossy crimson holly berries */}
              <circle cx="15" cy="15" r="2.9" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.65" />
              <circle cx="20" cy="16.8" r="2.2" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.55" />
              <circle cx="16.8" cy="20" r="2.2" fill="#F87171" stroke="#7F1D1D" strokeWidth="0.55" />
              <circle cx="14.2" cy="14.2" r="0.85" fill="#FECACA" />

              {/* Frosted snowflake crystal */}
              <g stroke="#E0F2FE" strokeOpacity="0.85" strokeWidth="1" strokeLinecap="round">
                <line x1="27" y1="22" x2="27" y2="32" />
                <line x1="22" y1="27" x2="32" y2="27" />
                <line x1="23.5" y1="23.5" x2="30.5" y2="30.5" />
                <line x1="30.5" y1="23.5" x2="23.5" y2="30.5" />
              </g>

              {/* Twinkling golden holiday star */}
              <path
                d="M44 10L45.4 13.4L48.8 14.8L45.4 16.2L44 19.6L42.6 16.2L39.2 14.8L42.6 13.4L44 10Z"
                fill="#FEF08A"
                className="animate-twinkle"
                style={{ animationDelay: corner.delay }}
              />
              <circle cx="14.8" cy="44" r="1.6" fill="#7DD3FC" className="animate-twinkle" style={{ animationDelay: corner.delay }} />
            </svg>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * Lightweight Magic Frost & Gold Cursor Trail on desktop (canvas-based, zero React re-renders)
 */
export function ChristmasCursorSparkle() {
  const [fxEnabled] = useChristmasFx();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!fxEnabled) return;
    if (typeof window === "undefined") return;
    // Only enable on devices with a fine pointer (mouse/trackpad)
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize, { passive: true });

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
      color: string;
      rot: number;
      vrot: number;
    }

    interface Ripple {
      x: number;
      y: number;
      radius: number;
      alpha: number;
    }

    const sparks: Spark[] = [];
    const ripples: Ripple[] = [];
    const palette = ["#FEF08A", "#BAE6FD", "#FFFFFF", "#38BDF8", "#FDE047"];
    let lastSpawn = 0;
    let pointerX = -999;
    let pointerY = -999;

    const onMove = (e: MouseEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      const now = performance.now();
      if (now - lastSpawn < 28) return;
      lastSpawn = now;
      if (sparks.length > 52) sparks.shift();
      sparks.push({
        x: e.clientX + (Math.random() - 0.5) * 8,
        y: e.clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.85,
        vy: 0.4 + Math.random() * 0.9,
        size: 1.7 + Math.random() * 2.2,
        alpha: 0.9,
        color: palette[Math.floor(Math.random() * palette.length)],
        rot: (Math.random() - 0.5) * 0.6,
        vrot: (Math.random() - 0.5) * 0.06,
      });
    };

    const onMouseDown = (e: MouseEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY, radius: 5, alpha: 0.85 });
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * (1.4 + Math.random() * 1.1),
          vy: Math.sin(angle) * (1.4 + Math.random() * 1.1),
          size: 2.3,
          alpha: 0.95,
          color: i % 2 === 0 ? "#FEF08A" : "#7DD3FC",
          rot: 0,
          vrot: 0.08,
        });
      }
    };

    const onLeave = () => {
      pointerX = -999;
      pointerY = -999;
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    document.addEventListener("mouseleave", onLeave, { passive: true });

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft warm gold/ice holiday halo around cursor
      if (pointerX > -100 && pointerY > -100) {
        const halo = ctx.createRadialGradient(
          pointerX + 10,
          pointerY + 10,
          2,
          pointerX + 10,
          pointerY + 10,
          36
        );
        halo.addColorStop(0, "rgba(254, 240, 138, 0.22)");
        halo.addColorStop(0.5, "rgba(56, 189, 248, 0.1)");
        halo.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointerX + 10, pointerY + 10, 36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding click ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 2.2;
        rp.alpha -= 0.04;
        if (rp.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = rp.alpha;
        ctx.strokeStyle = "#FDE047";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Trailing frost & gold star sparkles
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.rot += s.vrot;
        s.alpha -= 0.026;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);

        ctx.fillStyle = s.color;
        ctx.beginPath();
        const r = s.size;
        ctx.moveTo(0, -r * 1.6);
        ctx.lineTo(r * 0.45, -r * 0.45);
        ctx.lineTo(r * 1.6, 0);
        ctx.lineTo(r * 0.45, r * 0.45);
        ctx.lineTo(0, r * 1.6);
        ctx.lineTo(-r * 0.45, r * 0.45);
        ctx.lineTo(-r * 1.6, 0);
        ctx.lineTo(-r * 0.45, -r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [fxEnabled]);

  if (!fxEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] hidden sm:block"
    />
  );
}

/**
 * Click Snowburst Overlay: spawns mini snowflake & golden star bursts on button clicks
 */
interface BurstGroup {
  id: number;
  x: number;
  y: number;
  particles: Array<{
    dx: number;
    dy: number;
    glyph: string;
    color: string;
    size: number;
  }>;
}

export function ChristmasClickSnowburst() {
  const [fxEnabled] = useChristmasFx();
  const [bursts, setBursts] = useState<BurstGroup[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    if (!fxEnabled) return;
    const onBurst = (evt: Event) => {
      const detail = (evt as CustomEvent<{ x: number; y: number }>).detail;
      if (!detail) return;
      const id = nextId.current++;
      const glyphs = ["❄", "✦", "✧", "⋆", "❄", "✦", "✧", "⋆"];
      const colors = ["#BAE6FD", "#FEF08A", "#FFFFFF", "#38BDF8", "#FDE047"];
      const particles = glyphs.map((glyph, idx) => {
        const angle = (idx / glyphs.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const dist = 26 + Math.random() * 28;
        return {
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist),
          glyph,
          color: colors[idx % colors.length],
          size: 10 + Math.floor(Math.random() * 5),
        };
      });

      setBursts((prev) => [...prev.slice(-5), { id, x: detail.x, y: detail.y, particles }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 720);
    };

    window.addEventListener(SNOWBURST_EVENT, onBurst);
    return () => window.removeEventListener(SNOWBURST_EVENT, onBurst);
  }, [fxEnabled]);

  if (!fxEnabled || bursts.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {bursts.map((b) => (
        <div key={b.id} className="fixed" style={{ left: b.x, top: b.y }}>
          {b.particles.map((p, i) => (
            <span
              key={i}
              className="snowburst-dot absolute select-none leading-none"
              style={
                {
                  color: p.color,
                  fontSize: `${p.size}px`,
                  textShadow: `0 0 8px ${p.color}`,
                  "--bx": `${p.dx}px`,
                  "--by": `${p.dy}px`,
                } as React.CSSProperties
              }
            >
              {p.glyph}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Interactive Header Golden Jingle Bell: click to ring ("keng keng") & drop a joyful mini gift/snow shower!
 */
interface ShowerItem {
  id: number;
  leftPct: number;
  driftPx: number;
  durationSec: number;
  delaySec: number;
  emoji: string;
  sizePx: number;
}

export function ChristmasBellButton() {
  const [ringing, setRinging] = useState(false);
  const [shower, setShower] = useState<ShowerItem[]>([]);
  const batchId = useRef(1);

  const handleRing = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    playBellChime(true);
    triggerSnowburstFromEvent(e);
    setRinging(false);
    requestAnimationFrame(() => setRinging(true));
    setTimeout(() => setRinging(false), 780);

    const emojis = ["❄", "🎁", "🔔", "⭐", "🎄", "✨", "❄️", "🎀"];
    const base = batchId.current++ * 100;
    const items: ShowerItem[] = Array.from({ length: 18 }, (_, i) => ({
      id: base + i,
      leftPct: 4 + Math.random() * 92,
      driftPx: Math.round((Math.random() - 0.5) * 140),
      durationSec: Number((2.6 + Math.random() * 1.6).toFixed(2)),
      delaySec: Number((Math.random() * 0.45).toFixed(2)),
      emoji: emojis[i % emojis.length],
      sizePx: 16 + Math.floor(Math.random() * 10),
    }));

    setShower((prev) => [...prev.slice(-18), ...items]);
    setTimeout(() => {
      setShower((prev) => prev.filter((item) => item.id < base || item.id >= base + 18));
    }, 4800);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={handleRing}
        title="Rung chuông Giáng sinh thả mưa quà!"
        aria-label="Rung chuông Giáng sinh thả mưa quà"
        className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:text-amber-100 cursor-pointer"
      >
        <Bell
          className={`h-3.5 w-3.5 text-amber-300 ${ringing ? "animate-bell-ring" : ""}`}
        />
        <span className="hidden xl:inline">Chuông</span>
      </button>

      {shower.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[52] overflow-hidden"
        >
          {shower.map((item) => (
            <span
              key={item.id}
              className="animate-bell-shower absolute top-0 select-none drop-shadow-[0_2px_6px_rgba(2,6,23,0.6)]"
              style={
                {
                  left: `${item.leftPct}%`,
                  fontSize: `${item.sizePx}px`,
                  animationDelay: `${item.delaySec}s`,
                  "--dur": `${item.durationSec}s`,
                  "--drift": `${item.driftPx}px`,
                } as React.CSSProperties
              }
            >
              {item.emoji}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * Gentle WebAudio Christmas Music-Box Toggle (defaults OFF, 1-tap ON/OFF)
 */
export function ChristmasMusicBoxToggle() {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(isChristmasMusicBoxPlaying());
    return () => {
      stopChristmasMusicBox();
    };
  }, []);

  const toggle = () => {
    if (playing) {
      stopChristmasMusicBox();
      setPlaying(false);
    } else {
      startChristmasMusicBox();
      setPlaying(true);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      title={playing ? "Tắt hộp nhạc Jingle Bells" : "Bật hộp nhạc Giáng sinh êm dịu"}
      className={`festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
        playing
          ? "border-emerald-400/55 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.28)]"
          : "text-slate-300 hover:text-white"
      }`}
    >
      {playing ? (
        <Music2 className="h-3.5 w-3.5 text-emerald-300 animate-pulse" />
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-slate-400" />
      )}
      <span className="hidden xl:inline">{playing ? "Nhạc: Bật" : "Nhạc"}</span>
    </button>
  );
}

/**
 * Cozy Layered Snowdrift Footer at bottom of Home page
 */
export function ChristmasSnowdriftFooter() {
  return (
    <footer className="relative z-10 mt-10 overflow-hidden pt-10">
      {/* Layered snowy hills SVG */}
      <div aria-hidden="true" className="pointer-events-none relative -mb-1 w-full">
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="h-14 w-full sm:h-20"
        >
          <path
            d="M0,78 C220,24 440,104 720,62 C1000,20 1220,94 1440,52 L1440,120 L0,120 Z"
            fill="rgba(186, 230, 253, 0.12)"
          />
          <path
            d="M0,92 C280,52 520,112 820,76 C1100,42 1280,98 1440,74 L1440,120 L0,120 Z"
            fill="rgba(224, 242, 254, 0.16)"
          />
          <path
            d="M0,106 C360,82 680,118 1060,92 C1260,78 1380,98 1440,94 L1440,120 L0,120 Z"
            fill="rgba(15, 23, 42, 0.88)"
          />
        </svg>
      </div>

      {/* Footer content band */}
      <div className="border-t border-sky-200/15 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span aria-hidden="true">🎄</span>
            <span className="font-serif font-bold text-amber-200">
              HUPH Winter Quest 2026
            </span>
            <span className="text-slate-500">•</span>
            <span>Trường ĐH Y tế Công cộng</span>
          </div>
          <p className="text-[11px] text-slate-400">
            ✨ Giáng sinh ấm áp cùng 6 ngành học HUPH • Đảo 480 câu chống trùng 🎁
          </p>
        </div>
      </div>
    </footer>
  );
}
