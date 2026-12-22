"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { playClickSparkle } from "@frontend/lib/sound";
import { triggerSnowburstFromEvent } from "@frontend/components/ChristmasInteractiveEffects";

type Mood = "idle" | "happy" | "excited";

interface MascotLine {
  text: string;
  mood: Mood;
}

const HOME_LINES: MascotLine[] = [
  {
    text: "Chào bạn nhỏ HUPH! Chạm vào mình để nhận lời chúc Noel may mắn nha~ ✨",
    mood: "happy",
  },
  {
    text: "Chọn đúng ngành học rồi chiến 10 câu hỏi để mở 3 mốc quà bí mật nhé! 🎁",
    mood: "excited",
  },
  {
    text: "Mốc 3 chỉ có 10 suất Limit thôi đó, cố gắng đạt điểm thật cao nha! 🌟",
    mood: "excited",
  },
  {
    text: "Chơi xong nhớ ghé Gian Hàng làm cái bánh Crinkle 5,5k ăn cho ấm bụng~ 🍪",
    mood: "happy",
  },
  {
    text: "Bật nhạc chuông Noel ở góc trên để vừa nghe nhạc vừa làm bài cực chill! 🔔",
    mood: "idle",
  },
  {
    text: "Mỗi Mã sinh viên chỉ có 1 lượt chơi duy nhất, bình tĩnh chọn chuẩn nhé! ❄️",
    mood: "idle",
  },
  {
    text: "Đạt điểm cao nhớ tải Thiệp Giáng Sinh xịn xò về khoe Story nha~ 📸",
    mood: "happy",
  },
];

const BOOTH_LINES: MascotLine[] = [
  {
    text: "Bánh Crinkle Nứt Tuyết chỉ 5,5k/cái — chọn Mix 2 vị 2 cái có 10k thôi nè! 🍪",
    mood: "excited",
  },
  {
    text: "Cookie Chocochip mềm thơm bơ 6k/cái, Mix Xanh Đỏ 2 cái chỉ 11k siêu hời~ ✨",
    mood: "happy",
  },
  {
    text: "Mua bánh tại gian hàng HUPH là có ngay lượt chơi Minigame rinh quà Noel! 🎁",
    mood: "excited",
  },
  {
    text: "Xanh Matcha thanh mát hay Đỏ Red Velvet ngọt dịu? Chọn Mix cho khỏi phân vân nha! 💚❤️",
    mood: "happy",
  },
  {
    text: "Đặt món xong giơ phiếu cho bạn đứng quầy là có bánh nóng hổi ngay lập tức~ 🧣",
    mood: "idle",
  },
  {
    text: "Trời Noel se lạnh mà nhâm nhi bánh quy mềm nhà làm là hết nước chấm! ❄️",
    mood: "happy",
  },
];

const RESULT_LINES: MascotLine[] = [
  {
    text: "Đỉnh quá đi thôi! Nhớ lưu ảnh Thiệp Giáng Sinh về khoe Story nhé~ 🎉",
    mood: "excited",
  },
  {
    text: "Đưa Mã QR này tới bàn BTC tại gian hàng HUPH để rinh quà liền tay nha! 🎁",
    mood: "happy",
  },
  {
    text: "Chúc bạn một mùa Giáng Sinh thật ấm áp và nhiều niềm vui cùng HUPH! ❄️✨",
    mood: "happy",
  },
  {
    text: "Đổi quà xong ghé quầy bánh thử Crinkle 5,5k & Chocochip 6k nha bạn ơi~ 🍪",
    mood: "excited",
  },
];

const POKE_LINES: MascotLine[] = [
  { text: "Hộp quà mình đang ôm này dành cho bạn đạt điểm thật cao đó nha! 🎁✨", mood: "excited" },
  { text: "Chiếc mũ Noel này có phép màu mang lại điểm 10/10 cho cậu đó! 🎅", mood: "happy" },
  { text: "Giáng Sinh vui vẻ nha! Đừng quên rủ hội bạn cùng chơi nhé~ 🎄", mood: "happy" },
  { text: "Trời lạnh nhớ mặc ấm và làm vài chiếc bánh quy Noel cho ngọt ngào~ 🍪", mood: "excited" },
  { text: "Bí mật nè: bấm chuông Noel trên thanh menu có mưa quà rơi đó! 🔔", mood: "excited" },
];

