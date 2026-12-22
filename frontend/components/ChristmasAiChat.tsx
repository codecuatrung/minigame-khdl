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
  { text: "Hihi chào cậu! Chúc cậu mở được quà Mốc 3 siêu xịn nha! 🎁✨", mood: "excited" },
  { text: "Chiếc mũ Noel này có phép màu mang lại điểm 10/10 cho cậu đó! 🎅", mood: "happy" },
  { text: "Giáng Sinh vui vẻ nha! Đừng quên rủ hội bạn cùng chơi nhé~ 🎄", mood: "happy" },
  { text: "Trời lạnh nhớ mặc ấm và làm vài chiếc bánh quy Noel cho ngọt ngào~ 🍪", mood: "excited" },
  { text: "Bí mật nè: bấm chuông Noel trên thanh menu có mưa quà rơi đó! 🔔", mood: "excited" },
];

/** Bespoke Cute Chibi Male Character wearing a Santa Hat, Cozy Knit Sweater & Scarf */
function CuteNoelBoySvg({
  mood,
  blinking,
  hopKey,
}: {
  mood: Mood;
  blinking: boolean;
  hopKey: number;
}) {
  return (
    <motion.svg
      key={hopKey > 0 ? "active" : "init"}
      viewBox="0 0 140 156"
      className="h-28 w-28 sm:h-36 sm:w-36 select-none drop-shadow-[0_12px_22px_rgba(2,6,23,0.7)]"
      fill="none"
      aria-hidden="true"
      animate={
        mood === "excited"
          ? { y: [0, -9, 0, -4, 0], rotate: [0, -3, 3, -1.5, 0] }
          : { y: [0, -5, 0], rotate: [0, 1.2, 0, -1.2, 0] }
      }
      transition={
        mood === "excited"
          ? { duration: 0.65, ease: "easeOut" }
          : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
      }
    >
      <defs>
        <radialGradient id="boyAura" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.3" />
          <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="boySkin" x1="70" y1="44" x2="70" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE5D0" />
          <stop offset="100%" stopColor="#FCD0B1" />
        </linearGradient>
        <linearGradient id="boyHair" x1="70" y1="30" x2="70" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B261D" />
          <stop offset="100%" stopColor="#1F1410" />
        </linearGradient>
        <linearGradient id="santaHatGrad" x1="40" y1="6" x2="108" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id="sweaterGrad" x1="70" y1="94" x2="70" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="scarfGrad" x1="42" y1="92" x2="98" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>

      {/* Festive Glow Aura */}
      <circle cx="70" cy="84" r="62" fill="url(#boyAura)" />

      {/* Ground Shadow */}
      <ellipse cx="70" cy="147" rx="34" ry="6" fill="#020617" fillOpacity="0.48" />

      {/* Back Hair Layer */}
      <ellipse cx="70" cy="67" rx="35" ry="30" fill="url(#boyHair)" />

      {/* Cute Boots / Legs */}
      <rect x="52" y="128" width="13" height="15" rx="6" fill="#1E293B" />
      <rect x="75" y="128" width="13" height="15" rx="6" fill="#1E293B" />
      <ellipse cx="57" cy="143" rx="9" ry="5" fill="#7C2D12" />
      <ellipse cx="83" cy="143" rx="9" ry="5" fill="#7C2D12" />

      {/* Cozy Emerald Christmas Sweater Body */}
      <path
        d="M44 102C44 95 54 92 70 92C86 92 96 95 96 102L99 127C99 132 95 135 89 135H51C45 135 41 132 41 127L44 102Z"
        fill="url(#sweaterGrad)"
      />
      {/* Sweater bottom white knit trim */}
      <rect x="43" y="127" width="54" height="6" rx="3" fill="#F8FAFC" fillOpacity="0.92" />
      {/* Cute Golden Star on Sweater */}
      <path
        d="M70 109L72.2 114.2L77.8 114.7L73.5 118.4L74.8 123.8L70 120.9L65.2 123.8L66.5 118.4L62.2 114.7L67.8 114.2L70 109Z"
        fill="#FDE047"
      />

      {/* Left Arm holding a mini Christmas Gift */}
      <path
        d="M45 103C37 107 34 115 38 121"
        stroke="#059669"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="38" cy="121" r="5.5" fill="url(#boySkin)" />
      {/* Mini Red & Gold Gift Box in Left Hand */}
      <g transform="translate(23, 112) rotate(-10)">
        <rect x="0" y="3" width="16" height="14" rx="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
        <rect x="6.5" y="3" width="3" height="14" fill="#FDE047" />
        <rect x="0" y="8.5" width="16" height="3" fill="#FDE047" />
        <path d="M8 3C6 0 3 1 4.5 3M8 3C10 0 13 1 11.5 3" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Waving Right Arm */}
      <motion.g
        style={{ originX: "94px", originY: "103px" }}
        animate={
          mood === "excited"
            ? { rotate: [0, -24, 10, -22, 0] }
            : { rotate: [0, -12, 0, -8, 0] }
        }
        transition={{
          duration: mood === "excited" ? 0.65 : 2.6,
          repeat: mood === "excited" ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        <path
          d="M95 103C105 97 111 89 112 81"
          stroke="#059669"
          strokeWidth="11"
          strokeLinecap="round"
        />
        {/* White cuff */}
        <circle cx="111" cy="84" r="5.8" fill="#F8FAFC" />
        {/* Waving hand */}
        <circle cx="113" cy="77" r="6" fill="url(#boySkin)" />
      </motion.g>

      {/* Red & Gold Winter Scarf */}
      <rect x="45" y="90" width="50" height="13" rx="6.5" fill="url(#scarfGrad)" />
      <rect x="52" y="92.5" width="6.5" height="8" rx="2" fill="#FDE047" fillOpacity="0.85" />
      <rect x="67" y="92.5" width="6.5" height="8" rx="2" fill="#FDE047" fillOpacity="0.85" />
      <rect x="82" y="92.5" width="6.5" height="8" rx="2" fill="#FDE047" fillOpacity="0.85" />
      {/* Scarf tail */}
      <path d="M80 99H91L93 118C88.5 119.5 84.5 119.5 80 118L80 99Z" fill="#DC2626" />
      <rect x="81" y="111" width="11" height="3" rx="1" fill="#FDE047" />

      {/* Ears */}
      <circle cx="38" cy="70" r="6.5" fill="url(#boySkin)" />
      <circle cx="38.5" cy="70.5" r="3" fill="#F5B393" />
      <circle cx="102" cy="70" r="6.5" fill="url(#boySkin)" />
      <circle cx="101.5" cy="70.5" r="3" fill="#F5B393" />

      {/* Chibi Boy Face */}
      <ellipse cx="70" cy="69" rx="31" ry="27" fill="url(#boySkin)" />

      {/* Cute Messy Anime-Chibi Hair Bangs */}
      <path
        d="M38 64C38 45 52 38 70 38C88 38 102 45 102 64C98 57 93 52 88 58C84 52 78 49 72 58C68 50 61 49 56 59C51 52 44 55 38 64Z"
        fill="url(#boyHair)"
      />
      {/* Side hair tufts */}
      <path d="M39 58C36 65 37 73 41 77C40 70 41 64 43 60Z" fill="url(#boyHair)" />
      <path d="M101 58C104 65 103 73 99 77C100 70 99 64 97 60Z" fill="url(#boyHair)" />
      {/* Soft hair highlight */}
      <path
        d="M52 49C58 45 66 44 74 46"
        stroke="#6D4C3D"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Big Plush Santa Hat */}
      <path
        d="M39 45C42 22 62 10 84 14C96 16 105 25 110 35C101 35 95 38 92 44H39Z"
        fill="url(#santaHatGrad)"
      />
      {/* Hat shadow fold */}
      <path
        d="M78 26C87 26 95 31 99 37"
        stroke="#991B1B"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Fluffy White Hat Brim */}
      <rect x="33" y="38" width="68" height="13" rx="6.5" fill="#F8FAFC" />
      <ellipse cx="45" cy="44" rx="8" ry="6" fill="#FFFFFF" />
      <ellipse cx="67" cy="44" rx="12" ry="6.5" fill="#FFFFFF" />
      <ellipse cx="90" cy="44" rx="9" ry="6" fill="#FFFFFF" />
      {/* Fluffy Pom-Pom */}
      <circle cx="112" cy="36" r="8.5" fill="#F8FAFC" />
      <circle cx="110" cy="34" r="3.5" fill="#FFFFFF" />

      {/* Cute Rosy Cheeks */}
      <ellipse cx="47" cy="76" rx="5.5" ry="3.2" fill="#FB7185" fillOpacity="0.48" />
      <ellipse cx="93" cy="76" rx="5.5" ry="3.2" fill="#FB7185" fillOpacity="0.48" />

      {/* Expressive Chibi Eyes */}
      {mood === "excited" || mood === "happy" ? (
        <>
          <path
            d="M49 69C51.5 64 57.5 64 60 69"
            stroke="#1F1410"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M80 69C82.5 64 88.5 64 91 69"
            stroke="#1F1410"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </>
      ) : blinking ? (
        <>
          <path d="M49 69H60" stroke="#1F1410" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M80 69H91" stroke="#1F1410" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* Left Eye */}
          <ellipse cx="54.5" cy="69" rx="5.2" ry="6" fill="#1F1410" />
          <circle cx="52.6" cy="66.6" r="2.1" fill="#FFFFFF" />
          <circle cx="56.4" cy="71.2" r="1.1" fill="#FFFFFF" />
          {/* Right Eye */}
          <ellipse cx="85.5" cy="69" rx="5.2" ry="6" fill="#1F1410" />
          <circle cx="83.6" cy="66.6" r="2.1" fill="#FFFFFF" />
          <circle cx="87.4" cy="71.2" r="1.1" fill="#FFFFFF" />
        </>
      )}

      {/* Subtle Eyebrows */}
      <path d="M49 59.5C52 57.8 56 57.8 59 59" stroke="#3B261D" strokeWidth="2" strokeLinecap="round" />
      <path d="M81 59C84 57.8 88 57.8 91 59.5" stroke="#3B261D" strokeWidth="2" strokeLinecap="round" />

      {/* Cute Mouth */}
      {mood === "excited" ? (
        <path
          d="M63 79C65.5 85 74.5 85 77 79Z"
          fill="#F43F5E"
          stroke="#7C2D12"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M63.5 79.5C66.5 83.2 73.5 83.2 76.5 79.5"
          stroke="#7C2D12"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {/* Floating Festive Sparkles */}
      <motion.g
        animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          d="M18 38L19.8 42.2L24 44L19.8 45.8L18 50L16.2 45.8L12 44L16.2 42.2L18 38Z"
          fill="#FDE047"
        />
        <path
          d="M124 52L125.2 55L128 56.2L125.2 57.4L124 60.4L122.8 57.4L120 56.2L122.8 55L124 52Z"
          fill="#38BDF8"
        />
      </motion.g>
    </motion.svg>
  );
}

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
  const [blinking, setBlinking] = useState(false);
  const [hopKey, setHopKey] = useState(0);
  const [pokeCount, setPokeCount] = useState(0);
  const moodResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync first line when switching pages
  useEffect(() => {
    setLineIndex(0);
    setActiveLine(pageLines[0]);
  }, [pageLines]);

  // Natural eye blinking every ~4s
  useEffect(() => {
    const id = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 150);
    }, 4200);
    return () => clearInterval(id);
  }, []);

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

      // Every 3rd tap shows a playful poke reaction, otherwise cycles page-relevant lines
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
      }, 1800);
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
            className="pointer-events-auto relative mb-2 max-w-[245px] sm:max-w-[280px] rounded-2xl border border-amber-300/55 bg-slate-950/92 px-3.5 py-2.5 text-left shadow-[0_10px_30px_rgba(2,6,23,0.65),0_0_20px_rgba(251,191,36,0.18)] backdrop-blur-md"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                🎅 Cậu Bạn Noel
              </span>
              <button
                type="button"
                onClick={() => setBubbleVisible(false)}
                aria-label="Ẩn câu thoại"
                title="Ẩn câu thoại"
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="text-xs sm:text-[13px] font-medium leading-relaxed text-slate-100">
              {activeLine.text}
            </p>
            {/* Speech bubble pointer */}
            <div className="absolute -bottom-1.5 right-12 h-3 w-3 rotate-45 border-b border-r border-amber-300/55 bg-slate-950/92" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Cute Noel Boy Mascot */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        onClick={handleMascotClick}
        aria-label="Chạm vào Cậu Bạn Noel để xem câu thoại mới"
        title="Chạm vào Cậu Bạn Noel nha~ 🎅✨"
        className="pointer-events-auto group relative flex flex-col items-center focus:outline-none cursor-pointer"
      >
        <CuteNoelBoySvg
          mood={activeLine.mood}
          blinking={blinking}
          hopKey={hopKey}
        />
        {!bubbleVisible && (
          <span className="-mt-1.5 rounded-full border border-amber-300/50 bg-slate-950/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 shadow">
            Chạm mình~ ✨
          </span>
        )}
      </motion.button>
    </div>
  );
}
