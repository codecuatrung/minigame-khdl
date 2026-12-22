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
  { text: "Hihi nhột quá~ Chúc bạn mở được quà Mốc 3 siêu xịn nha! 🎀", mood: "excited" },
  { text: "Mũi đỏ của mình đang phát sáng báo hiệu bạn sắp gặp may đó! ✨", mood: "happy" },
  { text: "Giáng Sinh vui vẻ nha! Đừng quên rủ hội bạn cùng chơi nhé~ 🎄", mood: "happy" },
  { text: "Uống ly cacao ấm rồi làm vài chiếc bánh quy Noel nào~ 🍪", mood: "excited" },
  { text: "Bí mật nè: bấm chuông Noel trên thanh menu có mưa quà rơi đó! 🔔", mood: "excited" },
];

/** Bespoke Kawaii Chibi Reindeer SVG with animated blinking eyes, rosy cheeks & waving paw */
function CuteNoelMascotSvg({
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
      viewBox="0 0 120 124"
      className="h-20 w-20 sm:h-24 sm:w-24 select-none drop-shadow-[0_10px_18px_rgba(2,6,23,0.65)]"
      fill="none"
      aria-hidden="true"
      animate={
        mood === "excited"
          ? { y: [0, -7, 0, -3, 0], rotate: [0, -4, 4, -2, 0] }
          : { y: [0, -4, 0], rotate: [0, 1.5, 0, -1.5, 0] }
      }
      transition={
        mood === "excited"
          ? { duration: 0.65, ease: "easeOut" }
          : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
      }
    >
      <defs>
        <radialGradient id="mascotAura" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.32" />
          <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="furGrad" x1="60" y1="28" x2="60" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D99B66" />
          <stop offset="100%" stopColor="#B87442" />
        </linearGradient>
        <linearGradient id="hatRed" x1="35" y1="6" x2="88" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id="scarfRed" x1="32" y1="78" x2="88" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <radialGradient id="noseGlow" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </radialGradient>
      </defs>

      {/* Soft festive aura behind character */}
      <circle cx="60" cy="68" r="52" fill="url(#mascotAura)" />

      {/* Ground shadow */}
      <ellipse cx="60" cy="115" rx="28" ry="5.5" fill="#020617" fillOpacity="0.45" />

      {/* Cute Antlers */}
      <path
        d="M37 33C31 25 27 17 29 11M31 22C25 20 22 16 21 12M34 26C37 21 38 17 37 13"
        stroke="#7C4A26"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M83 33C89 25 93 17 91 11M89 22C95 20 98 16 99 12M86 26C83 21 82 17 83 13"
        stroke="#7C4A26"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Ears */}
      <ellipse cx="27" cy="49" rx="10" ry="6.5" transform="rotate(-24 27 49)" fill="#C68350" />
      <ellipse cx="28" cy="49.5" rx="5.5" ry="3.2" transform="rotate(-24 28 49.5)" fill="#FBCFE8" />
      <ellipse cx="93" cy="49" rx="10" ry="6.5" transform="rotate(24 93 49)" fill="#C68350" />
      <ellipse cx="92" cy="49.5" rx="5.5" ry="3.2" transform="rotate(24 92 49.5)" fill="#FBCFE8" />

      {/* Chubby Body */}
      <ellipse cx="60" cy="96" rx="24" ry="18" fill="url(#furGrad)" />
      {/* Cream Belly */}
      <ellipse cx="60" cy="98" rx="14.5" ry="12" fill="#FEF3C7" />

      {/* Tiny Feet */}
      <ellipse cx="47" cy="111" rx="7.5" ry="4.5" fill="#5C3419" />
      <ellipse cx="73" cy="111" rx="7.5" ry="4.5" fill="#5C3419" />

      {/* Left Arm */}
      <ellipse cx="37" cy="94" rx="6.5" ry="9" transform="rotate(24 37 94)" fill="#C68350" />
      <circle cx="34.5" cy="100" r="3.6" fill="#5C3419" />

      {/* Waving Right Arm */}
      <motion.g
        style={{ originX: "80px", originY: "89px" }}
        animate={
          mood === "excited"
            ? { rotate: [0, -24, 10, -20, 0] }
            : { rotate: [0, -10, 0, -6, 0] }
        }
        transition={{
          duration: mood === "excited" ? 0.65 : 2.8,
          repeat: mood === "excited" ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        <ellipse cx="85" cy="86" rx="6.5" ry="9.5" transform="rotate(-48 85 86)" fill="#C68350" />
        <circle cx="91" cy="81" r="3.6" fill="#5C3419" />
      </motion.g>

      {/* Cozy Red & Gold Knit Scarf */}
      <rect x="38" y="77" width="44" height="11" rx="5.5" fill="url(#scarfRed)" />
      <rect x="44" y="79" width="6" height="7" rx="2" fill="#FDE047" fillOpacity="0.85" />
      <rect x="57" y="79" width="6" height="7" rx="2" fill="#FDE047" fillOpacity="0.85" />
      <rect x="70" y="79" width="6" height="7" rx="2" fill="#FDE047" fillOpacity="0.85" />
      {/* Scarf tail */}
      <path d="M68 85H78L80 101C76 102.5 72 102.5 68 101L68 85Z" fill="#DC2626" />
      <rect x="69" y="95" width="10" height="2.6" rx="1" fill="#FDE047" />
      {/* Golden Bell on Scarf */}
      <circle cx="60" cy="89" r="4.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
      <circle cx="58.7" cy="87.6" r="1.2" fill="#FEF9C3" />

      {/* Big Cute Round Chibi Head */}
      <ellipse cx="60" cy="57" rx="31" ry="26" fill="url(#furGrad)" />
      {/* Soft cream muzzle */}
      <ellipse cx="60" cy="67" rx="16" ry="10.5" fill="#FEF3C7" />

      {/* Santa Hat */}
      <path
        d="M35 39C38 22 54 11 72 15C81 17 87 24 91 31C84 31 79 34 77 38H35Z"
        fill="url(#hatRed)"
      />
      {/* Hat white fluffy trim */}
      <rect x="31" y="34" width="54" height="10" rx="5" fill="#F8FAFC" />
      {/* Hat pom-pom */}
      <circle cx="92" cy="31" r="6.5" fill="#F8FAFC" />

      {/* Rosy Cheeks */}
      <ellipse cx="38" cy="64" rx="5.5" ry="3.4" fill="#FB7185" fillOpacity="0.6" />
      <ellipse cx="82" cy="64" rx="5.5" ry="3.4" fill="#FB7185" fillOpacity="0.6" />

      {/* Expressive Eyes */}
      {mood === "excited" || mood === "happy" ? (
        <>
          {/* Happy smiling ^ ^ eyes */}
          <path
            d="M42 56C44 51.5 49 51.5 51 56"
            stroke="#1E1B18"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M69 56C71 51.5 76 51.5 78 56"
            stroke="#1E1B18"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : blinking ? (
        <>
          {/* Natural blink */}
          <path
            d="M42 56H51"
            stroke="#1E1B18"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M69 56H78"
            stroke="#1E1B18"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          {/* Big sparkling chibi eyes */}
          <circle cx="46.5" cy="55.5" r="5" fill="#1E1B18" />
          <circle cx="44.8" cy="53.6" r="2" fill="#FFFFFF" />
          <circle cx="48.5" cy="57.2" r="1" fill="#FFFFFF" />

          <circle cx="73.5" cy="55.5" r="5" fill="#1E1B18" />
          <circle cx="71.8" cy="53.6" r="2" fill="#FFFFFF" />
          <circle cx="75.5" cy="57.2" r="1" fill="#FFFFFF" />
        </>
      )}

      {/* Glowing Red Rudolph Nose */}
      <circle cx="60" cy="63" r="5.5" fill="url(#noseGlow)" />
      <circle cx="58.2" cy="61.2" r="1.7" fill="#FFFFFF" fillOpacity="0.85" />

      {/* Cute Cat-like Smile */}
      {mood === "excited" ? (
        <path
          d="M54.5 69.5C56.5 73.5 63.5 73.5 65.5 69.5Z"
          fill="#F43F5E"
          stroke="#5C3419"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M54 69.5C56 72 58.5 72 60 70C61.5 72 64 72 66 69.5"
          stroke="#5C3419"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Floating Mini Sparkles */}
      <motion.g
        animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          d="M18 32L19.5 35.5L23 37L19.5 38.5L18 42L16.5 38.5L13 37L16.5 35.5L18 32Z"
          fill="#FDE047"
        />
        <path
          d="M104 42L105 44.5L107.5 45.5L105 46.5L104 49L103 46.5L100.5 45.5L103 44.5L104 42Z"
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
    <div className="pointer-events-none fixed bottom-4 right-3 z-40 flex flex-col items-end sm:bottom-5 sm:right-5">
      {/* Cute Speech Bubble */}
      <AnimatePresence mode="wait">
        {bubbleVisible && (
          <motion.div
            key={activeLine.text}
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="pointer-events-auto relative mb-2 max-w-[235px] sm:max-w-[265px] rounded-2xl border border-amber-300/55 bg-slate-950/92 px-3.5 py-2.5 text-left shadow-[0_10px_30px_rgba(2,6,23,0.65),0_0_20px_rgba(251,191,36,0.18)] backdrop-blur-md"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                🦌 Bé Lộc Noel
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
            <p className="text-[11.5px] sm:text-xs font-medium leading-relaxed text-slate-100">
              {activeLine.text}
            </p>
            {/* Speech bubble pointer */}
            <div className="absolute -bottom-1.5 right-8 h-3 w-3 rotate-45 border-b border-r border-amber-300/55 bg-slate-950/92" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Cute Mascot Character */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={handleMascotClick}
        aria-label="Chạm vào Bé Lộc Noel để xem câu thoại mới"
        title="Chạm vào Bé Lộc Noel nha~ 🦌✨"
        className="pointer-events-auto group relative flex flex-col items-center focus:outline-none cursor-pointer"
      >
        <CuteNoelMascotSvg
          mood={activeLine.mood}
          blinking={blinking}
          hopKey={hopKey}
        />
        {!bubbleVisible && (
          <span className=" -mt-1.5 rounded-full border border-amber-300/50 bg-slate-950/90 px-2 py-0.5 text-[10px] font-bold text-amber-200 shadow">
            Chạm mình~ ✨
          </span>
        )}
      </motion.button>
    </div>
  );
}
