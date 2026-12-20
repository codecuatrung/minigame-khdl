"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Gift,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import SnowfallCanvas from "@frontend/components/SnowfallCanvas";
import ChristmasAiChat from "@frontend/components/ChristmasAiChat";
import { HuphChristmasLogo } from "@frontend/components/HuphChristmasLogo";
import {
  ChristmasBackgroundScene,
  ChristmasFairyLights,
  ChristmasFxToggle,
  FestiveButtonOrnaments,
  FestiveCardTrim,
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

type FlavorKey = "mix" | "green" | "red";

interface CookieProduct {
  id: string;
  badge: string;
  name: string;
  englishName: string;
  price: string;
  unit: string;
  image: string;
  accentColor: string;
  summary: string;
  flavors: Record<
    FlavorKey,
    { label: string; dotColor: string; note: string }
  >;
}

const COOKIE_PRODUCTS: CookieProduct[] = [
  {
    id: "crinkle",
    badge: "BEST-SELLER NOEL",
    name: "Bánh Quy Nứt Tuyết",
    englishName: "Christmas Crinkle Cookies",
    price: "20.000đ",
    unit: "/ túi",
    image: "/images/bakery-crinkle-duo.webp",
    accentColor: "#10B981",
    summary:
      "Vỏ ngoài nứt vân phủ lớp đường bột trắng mịn như tuyết rơi, bên trong mềm ẩm đậm vị tan ngay trong miệng.",
    flavors: {
      mix: {
        label: "Mix 2 vị Xanh & Đỏ",
        dotColor: "#FBBF24",
        note: "Trọn bộ sắc màu Giáng sinh: vừa có vị Matcha thanh mát vừa có Red Velvet ngọt dịu!",
      },
      green: {
        label: "Vị Xanh Matcha",
        dotColor: "#22C55E",
        note: "Thơm dịu mùi trà xanh Matcha Nhật Bản, ít ngọt, ăn cực cuốn không bị ngấy.",
      },
      red: {
        label: "Vị Đỏ Red Velvet",
        dotColor: "#EF4444",
        note: "Sắc đỏ nhung Noel nổi bật, thơm nhẹ vị cacao & vani, lên ảnh cực xinh.",
      },
    },
  },
  {
    id: "chocochip",
    badge: "MỀM TAN CHẢY",
    name: "Cookie Chocochip Mềm",
    englishName: "Soft Chocochip Cookies",
    price: "20.000đ",
    unit: "/ túi",
    image: "/images/bakery-chocochip-duo.webp",
    accentColor: "#F43F5E",
    summary:
      "Cốt bánh dày mềm thơm lừng mùi bơ nướng, phủ đầy hạt socola chip giòn nhẹ — ăn trời lạnh siêu dính!",
    flavors: {
      mix: {
        label: "Mix 2 vị Xanh & Đỏ",
        dotColor: "#FBBF24",
        note: "Hai sắc xanh – đỏ chuẩn Giáng sinh, ngập tràn socola chip đen & trắng hấp dẫn.",
      },
      green: {
        label: "Vị Xanh Matcha",
        dotColor: "#22C55E",
        note: "Matcha thơm lừng kết hợp socola chip đắng nhẹ, cân vị hoàn hảo cho tín đồ trà xanh.",
      },
      red: {
        label: "Vị Đỏ Red Velvet",
        dotColor: "#EF4444",
        note: "Cốt bánh Red Velvet mềm mịn kết hợp socola đen & socola trắng béo ngậy.",
      },
    },
  },
];

const BOOTH_COMBOS = [
  {
    id: "duo-cookie",
    tag: "TIẾT KIỆM 5K",
    title: "Combo Song Sắc Xanh – Đỏ",
    items: "1 túi Crinkle Tuyết + 1 túi Cookie Chocochip (tự chọn vị Xanh / Đỏ / Mix)",
    price: "35.000đ",
    perk: "Tặng ngay lượt chơi Minigame săn quà Mốc 3 Limit!",
    accent: "#FBBF24",
  },
  {
    id: "warm-winter",
    tag: "ẤM TAY MÙA ĐÔNG",
    title: "Combo Bánh Noel & Nước Nóng",
    items: "1 túi Bánh Noel (Crinkle hoặc Chocochip) + 1 ly Cacao nóng Marshmallow",
    price: "30.000đ",
    perk: "Vừa ấm tay vừa vào chơi 10 câu hỏi rinh quà xinh!",
    accent: "#38BDF8",
  },
];

export default function BoothStoreView() {
  const [selectedFlavor, setSelectedFlavor] = useState<Record<string, FlavorKey>>({
    crinkle: "mix",
    chocochip: "mix",
  });

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060D1C]">
      <ChristmasViewportFrame />
      <ChristmasCursorSparkle />
      <ChristmasClickSnowburst />
      <ChristmasBackgroundScene />
      <SnowfallCanvas mode="cyber" density={65} />

      {/* Top Navigation */}
      <header className="relative z-20 border-b border-slate-800/80 bg-slate-950/65 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <HuphChristmasLogo className="h-10 w-10 sm:h-11 sm:w-11 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-400">
                Trường ĐH Y tế Công cộng (HUPH)
              </p>
              <div className="flex items-center gap-1.5">
                <p className="font-serif truncate text-sm sm:text-base font-bold text-white">
                  Gian Hàng Bánh Noel 2026
                </p>
                <PythonSantaMascot className="h-6 w-6 shrink-0" />
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/"
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-amber-200 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
              <span>Chơi Minigame</span>
            </Link>
            <ChristmasBellButton />
            <ChristmasMusicBoxToggle />
            <ChristmasFxToggle />
          </nav>
        </div>
      </header>

      <ChristmasFairyLights />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-6 sm:pt-8">
        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.2)]">
            <Store className="h-3.5 w-3.5 text-amber-300" />
            Tiệm Bánh Handmade Noel • HUPH Winter Quest 2026
          </span>

          <h1 className="font-serif mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white drop-shadow-[0_4px_20px_rgba(251,191,36,0.22)]">
            Ghé Quầy Mua Bánh Xinh{" "}
            <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent">
              – Chơi Game Rinh Quà Đỉnh!
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
            Hai dòng bánh cookie Giáng sinh siêu cuốn với{" "}
            <strong className="text-emerald-300">2 sắc vị Xanh Matcha</strong> &amp;{" "}
            <strong className="text-rose-300">Đỏ Red Velvet</strong>. Mua bánh tại gian hàng
            để nhận ngay lượt chơi Minigame 6 ngành &amp; săn{" "}
            <strong className="text-amber-300">3 mốc quà bí mật</strong>!
          </p>
        </motion.section>

        {/* 2 Signature Cookie Cards */}
        <section className="mt-9 grid gap-6 md:grid-cols-2">
          {COOKIE_PRODUCTS.map((item, idx) => {
            const activeFlavorKey = selectedFlavor[item.id] ?? "mix";
            const activeFlavor = item.flavors[activeFlavorKey];

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                className="festive-major-card glass-card group relative flex flex-col justify-between rounded-3xl border-2 p-5 sm:p-6"
                style={{
                  borderColor: `${item.accentColor}66`,
                  boxShadow: `0 16px 40px rgba(2, 6, 23, 0.55), 0 0 28px ${item.accentColor}22`,
                }}
              >
                <FestiveCardTrim active accentColor={item.accentColor} />

                <div className="relative z-10">
                  {/* Studio Bakery Photo */}
                  <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-lg">
                    <img
                      src={item.image}
                      alt={`${item.name} — 2 vị Xanh Matcha & Đỏ Red Velvet`}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="eager"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-slate-950/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200 backdrop-blur-md">
                      <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                      {item.badge}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-white drop-shadow">
                          {item.name}
                        </h2>
                        <p className="text-xs font-semibold text-sky-200/90">
                          {item.englishName}
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-300/60 bg-slate-950/85 px-3 py-1.5 text-right backdrop-blur-md">
                        <p className="font-mono text-base sm:text-lg font-black text-amber-300 leading-none">
                          {item.price}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-300 mt-0.5">
                          {item.unit}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="mt-4 text-sm leading-relaxed text-slate-200">
                    {item.summary}
                  </p>

                  {/* Interactive 2-Flavor Selector (Xanh Matcha / Đỏ Red Velvet / Mix) */}
                  <div className="mt-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Chọn xem 2 sắc vị Giáng sinh:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(["green", "red", "mix"] as FlavorKey[]).map((key) => {
                        const f = item.flavors[key];
                        const isPicked = activeFlavorKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={(e) => {
                              setSelectedFlavor((prev) => ({
                                ...prev,
                                [item.id]: key,
                              }));
                              triggerSnowburstFromEvent(e);
                              playClickSparkle(true);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                              isPicked
                                ? "border-amber-300/80 bg-slate-800 text-white shadow-[0_0_14px_rgba(251,191,36,0.28)]"
                                : "border-slate-700 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: f.dotColor }}
                            />
                            {f.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 rounded-xl border border-slate-700/70 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-200 leading-relaxed">
                      ✨ {activeFlavor.note}
                    </div>
                  </div>
                </div>

                {/* Perk footer */}
                <div className="relative z-10 mt-4 flex items-center justify-between border-t border-slate-700/60 pt-3.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                    <Gift className="h-4 w-4 text-amber-400" />
                    Mua tại quầy tặng 1 lượt chơi Minigame
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-400/35">
                    Có sẵn 2 vị
                  </span>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* Combo Deals Section */}
        <section className="glass-card relative mt-8 rounded-3xl p-5 sm:p-7">
          <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
          <div className="relative z-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-400" />
                <h2 className="font-serif text-lg sm:text-xl font-bold text-white">
                  Combo Giáng Sinh Siêu Hời Tại Gian Hàng
                </h2>
              </div>
              <span className="text-xs text-slate-300">
                Mua trực tiếp tại gian hàng HUPH • Thanh toán tiền mặt / QR
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {BOOTH_COMBOS.map((combo) => (
                <div
                  key={combo.id}
                  className="rounded-2xl border border-slate-700/80 bg-slate-900/75 p-4 sm:p-5 transition hover:border-amber-400/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                        style={{
                          backgroundColor: `${combo.accent}22`,
                          color: combo.accent,
                          border: `1px solid ${combo.accent}55`,
                        }}
                      >
                        <Sparkles className="h-3 w-3" />
                        {combo.tag}
                      </span>
                      <h3 className="font-serif mt-2 text-base sm:text-lg font-bold text-white">
                        {combo.title}
                      </h3>
                    </div>
                    <span className="font-mono text-lg sm:text-xl font-black text-amber-300 shrink-0">
                      {combo.price}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {combo.items}
                  </p>
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {combo.perk}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA to jump straight into Minigame */}
        <section className="mt-9 text-center">
          <div className="mx-auto max-w-2xl rounded-3xl border border-amber-400/40 bg-gradient-to-r from-red-950/60 via-slate-900/85 to-emerald-950/60 p-6 sm:p-7 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
              🎁 3 Mốc Quà Bí Mật: 60 Mốc 1 · 30 Mốc 2 · Chỉ 10 Suất Mốc 3 Limit
            </p>
            <h2 className="font-serif mt-2 text-xl sm:text-2xl font-bold text-white">
              Đã cầm bánh thơm trên tay? Vào chơi Minigame rinh quà ngay!
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
              Trả lời 10 câu hỏi vui theo ngành học HUPH, mở hộp quà bí mật và tải Thiệp Giáng Sinh khoe Story.
            </p>
            <div className="mt-5 flex justify-center">
              <Link
                href="/"
                onClick={(e) => {
                  triggerSnowburstFromEvent(e);
                  playBellChime(true);
                }}
                className="cta-shimmer festive-cta group relative inline-flex items-center justify-center gap-2.5 rounded-2xl px-11 py-4 text-sm sm:text-base font-extrabold text-white transition hover:brightness-110 active:scale-[0.99]"
              >
                <FestiveButtonOrnaments />
                <Gift className="relative z-10 h-5 w-5 text-amber-200" />
                <span className="relative z-10">Vào Chơi Minigame Ngay</span>
                <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <ChristmasSnowdriftFooter />
      <ChristmasAiChat />
    </div>
  );
}