export default function ChristmasAiChat() {
  const pathname = usePathname();

  const pageLines = useMemo<MascotLine[]>(() => {
    if (pathname?.startsWith("/gian-hang")) return BOOTH_LINES;
    if (pathname?.startsWith("/result")) return RESULT_LINES;
    return HOME_LINES;
  }, [pathname]);

  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [lineIndex, setLineIndex] = useState(0);
  const [activeLine, setActiveLine] = useState<MascotLine>(pageLines[0]);
  const [hopKey, setHopKey] = useState(0);
  const [pokeCount, setPokeCount] = useState(0);
  const moodResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync first line when switching pages
  useEffect(() => {
    setLineIndex(0);
    setActiveLine(pageLines[0]);
  }, [pageLines]);

  // Auto-cycle cute dialogue lines every 10s when bubble is open
  useEffect(() => {
    if (!bubbleVisible) return;
    const id = setInterval(() => {
      setLineIndex((prev) => {
        const next = (prev + 1) % pageLines.length;
        setActiveLine(pageLines[next]);
        return next;
      });
    }, 10000);
    return () => clearInterval(id);
  }, [bubbleVisible, pageLines, hopKey]);

  useEffect(() => {
    return () => {
      if (moodResetRef.current) clearTimeout(moodResetRef.current);
    };
  }, []);

  const handleMascotClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      triggerSnowburstFromEvent(e);
      playClickSparkle(true);
      setBubbleVisible(true);
      setHopKey((k) => k + 1);

      const nextPoke = pokeCount + 1;
      setPokeCount(nextPoke);

      let chosen: MascotLine;
      if (nextPoke % 3 === 0) {
        chosen = POKE_LINES[(Math.floor(nextPoke / 3) - 1) % POKE_LINES.length];
      } else {
        const nextIdx = (lineIndex + 1) % pageLines.length;
        setLineIndex(nextIdx);
        chosen = pageLines[nextIdx];
      }

      setActiveLine({ ...chosen, mood: "excited" });

      if (moodResetRef.current) clearTimeout(moodResetRef.current);
      moodResetRef.current = setTimeout(() => {
        setActiveLine((curr) => ({ ...curr, mood: chosen.mood === "excited" ? "happy" : "idle" }));
      }, 1400);
    },
    [lineIndex, pageLines, pokeCount]
  );

  return (
    <div className="pointer-events-none fixed bottom-3 right-2.5 z-40 flex flex-col items-end sm:bottom-5 sm:right-5">
      {/* Cute Speech Bubble */}
      <AnimatePresence mode="wait">
        {bubbleVisible && (
          <motion.div
            key={activeLine.text}
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="pointer-events-auto relative mb-2 max-w-[265px] sm:max-w-[310px] rounded-2xl border border-amber-300/55 bg-slate-950/92 px-4 py-3 text-left shadow-[0_10px_30px_rgba(2,6,23,0.65),0_0_20px_rgba(251,191,36,0.18)] backdrop-blur-md"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-extrabold uppercase tracking-wider text-amber-300">
                🎅 Admin
              </span>
              <button
                type="button"
                onClick={() => setBubbleVisible(false)}
                aria-label="Ẩn câu thoại"
                title="Ẩn câu thoại"
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[13px] sm:text-sm font-medium leading-relaxed text-slate-100">
              {activeLine.text}
            </p>
            {/* Speech bubble pointer */}
            <div className="absolute -bottom-1.5 right-14 h-3 w-3 rotate-45 border-b border-r border-amber-300/55 bg-slate-950/92" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive 3D Chibi Pixie-Hair Noel Boy Holding Gift Box */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        onClick={handleMascotClick}
        aria-label="Chạm vào Admin để xem câu thoại mới"
        title="Chạm vào Admin nha~ 🎅🎁"
        className="pointer-events-auto group relative flex flex-col items-center focus:outline-none cursor-pointer"
      >
        {/* Warm festive glow aura behind mascot */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full bg-amber-300/20 blur-2xl transition-opacity duration-300 group-hover:bg-amber-300/30"
        />

        <motion.img
          key={hopKey > 0 ? `hop-${hopKey}` : "idle"}
          src="/images/mascot-noel-boy.webp?v=4"
          alt="Admin chibi đội nón ông già Noel áo lông cổ ngồi ôm laptop và cầm hộp quà Giáng Sinh"
          draggable={false}
          className="relative z-10 h-32 w-auto sm:h-40 select-none object-contain drop-shadow-[0_12px_22px_rgba(2,6,23,0.75)]"
          animate={
            activeLine.mood === "excited"
              ? { y: [0, -10, 0, -4, 0], rotate: [0, -3.5, 3.5, -1.5, 0], scale: [1, 1.04, 1] }
              : { y: [0, -5, 0], rotate: [0, 1.2, 0, -1.2, 0] }
          }
          transition={
            activeLine.mood === "excited"
              ? { duration: 0.65, ease: "easeOut" }
              : { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
          }
        />

        {!bubbleVisible && (
          <span className="relative z-10 -mt-1.5 rounded-full border border-amber-300/50 bg-slate-950/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 shadow">
            Chạm mình~ ✨
          </span>
        )}
      </motion.button>
    </div>
  );
}
