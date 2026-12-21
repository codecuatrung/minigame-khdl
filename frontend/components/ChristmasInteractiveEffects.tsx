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

      {/* Animated Frosted-Windowpane & Golden Christmas Viewport Frame (strictly clipped inside border, zero overflow) */}
      {fxEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-1 sm:inset-1.5 z-[25] overflow-hidden rounded-xl sm:rounded-2xl border border-amber-200/35"
          style={{
            boxShadow:
              "inset 0 0 28px rgba(186, 230, 253, 0.12), inset 0 0 2px rgba(254, 243, 199, 0.35)",
          }}
        >
          {/* Cozy frosted winter windowpane vignette strictly inside the frame */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 0% 0%, rgba(186, 230, 253, 0.14), transparent 24%), " +
                "radial-gradient(circle at 100% 0%, rgba(251, 191, 36, 0.13), transparent 24%), " +
                "radial-gradient(circle at 0% 100%, rgba(251, 191, 36, 0.11), transparent 24%), " +
                "radial-gradient(circle at 100% 100%, rgba(186, 230, 253, 0.14), transparent 24%)",
            }}
          />

          {/* Inner delicate icy hairline border (desktop) */}
          <div className="hidden sm:block absolute inset-1.5 rounded-xl border border-sky-200/15" />

          {/* Shimmering gold & ice accent lines flush along all 4 inner edges */}
          <div
            className="absolute inset-x-10 sm:inset-x-20 top-0 h-[1.5px] opacity-80"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(254, 240, 138, 0.8), rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.8), transparent)",
            }}
          />
          <div
            className="absolute inset-x-10 sm:inset-x-20 bottom-0 h-[1.5px] opacity-75"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.8), rgba(186, 230, 253, 0.7), transparent)",
            }}
          />
          <div
            className="absolute inset-y-12 sm:inset-y-20 left-0 w-[1.5px] opacity-65"
            style={{
              background:
                "linear-gradient(180deg, transparent, rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.75), rgba(186, 230, 253, 0.7), transparent)",
            }}
          />
          <div
            className="absolute inset-y-12 sm:inset-y-20 right-0 w-[1.5px] opacity-65"
            style={{
              background:
                "linear-gradient(180deg, transparent, rgba(254, 240, 138, 0.75), rgba(186, 230, 253, 0.7), rgba(254, 240, 138, 0.75), transparent)",
            }}
          />

          {/* Twinkling micro fairy-light bulbs tucked cleanly inside left & right borders */}
          {[
            { top: "20%", color: "#FDE047", glow: "rgba(253,224,71,0.7)", delay: "0s" },
            { top: "36%", color: "#F87171", glow: "rgba(248,113,113,0.7)", delay: "0.6s" },
            { top: "52%", color: "#7DD3FC", glow: "rgba(125,211,252,0.7)", delay: "1.2s" },
            { top: "68%", color: "#34D399", glow: "rgba(52,211,153,0.7)", delay: "1.8s" },
            { top: "84%", color: "#FDE047", glow: "rgba(253,224,71,0.7)", delay: "2.4s" },
          ].map((bulb, i) => (
            <React.Fragment key={i}>
              <span
                className="animate-twinkle absolute left-1 sm:left-1.5 h-1.5 w-1.5 rounded-full"
                style={{
                  top: bulb.top,
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 5px 1px ${bulb.glow}`,
                  animationDelay: bulb.delay,
                }}
              />
              <span
                className="animate-twinkle absolute right-1 sm:right-1.5 h-1.5 w-1.5 rounded-full"
                style={{
                  top: bulb.top,
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 5px 1px ${bulb.glow}`,
                  animationDelay: `${(i * 0.6 + 0.3).toFixed(1)}s`,
                }}
              />
            </React.Fragment>
          ))}

          {/* Sparse, gentle continuous ambient Christmas icon drift (clipped strictly inside border) */}
          {[
            { left: "8%", emoji: "🎁", size: 14, dur: "16s", delay: "-2s", drift: "18px" },
            { left: "22%", emoji: "⭐", size: 12, dur: "14s", delay: "-9s", drift: "-14px" },
            { left: "38%", emoji: "🔔", size: 13, dur: "18s", delay: "-5s", drift: "16px" },
            { left: "54%", emoji: "✨", size: 13, dur: "15s", delay: "-11s", drift: "-14px" },
            { left: "70%", emoji: "🎄", size: 14, dur: "19s", delay: "-3s", drift: "16px" },
            { left: "84%", emoji: "🎀", size: 13, dur: "17s", delay: "-13s", drift: "-18px" },
          ].map((item, idx) => (
            <span
              key={idx}
              className="animate-ambient-festive-fall absolute top-0 select-none drop-shadow-[0_2px_4px_rgba(2,6,23,0.4)]"
              style={
                {
                  left: item.left,
                  fontSize: `${item.size}px`,
                  animationDelay: item.delay,
                  "--dur": item.dur,
                  "--drift": item.drift,
                  "--max-op": "0.34",
                } as React.CSSProperties
              }
            >
              {item.emoji}
            </span>
          ))}

          {/* 4 compact Christmas pine, holly, berry, snowflake & golden filigree corner ornaments tucked cleanly inside corners */}
          {(
            [
              { cls: "left-0 top-0 rotate-0", delay: "0s" },
              { cls: "right-0 top-0 rotate-90", delay: "0.7s" },
              { cls: "right-0 bottom-0 rotate-180", delay: "1.4s" },
              { cls: "left-0 bottom-0 -rotate-90", delay: "2.1s" },
            ] as const
          ).map((corner, idx) => (
            <svg
              key={idx}
              viewBox="0 0 76 76"
              fill="none"
              className={`absolute h-9 w-9 sm:h-14 sm:w-14 ${corner.cls}`}
            >
              {/* Double golden & frost corner brackets */}
              <path
                d="M4 50V15C4 8.9 8.9 4 15 4H50"
                stroke="#FDE68A"
                strokeOpacity="0.8"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M9.5 36V16C9.5 12.4 12.4 9.5 16 9.5H36"
                stroke="#BAE6FD"
                strokeOpacity="0.6"
                strokeWidth="1"
                strokeLinecap="round"
              />

              {/* Layered pine needles behind holly */}
              <path
                d="M12 12L26 7M12 12L23 14M12 12L7 26M12 12L14 23"
                stroke="#34D399"
                strokeOpacity="0.55"
                strokeWidth="1.1"
                strokeLinecap="round"
              />

              {/* Festive emerald holly leaves */}
              <path
                d="M15 15C18 8 27 7 32 11C27 15 20 17 15 15Z"
                fill="#10B981"
                fillOpacity="0.85"
                stroke="#065F46"
                strokeWidth="0.7"
              />
              <path
                d="M15 15C8 18 7 27 11 32C15 27 17 20 15 15Z"
                fill="#059669"
                fillOpacity="0.85"
                stroke="#064E3B"
                strokeWidth="0.7"
              />

              {/* Glossy crimson holly berries */}
              <circle cx="14.5" cy="14.5" r="2.7" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.6" />
              <circle cx="19" cy="16.2" r="2" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.5" />
              <circle cx="16.2" cy="19" r="2" fill="#F87171" stroke="#7F1D1D" strokeWidth="0.5" />
              <circle cx="13.8" cy="13.8" r="0.8" fill="#FECACA" />

              {/* Frosted snowflake crystal */}
              <g stroke="#E0F2FE" strokeOpacity="0.82" strokeWidth="0.95" strokeLinecap="round">
                <line x1="26" y1="21.5" x2="26" y2="30.5" />
                <line x1="21.5" y1="26" x2="30.5" y2="26" />
                <line x1="22.8" y1="22.8" x2="29.2" y2="29.2" />
                <line x1="29.2" y1="22.8" x2="22.8" y2="29.2" />
              </g>

              {/* Twinkling golden holiday star */}
              <path
                d="M42 10L43.3 13.2L46.5 14.5L43.3 15.8L42 19L40.7 15.8L37.5 14.5L40.7 13.2L42 10Z"
                fill="#FEF08A"
                className="animate-twinkle"
                style={{ animationDelay: corner.delay }}
              />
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
