"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Gift,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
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
  priceNum: number;
  price: string;
  unit: string;
  image: string;
  accentColor: string;
  summary: string;
  flavors: Record<
    FlavorKey,
    { label: string; dotColor: string; note: string; image: string }
  >;
}

interface CartItem {
  key: string;
  name: string;
  variant: string;
  priceNum: number;
  qty: number;
  image?: string;
}

const CART_STORAGE_KEY = "huph_booth_cart_v1";

const COOKIE_PRODUCTS: CookieProduct[] = [
  {
    id: "crinkle",
    badge: "BEST-SELLER NOEL",
    name: "Bánh Quy Nứt Tuyết",
    englishName: "Christmas Crinkle Cookies",
    priceNum: 20000,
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
        image: "/images/bakery-crinkle-duo.webp",
      },
      green: {
        label: "Vị Xanh Matcha",
        dotColor: "#22C55E",
        note: "Thơm dịu mùi trà xanh Matcha Nhật Bản, ít ngọt, ăn cực cuốn không bị ngấy.",
        image: "/images/bakery-crinkle-green.jpg",
      },
      red: {
        label: "Vị Đỏ Red Velvet",
        dotColor: "#EF4444",
        note: "Sắc đỏ nhung Noel nổi bật, thơm nhẹ vị cacao & vani, lên ảnh cực xinh.",
        image: "/images/bakery-crinkle-red.jpg",
      },
    },
  },
  {
    id: "chocochip",
    badge: "MỀM TAN CHẢY",
    name: "Cookie Chocochip Mềm",
    englishName: "Soft Chocochip Cookies",
    priceNum: 20000,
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
        image: "/images/bakery-chocochip-duo.webp",
      },
      green: {
        label: "Vị Xanh Matcha",
        dotColor: "#22C55E",
        note: "Matcha thơm lừng kết hợp socola chip đắng nhẹ, cân vị hoàn hảo cho tín đồ trà xanh.",
        image: "/images/bakery-chocochip-green.jpg",
      },
      red: {
        label: "Vị Đỏ Red Velvet",
        dotColor: "#EF4444",
        note: "Cốt bánh Red Velvet mềm mịn kết hợp socola đen & socola trắng béo ngậy.",
        image: "/images/bakery-chocochip-red.jpg",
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
    priceNum: 35000,
    price: "35.000đ",
    perk: "Tặng ngay lượt chơi Minigame săn quà Mốc 3 Limit!",
    accent: "#FBBF24",
    image: "/images/bakery-crinkle-duo.webp",
  },
  {
    id: "warm-winter",
    tag: "ẤM TAY MÙA ĐÔNG",
    title: "Combo Bánh Noel & Nước Nóng",
    items: "1 túi Bánh Noel (Crinkle hoặc Chocochip) + 1 ly Cacao nóng Marshmallow",
    priceNum: 30000,
    price: "30.000đ",
    perk: "Vừa ấm tay vừa vào chơi 10 câu hỏi rinh quà xinh!",
    accent: "#38BDF8",
    image: "/images/bakery-chocochip-duo.webp",
  },
];

function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")}đ`;
}

interface LiveProductStock {
  id: string;
  price: number;
  stock_total: number;
  stock_remaining: number;
}

