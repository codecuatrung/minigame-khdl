"use client";

import { motion } from "framer-motion";
import { Check, Gift, Lock, Sparkles } from "lucide-react";
import { RewardStickerIcon } from "@frontend/components/RewardIcon";
import type { RewardDTO } from "@backend/application/quizService";

export type Milestone = Pick<RewardDTO, "id" | "min_score">;

interface RewardProgressBarProps {
  score: number;
  totalQuestions?: number;
  accentColor?: string;
  rewards: Milestone[];
  revealed: RewardDTO[];
}

export default function RewardProgressBar({
  score,
  totalQuestions = 10,
  accentColor = "#38BDF8",
  rewards: tiers,
  revealed,
}: RewardProgressBarProps) {
  const isGoldMode = tiers.length > 0 && score >= tiers[tiers.length - 1].min_score;
  const percent = Math.min(100, Math.round((score / totalQuestions) * 100));

  return (
    <div
      className={`sticky top-0 z-30 w-full border-b backdrop-blur-xl transition-colors duration-500 ${
        isGoldMode
          ? "border-amber-400/40 bg-slate-950/85"
          : "border-slate-700/60 bg-slate-950/80"
      }`}
    >
      <div className="mx-auto max-w-3xl px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 font-semibold">
            <Sparkles
              className={`h-4 w-4 ${
                isGoldMode ? "text-amber-400 animate-pulse" : "text-sky-400"
              }`}
            />
            <span className={isGoldMode ? "text-amber-300" : "text-slate-200"}>
              Quà bí mật
            </span>
          </div>
          <div className="font-mono font-bold">
            <span className={isGoldMode ? "text-amber-400" : "text-emerald-400"}>
              {score}
            </span>
            <span className="text-slate-400"> / {totalQuestions} câu đúng</span>
          </div>
        </div>

        {/* Progress track */}
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/70">
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            style={{
              background: isGoldMode
                ? "linear-gradient(90deg, #F59E0B, #FBBF24, #FDE68A)"
                : `linear-gradient(90deg, #10B981, ${accentColor})`,
              boxShadow: isGoldMode
                ? "0 0 16px rgba(251,191,36,0.75)"
                : `0 0 14px ${accentColor}99`,
            }}
          />
        </div>

        {/* Dynamic Milestone badges */}
        <div
          className={`mt-2.5 grid gap-1.5 sm:gap-2.5 ${
            tiers.length <= 2
              ? "grid-cols-2"
              : tiers.length === 3
              ? "grid-cols-3"
              : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {tiers.map((tier, index) => {
            const unlocked = score >= tier.min_score;
            const gift = unlocked && revealed.find((r) => r.id === tier.id);
            return (
              <motion.div
                key={tier.id}
                animate={
                  unlocked
                    ? { scale: [1, 1.07, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45 }}
                className={`relative flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] sm:text-xs transition-all ${
                  unlocked
                    ? index === tiers.length - 1
                      ? "border-amber-400/70 bg-amber-500/15 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.28)]"
                      : "border-emerald-400/70 bg-emerald-500/15 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                    : "border-slate-700/70 bg-slate-900/60 text-slate-400"
                }`}
              >
                {gift ? (
                  <RewardStickerIcon rewardId={gift.id} emoji={gift.emoji} size="sm" />
                ) : (
                  <Gift className="h-4 w-4 shrink-0" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 font-bold leading-tight">
                    <span>{tier.min_score}/{totalQuestions}</span>
                    {unlocked ? (
                      <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                    ) : (
                      <Lock className="h-2.5 w-2.5 shrink-0 opacity-60" />
                    )}
                  </div>
                  <p className="truncate text-[10px] opacity-85">
                    {gift ? gift.short_name : `Mốc ${index + 1}`}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
