"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Gift, Sparkles, X } from "lucide-react";
import {
  FestiveButtonOrnaments,
  FestiveCardTrim,
} from "@frontend/components/ChristmasDecorations";
import { playBellChime } from "@frontend/lib/sound";
import { RewardStickerIcon } from "@frontend/components/RewardIcon";
import type { RewardDTO } from "@backend/application/quizService";

interface GiftModalProps {
  reward: RewardDTO | null;
  onClose: () => void;
}

export default function GiftModal({
  reward,
  onClose,
}: GiftModalProps) {
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    setOpened(false);
  }, [reward?.id]);

  const handleOpenGift = () => {
    if (opened) return;
    setOpened(true);
    playBellChime(true);
    confetti({
      zIndex: 80,
      particleCount: 95,
      spread: 85,
      origin: { y: 0.55 },
      colors: ["#FDE047", "#EF4444", "#38BDF8", "#10B981", "#FFFFFF"],
    });
  };

  return (
    <AnimatePresence>
      {reward && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={opened ? onClose : undefined}
        >
          <motion.div
            initial={{ scale: 0.78, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-name"
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90dvh] w-full max-w-md rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-slate-900 via-[#15203b] to-slate-950 p-6 sm:p-7 text-center shadow-[0_0_55px_rgba(251,191,36,0.38)]"
          >
            <FestiveCardTrim variant="panel" accentColor="#FBBF24" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="absolute right-4 top-4 z-30 rounded-full bg-slate-800/85 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {!opened ? (
              <div className="relative z-10 py-2">
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3.5 py-1 text-xs font-extrabold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  ĐẠT MỐC {reward.min_score}/10 CÂU ĐÚNG!
                </div>

                <h3 id="gift-name" className="font-serif text-xl sm:text-2xl font-bold text-white">
                  Hộp Quà Bí Mật Đang Chờ Mở!
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
                  Chạm vào hộp quà bên dưới để bung nắp bật mí phần thưởng của bạn
                </p>

                {/* Interactive Shaking 3D-style Christmas Gift Box */}
                <div className="relative my-6 flex items-center justify-center">
                  {/* Radiating golden glow behind box */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-40 w-40 rounded-full bg-amber-400/25 blur-2xl animate-pulse"
                  />
                  <motion.button
                    type="button"
                    onClick={handleOpenGift}
                    aria-label="Chạm để mở hộp quà bí mật"
                    animate={{
                      rotate: [-4, 4, -5, 5, -2, 2, 0],
                      y: [0, -6, 0, -4, 0],
                      scale: [1, 1.04, 1, 1.03, 1],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      repeatDelay: 0.4,
                      ease: "easeInOut",
                    }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    className="relative z-10 flex h-36 w-36 items-center justify-center rounded-3xl cursor-pointer focus:outline-none"
                  >
                    <svg
                      viewBox="0 0 140 140"
                      fill="none"
                      className="h-36 w-36 drop-shadow-[0_14px_26px_rgba(220,38,38,0.5)]"
                    >
                      <defs>
                        <linearGradient id="gmBoxRed" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FB7185" />
                          <stop offset="48%" stopColor="#DC2626" />
                          <stop offset="100%" stopColor="#991B1B" />
                        </linearGradient>
                        <linearGradient id="gmGold" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#FEF9C3" />
                          <stop offset="50%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#B45309" />
                        </linearGradient>
                      </defs>
                      {/* Twinkling stars around gift */}
                      <path d="M22 30L24.5 36.5L31 39L24.5 41.5L22 48L19.5 41.5L13 39L19.5 36.5L22 30Z" fill="#FEF08A" />
                      <path d="M118 24L120 29L125 31L120 33L118 38L116 33L111 31L116 29L118 24Z" fill="#7DD3FC" />
                      {/* Box Body */}
                      <rect x="26" y="58" width="88" height="64" rx="12" fill="url(#gmBoxRed)" stroke="#7F1D1D" strokeWidth="2.5" />
                      {/* Box Lid */}
                      <rect x="18" y="42" width="104" height="22" rx="8" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" />
                      <line x1="28" y1="49" x2="62" y2="49" stroke="#FECACA" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                      {/* Gold Ribbons */}
                      <rect x="61" y="42" width="18" height="80" fill="url(#gmGold)" />
                      <rect x="26" y="82" width="88" height="14" fill="url(#gmGold)" />
                      {/* Big Gold Ribbon Bow */}
                      <path d="M70 43C50 20 30 28 36 41C42 50 58 47 70 43Z" fill="url(#gmGold)" stroke="#92400E" strokeWidth="2" />
                      <path d="M70 43C90 20 110 28 104 41C98 50 82 47 70 43Z" fill="url(#gmGold)" stroke="#92400E" strokeWidth="2" />
                      <circle cx="70" cy="43" r="8.5" fill="#FEF08A" stroke="#92400E" strokeWidth="2" />
                    </svg>
                  </motion.button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenGift}
                  className="cta-shimmer festive-cta relative inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm sm:text-base font-extrabold text-white transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  <FestiveButtonOrnaments />
                  <Gift className="relative z-10 h-4 w-4 text-amber-200" />
                  <span className="relative z-10">Chạm Để Mở Quà Ngay!</span>
                </button>
              </div>
            ) : (
              <motion.div
                key="opened"
                initial={{ scale: 0.72, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
                className="relative z-10 py-1"
              >
                <div className="relative mx-auto mb-3 flex h-24 w-24 items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/35 blur-xl"
                  />
                  <motion.div
                    initial={{ scale: 0.4, rotate: -18 }}
                    animate={{ scale: [0.4, 1.22, 1], rotate: [-18, 8, 0] }}
                    transition={{ duration: 0.55 }}
                    className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400/30 to-red-500/30 border-2 border-amber-300/70 text-5xl shadow-[0_0_28px_rgba(251,191,36,0.45)]"
                  >
                    <RewardStickerIcon rewardId={reward.id} emoji={reward.emoji} size="lg" />
                  </motion.div>
                </div>

                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-400/45">
                  <Sparkles className="h-3.5 w-3.5" />
                  {reward.tier_name} · {reward.min_score}/10 câu đúng
                </div>

                <h3 id="gift-name" className="font-serif mt-2 text-2xl font-extrabold text-amber-300">
                  {reward.name}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {reward.description}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-sky-200">
                  {reward.stock_remaining <= 0
                    ? "Quà ở mốc này đã hết. Hãy liên hệ BTC tại gian hàng."
                    : "Khi chơi xong, bạn được đổi một phần quà ở mốc cao nhất đạt được."}
                </p>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-5 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 transition hover:brightness-110 cursor-pointer"
                >
                  Tiếp tục chinh phục lượt chơi!
                </button>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
