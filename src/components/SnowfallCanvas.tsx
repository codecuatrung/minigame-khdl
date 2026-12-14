"use client";

import { useEffect, useRef } from "react";

interface SnowfallCanvasProps {
  mode?: "cyber" | "classic" | "gold";
  density?: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  opacity: number;
  char?: "0" | "1";
  isBinary: boolean;
}

export default function SnowfallCanvas({
  mode = "cyber",
  density = 65,
}: SnowfallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const particles: Particle[] = Array.from({ length: density }, (_, i) => {
      const isBinary = mode === "cyber" && i % 3 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.6 + 1.2,
        speedY: Math.random() * 1.1 + 0.45,
        speedX: (Math.random() - 0.5) * 0.5,
        opacity: Math.random() * 0.55 + 0.25,
        char: Math.random() > 0.5 ? "1" : "0",
        isBinary,
      };
    });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(p.y * 0.01) * 0.25;

        if (p.y > height + 12) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x > width + 12) p.x = -10;
        if (p.x < -12) p.x = width + 10;

        if (p.isBinary && mode === "cyber") {
          ctx.font = `600 ${Math.round(p.r * 4.2)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = `rgba(56, 189, 248, ${p.opacity * 0.85})`;
          ctx.fillText(p.char || "0", p.x, p.y);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          if (mode === "gold") {
            ctx.fillStyle = `rgba(251, 191, 36, ${p.opacity})`;
          } else if (mode === "cyber") {
            ctx.fillStyle = `rgba(224, 242, 254, ${p.opacity * 0.85})`;
          } else {
            ctx.fillStyle = `rgba(248, 250, 252, ${p.opacity * 0.8})`;
          }
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [mode, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
