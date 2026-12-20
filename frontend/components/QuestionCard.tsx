"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { difficultyLabel, type Difficulty } from "@database/seeds/quiz";
import {
  FestiveButtonOrnaments,
  FestiveCardTrim,
} from "@frontend/components/ChristmasDecorations";
import { triggerSnowburstFromEvent } from "@frontend/components/ChristmasInteractiveEffects";

export interface QuizQuestion {
  difficulty: Difficulty;
  id: string;
  question: string;
  options: string[];
  optionOrder?: number[];
  correctIndex: number;
  explanation: string;
}

interface QuestionCardProps {
  question: QuizQuestion;
  questionNumber: number;
  totalQuestions: number;
  selectedOption: number | null;
  isAnswered: boolean;
  timedOut: boolean;
  accentColor: string;
  isLastQuestion: boolean;
  submitting: boolean;
  revealing: boolean;
  streak?: number;
  onSelectOption: (index: number) => void;
  onNext: () => void;
}

export default function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  isAnswered,
  timedOut,
  accentColor,
  isLastQuestion,
  submitting,
  revealing,
  streak = 0,
  onSelectOption,
  onNext,
}: QuestionCardProps) {
  const isCorrect =
    isAnswered && selectedOption !== null && selectedOption === question.correctIndex;

  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.28 }}
      className="glass-card relative rounded-2xl p-5 sm:p-7 shadow-2xl"
      style={{
        borderColor: `${accentColor}55`,
      }}
    >
      <FestiveCardTrim variant="panel" accentColor={accentColor} />
      {/* Question Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide"
            style={{
              backgroundColor: `${accentColor}22`,
              color: accentColor,
            }}
          >
            Câu {questionNumber} / {totalQuestions} · {difficultyLabel(question.difficulty)}
          </span>
          {streak >= 2 && (
            <motion.span
              key={streak}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
              className="inline-flex items-center gap-1 rounded-full border border-orange-400/50 bg-gradient-to-r from-orange-500/25 to-amber-500/25 px-2.5 py-1 text-xs font-extrabold text-amber-200 shadow-[0_0_14px_rgba(249,115,22,0.3)]"
            >
              🔥 Combo ×{streak}
            </motion.span>
          )}
        </div>
        {isAnswered && (
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              isCorrect
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                : "bg-red-500/20 text-red-300 border border-red-400/40"
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Chính xác! +1 điểm
              </>
            ) : timedOut ? (
              <>
                <XCircle className="h-3.5 w-3.5" /> Hết giờ!
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5" /> Chưa chính xác
              </>
            )}
          </motion.span>
        )}
      </div>

      {/* Question Text */}
      <h2 className="font-serif mb-5 text-lg sm:text-xl font-bold leading-relaxed text-[#F8FAFC]">
        {question.question}
      </h2>

      {/* 4 Option Buttons */}
      <div className="space-y-3">
        {question.options.map((opt, idx) => {
          const isThisSelected = selectedOption === idx;
          const isThisCorrect = idx === question.correctIndex;

          let btnStyle =
            "border-slate-600/60 bg-slate-800/70 text-slate-100 hover:border-sky-400/70 hover:bg-slate-800 cursor-pointer";
          let statusIcon = null;

          if (isAnswered) {
            if (isThisCorrect) {
              btnStyle =
                "border-[#10B981] bg-[#10B981]/25 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)]";
              statusIcon = <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />;
            } else if (isThisSelected && !isThisCorrect) {
              btnStyle =
                "border-[#EF4444] bg-[#EF4444]/25 text-red-100 shadow-[0_0_16px_rgba(239,68,68,0.3)]";
              statusIcon = <XCircle className="h-5 w-5 shrink-0 text-[#EF4444]" />;
            } else {
              btnStyle =
                "border-slate-700/50 bg-slate-900/45 text-slate-400 opacity-65";
            }
          }

          return (
            <motion.button
              key={idx}
              type="button"
              disabled={isAnswered}
              whileTap={!isAnswered ? { scale: 0.985 } : undefined}
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                onSelectOption(idx);
              }}
              className={`festive-option-btn w-full rounded-xl border-2 px-4 py-3.5 text-left text-sm sm:text-base font-medium transition-all duration-200 flex items-center justify-between gap-3 ${btnStyle}`}
            >
              <span className="leading-snug">{opt}</span>
              {statusIcon}
            </motion.button>
          );
        })}
      </div>

      {/* Explanation & Next Button */}
      <AnimatePresence>
        {isAnswered && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 20 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div
              className={`rounded-xl border p-4 text-sm leading-relaxed ${
                isCorrect
                  ? "border-emerald-400/40 bg-emerald-950/50 text-emerald-100"
                  : "border-amber-400/40 bg-slate-900/80 text-slate-200"
              }`}
            >
              <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-300">
                <Sparkles className="h-4 w-4" />
                <span>Giải thích</span>
              </div>
              <p>{question.explanation}</p>
            </div>

            <button
              type="button"
              disabled={submitting || revealing}
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                onNext();
              }}
              className="cta-shimmer festive-cta relative mt-4 w-full rounded-2xl px-11 py-3.5 text-base font-bold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <FestiveButtonOrnaments />
              <span className="relative z-10 inline-flex items-center gap-2">
                {revealing ? "Đang mở quà…" : submitting ? (
                  "Đang chấm điểm & tạo Mã QR..."
                ) : isLastQuestion ? (
                  <>
                    Hoàn thành và xem kết quả
                    <ArrowRight className="h-5 w-5" />
                  </>
                ) : (
                  <>
                    Câu tiếp theo
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