export default function BoothStoreView() {
  const [selectedFlavor, setSelectedFlavor] = useState<Record<string, FlavorKey>>({
    crinkle: "mix",
    chocochip: "mix",
  });
  const [liveStockMap, setLiveStockMap] = useState<Record<string, LiveProductStock>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSlip, setOrderSlip] = useState<{
    code: string;
    customerName: string;
    items: CartItem[];
    total: number;
    turns: number;
    note: string;
    createdAt: string;
  } | null>(null);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/booth/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.products)) {
          const map: Record<string, LiveProductStock> = {};
          for (const p of d.products) map[p.id] = p;
          setLiveStockMap(map);
        }
      })
      .catch(() => {});

    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.priceNum * item.qty, 0);

  const addToCart = (
    item: Omit<CartItem, "qty">,
    e: React.MouseEvent<HTMLElement>
  ) => {
    triggerSnowburstFromEvent(e);
    playClickSparkle(true);
    setCart((prev) => {
      const existing = prev.find((x) => x.key === item.key);
      if (existing) {
        return prev.map((x) =>
          x.key === item.key ? { ...x, qty: Math.min(20, x.qty + 1) } : x
        );
      }
      return [...prev, { ...item, qty: 1 }];
    });
    const label = `${item.name} (${item.variant})`;
    setAddedToast(`Đã thêm ${label} vào giỏ!`);
    setTimeout(() => {
      setAddedToast((prev) => (prev === `Đã thêm ${label} vào giỏ!` ? null : prev));
    }, 2200);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0)
    );
  };

  const removeItem = (key: string) => {
    setCart((prev) => prev.filter((x) => x.key !== key));
  };

  const handleCreateOrderSlip = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (cart.length === 0 || submittingOrder) return;
    setOrderError("");
    setSubmittingOrder(true);
    try {
      const res = await fetch("/api/booth/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || undefined,
          note: buyerNote.trim() || undefined,
          items: cart.map((c) => ({ productId: c.key, qty: c.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.detail || data.error || "Không thể đặt bánh lúc này.");
        return;
      }

      if (Array.isArray(data.products)) {
        const map: Record<string, LiveProductStock> = {};
        for (const p of data.products) map[p.id] = p;
        setLiveStockMap(map);
      }

      triggerSnowburstFromEvent(e);
      playBellChime(true);
      confetti({
        zIndex: 80,
        particleCount: 70,
        spread: 75,
        origin: { y: 0.65 },
        colors: ["#FDE047", "#10B981", "#EF4444", "#38BDF8"],
      });

      setOrderSlip({
        code: data.order.code,
        customerName: data.order.customer_name,
        items: cart,
        total: data.order.total_price,
        turns: data.order.total_items,
        note: data.order.note || "",
        createdAt: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setCart([]);
      setBuyerNote("");
      setCartOpen(false);
    } catch {
      setOrderError("Lỗi kết nối tới gian hàng. Bạn thử bấm lại nhé!");
    } finally {
      setSubmittingOrder(false);
    }
  };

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
              <span className="hidden sm:inline">Chơi Minigame</span>
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="festive-nav-btn relative inline-flex items-center gap-1.5 rounded-xl border-amber-400/50 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-amber-200 hover:text-white cursor-pointer"
              title="Mở giỏ hàng bánh Noel"
            >
              <ShoppingCart className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalQty > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white shadow">
                  {totalQty}
                </span>
              )}
            </button>
            <ChristmasBellButton />
            <ChristmasMusicBoxToggle />
            <ChristmasFxToggle />
          </nav>
        </div>
      </header>

      <ChristmasFairyLights />

      {/* Added to cart floating toast */}
      <AnimatePresence>
        {addedToast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full border border-emerald-400/60 bg-slate-900/95 px-4 py-2 text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur-md"
          >
            🛒 {addedToast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-6 sm:pt-8">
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
            Chọn vị bánh{" "}
            <strong className="text-emerald-300">Xanh Matcha</strong> hoặc{" "}
            <strong className="text-rose-300">Đỏ Red Velvet</strong>, thêm vào giỏ và tạo
            phiếu lấy bánh nhanh tại quầy HUPH để nhận ngay lượt chơi săn{" "}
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
                  {/* Studio Bakery Photo (dynamically switches between Matcha, Red Velvet, and Mix) */}
                  <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-lg">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeFlavor.image}
                        src={activeFlavor.image}
                        alt={`${item.name} — ${activeFlavor.label}`}
                        initial={{ opacity: 0.35, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.35 }}
                        transition={{ duration: 0.22 }}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="eager"
                      />
                    </AnimatePresence>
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

                  {/* Interactive 2-Flavor Selector */}
                  <div className="mt-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Chọn sắc vị muốn mua:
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

                {/* Add to Cart Button + Perk */}
                {(() => {
                  const prodKey = `${item.id}_${activeFlavorKey}`;
                  const liveProd = liveStockMap[prodKey];
                  const remaining = liveProd ? liveProd.stock_remaining : 30;
                  const unitPrice = liveProd ? liveProd.price : item.priceNum;
                  const soldOut = remaining <= 0;
                  return (
                    <div className="relative z-10 mt-5 space-y-2.5 border-t border-slate-700/60 pt-4">
                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={(e) =>
                          addToCart(
                            {
                              key: prodKey,
                              name: item.name,
                              variant: activeFlavor.label,
                              priceNum: unitPrice,
                              image: activeFlavor.image,
                            },
                            e
                          )
                        }
                        className="cta-shimmer festive-cta relative inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-sm font-extrabold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                      >
                        <FestiveButtonOrnaments />
                        <Plus className="relative z-10 h-4 w-4 text-amber-200" />
                        <span className="relative z-10">
                          {soldOut
                            ? `Tạm hết (${activeFlavor.label})`
                            : `Thêm vào giỏ (${activeFlavor.label}) · ${formatVnd(unitPrice)}`}
                        </span>
                      </button>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200/90">
                          <Gift className="h-3.5 w-3.5 text-amber-400" />
                          Tặng 1 lượt chơi Minigame
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono font-bold ${
                            soldOut
                              ? "border-red-400/45 bg-red-500/15 text-red-300"
                              : remaining <= 5
                              ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                              : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {soldOut ? "Hết hàng" : `Còn ${remaining} túi`}
                        </span>
                      </div>
                    </div>
                  );
                })()}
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
                Chọn combo vào giỏ → Giơ phiếu tại quầy lấy bánh ngay!
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {BOOTH_COMBOS.map((combo) => (
                <div
                  key={combo.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-slate-900/75 p-4 sm:p-5 transition hover:border-amber-400/50"
                >
                  <div>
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

                  <button
                    type="button"
                    onClick={(e) =>
                      addToCart(
                        {
                          key: `combo_${combo.id}`,
                          name: combo.title,
                          variant: combo.tag,
                          priceNum: combo.priceNum,
                          image: combo.image,
                        },
                        e
                      )
                    }
                    className="festive-nav-btn mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-amber-400/45 py-2.5 text-xs font-extrabold text-amber-200 hover:text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-300" />
                    Thêm Combo vào giỏ · {combo.price}
                  </button>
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

      {/* Sticky Floating Cart Bar when cart has items */}
      <AnimatePresence>
        {totalQty > 0 && !cartOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2"
          >
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="cta-shimmer festive-cta relative flex w-full items-center justify-between gap-3 rounded-2xl px-6 py-3.5 text-left text-white shadow-2xl cursor-pointer"
            >
              <FestiveButtonOrnaments />
              <div className="relative z-10 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300 text-sm font-black text-slate-950">
                  {totalQty}
                </span>
                <div>
                  <p className="text-xs font-extrabold text-amber-200">
                    Giỏ Bánh Noel · 🎁 +{totalQty} lượt chơi
                  </p>
                  <p className="font-mono text-base font-black text-white">
                    {formatVnd(totalPrice)}
                  </p>
                </div>
              </div>
              <span className="relative z-10 inline-flex items-center gap-1 rounded-xl bg-slate-950/35 px-3 py-1.5 text-xs font-extrabold text-amber-100">
                Xem giỏ &amp; Đặt món
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Cart Drawer Modal */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card cyber-glow relative flex max-h-[88dvh] w-full max-w-lg flex-col rounded-3xl p-5 sm:p-6"
            >
              <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
              <div className="relative z-10 flex items-center justify-between border-b border-slate-700/70 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-amber-300" />
                  <h3 className="font-serif text-lg font-bold text-white">
                    Giỏ Bánh Noel HUPH ({totalQty})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Đóng giỏ hàng"
                  className="rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="relative z-10 py-10 text-center">
                  <ShoppingBag className="mx-auto mb-2 h-10 w-10 text-slate-500" />
                  <p className="text-sm font-semibold text-slate-300">
                    Giỏ hàng của bạn đang trống!
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Chọn bánh Crinkle Tuyết hoặc Cookie Chocochip Xanh – Đỏ để nhận lượt chơi Minigame nhé.
                  </p>
                </div>
              ) : (
                <>
                  <div className="relative z-10 my-4 flex-1 space-y-3 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/75 p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-12 w-12 shrink-0 rounded-xl object-cover border border-white/15"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-white">
                              {item.name}
                            </p>
                            <p className="truncate text-[11px] text-amber-300">
                              {item.variant} · {formatVnd(item.priceNum)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -1)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:border-amber-400 cursor-pointer"
                            aria-label="Giảm số lượng"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-extrabold text-white">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, 1)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:border-amber-400 cursor-pointer"
                            aria-label="Tăng số lượng"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="ml-1 rounded-lg p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                            aria-label="Xóa món"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="space-y-2.5 pt-1">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                          Tên của bạn (để quầy gọi lấy bánh):
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="VD: Minh Anh (có thể bỏ trống)"
                          maxLength={60}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                          Ghi chú cho gian hàng (tùy chọn):
                        </label>
                        <input
                          type="text"
                          value={buyerNote}
                          onChange={(e) => setBuyerNote(e.target.value)}
                          placeholder="VD: Lấy nhiều vị Xanh Matcha, ít ngọt..."
                          maxLength={100}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                      {orderError && (
                        <p className="rounded-xl border border-red-400/50 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200">
                          ⚠️ {orderError}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 border-t border-slate-700/70 pt-3.5">
                    <div className="mb-3 flex items-center justify-between text-sm">
                      <span className="text-slate-300">
                        Tổng cộng (<strong className="text-emerald-300">+{totalQty} lượt chơi</strong>):
                      </span>
                      <span className="font-mono text-xl font-black text-amber-300">
                        {formatVnd(totalPrice)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={submittingOrder}
                      onClick={handleCreateOrderSlip}
                      className="cta-shimmer festive-cta relative inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                    >
                      <FestiveButtonOrnaments />
                      <Receipt className="relative z-10 h-4 w-4 text-amber-200" />
                      <span className="relative z-10">
                        {submittingOrder
                          ? "Đang gửi đơn về quầy..."
                          : "Tạo Phiếu Đặt Bánh Tại Quầy"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Booth Order Slip Confirmation Modal */}
      <AnimatePresence>
        {orderSlip && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOrderSlip(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card gold-glow relative w-full max-w-md rounded-3xl border-2 border-amber-400/70 p-6 text-center"
            >
              <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
              <button
                type="button"
                onClick={() => setOrderSlip(null)}
                aria-label="Đóng phiếu"
                className="absolute right-4 top-4 z-20 rounded-xl border border-slate-700 bg-slate-900/85 p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative z-10">
                <CheckCircle2 className="mx-auto mb-2 h-11 w-11 text-emerald-400" />
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  Phiếu Đặt Bánh Gian Hàng HUPH
                </p>
                <h3 className="font-mono mt-1 text-2xl font-black text-white">
                  {orderSlip.code}
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Giơ màn hình này cho bạn đứng quầy để thanh toán &amp; nhận bánh nhanh ({orderSlip.createdAt})
                </p>

                <div className="mt-4 space-y-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3.5 text-left text-xs">
                  {orderSlip.items.map((it) => (
                    <div key={it.key} className="flex items-center justify-between gap-2">
                      <span className="text-slate-200">
                        <strong>{it.qty}×</strong> {it.name}{" "}
                        <span className="text-amber-300">({it.variant})</span>
                      </span>
                      <span className="font-mono font-bold text-white shrink-0">
                        {formatVnd(it.priceNum * it.qty)}
                      </span>
                    </div>
                  ))}
                  {orderSlip.note && (
                    <p className="border-t border-slate-700/60 pt-2 text-[11px] text-sky-300">
                      Ghi chú: {orderSlip.note}
                    </p>
                  )}
                  <div className="flex items-center justify-between border-t border-slate-700/80 pt-2.5 text-sm">
                    <span className="font-bold text-emerald-300">
                      🎁 Quyền lợi: +{orderSlip.turns} lượt chơi
                    </span>
                    <span className="font-mono text-base font-black text-amber-300">
                      {formatVnd(orderSlip.total)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    href="/"
                    onClick={() => {
                      setCart([]);
                      setOrderSlip(null);
                    }}
                    className="cta-shimmer festive-cta relative inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-sm font-extrabold text-white cursor-pointer"
                  >
                    <FestiveButtonOrnaments />
                    <Gift className="relative z-10 h-4 w-4 text-amber-200" />
                    <span className="relative z-10">Vào Chơi Minigame Ngay!</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOrderSlip(null)}
                    className="festive-nav-btn w-full rounded-xl py-2.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                  >
                    Tiếp tục chọn thêm bánh
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ChristmasSnowdriftFooter />
      <ChristmasAiChat />
    </div>
  );
}
