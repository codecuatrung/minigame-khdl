"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Gift, Sparkles, X } from "lucide-react";
import type { RewardTier } from "@database/seeds/rewards";

interface GiftModalProps {
  reward: RewardTier | null;
  keychainDesc?: string;
  onClose: () => void;
}

export default function GiftModal({
  reward,
  keychainDesc,
  onClose,
}: GiftModalProps) {
  return (
    <AnimatePresence>
      {reward && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.78, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-slate-900 via-[#15203b] to-slate-950 p-6 text-center shadow-[0_0_50px_rgba(251,191,36,0.35)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="absolute right-4 top-4 rounded-full bg-slate-800/80 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <motion.div
              animate={{ rotate: [-6, 6, -4, 4, 0], scale: [1, 1.12, 1] }}
              transition={{ duration: 0.7 }}
              className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 to-red-500/25 border border-amber-400/50 text-5xl shadow-lg"
            >
              {reward.emoji}
            </motion.div>

            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-400/40">
              <Sparkles className="h-3.5 w-3.5" />
              ĐÃ MỞ KHÓA MỐC {reward.minScore}/10
            </div>

            <h3 className="mt-2 text-xl font-extrabold text-amber-300">
              {reward.tierName}
            </h3>

            <p className="mt-2 text-base font-bold text-white">{reward.name}</p>

            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {reward.description}
            </p>

            {reward.minScore >= 6 && keychainDesc && (
              <div className="mt-3 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-xs text-sky-200 flex items-center justify-center gap-1.5">
                <Gift className="h-4 w-4 shrink-0 text-sky-300" />
                <span>{keychainDesc}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 transition hover:brightness-110 cursor-pointer"
            >
              Tuyệt vời! Tiếp tục chinh phục quà
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
