import type { Metadata } from "next";
import Link from "next/link";
import { MAJORS } from "@database/seeds/majors";

interface SharePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstStr(val: string | string[] | undefined, fallback = ""): string {
  if (Array.isArray(val)) return val[0] ?? fallback;
  return val ?? fallback;
}

export async function generateMetadata({ searchParams }: SharePageProps): Promise<Metadata> {
  const sp = await searchParams;
  const name = firstStr(sp.name, "Bạn nhỏ HUPH").slice(0, 42);
  const majorSlug = firstStr(sp.major, "data-science");
  const score = firstStr(sp.score, "10");
  const total = firstStr(sp.total, "10");
  const time = firstStr(sp.time, "45");
  const tier = firstStr(sp.tier, "");
  const reward = firstStr(sp.reward, "");

  const major = MAJORS.find((m) => m.slug === majorSlug);
  const majorName = major?.name || "Đại học Y tế Công cộng";

  const ogParams = new URLSearchParams({
    name,
    major: majorSlug,
    score,
    total,
    time,
    ...(tier ? { tier } : {}),
    ...(reward ? { reward } : {}),
  });
  const ogUrl = `/api/og/card?${ogParams.toString()}`;

  const title = `🎄 ${name} đạt ${score}/${total} điểm tại HUPH Winter Quest 2026!`;
  const description = reward
    ? `Ngành ${majorName} • Mở khóa ${tier || "quà Noel"}: ${reward}. Bấm vào để chơi Minigame Giáng Sinh HUPH & rinh quà ngay!`
    : `Ngành ${majorName} • Hoàn thành thử thách Giáng Sinh HUPH! Bấm vào để chơi Minigame & rinh quà Noel ngay!`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function SharePage({ searchParams }: SharePageProps) {
  const sp = await searchParams;
  const name = firstStr(sp.name, "Bạn nhỏ HUPH").slice(0, 42);
  const majorSlug = firstStr(sp.major, "data-science");
  const score = Math.max(0, Math.min(20, Number(firstStr(sp.score, "10")) || 0));
  const total = Math.max(1, Math.min(20, Number(firstStr(sp.total, "10")) || 10));
  const time = Math.max(0, Math.min(3600, Number(firstStr(sp.time, "45")) || 0));
  const tier = firstStr(sp.tier, "");
  const reward = firstStr(sp.reward, "");

  const major = MAJORS.find((m) => m.slug === majorSlug);
  const majorName = major?.name || "Đại học Y tế Công cộng";

  const ogParams = new URLSearchParams({
    name,
    major: majorSlug,
    score: String(score),
    total: String(total),
    time: String(time),
    ...(tier ? { tier } : {}),
    ...(reward ? { reward } : {}),
  });

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#060D1C] px-4 py-10 text-center text-white">
      <div className="glass-card w-full max-w-2xl rounded-3xl border border-amber-400/50 bg-slate-950/85 p-5 sm:p-8 shadow-2xl">
        <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
          🎄 Thiệp Thành Tích HUPH Winter Quest 2026
        </p>
        <h1 className="font-serif mt-2 text-2xl sm:text-3xl font-bold text-white">
          {name} vừa đạt <span className="text-amber-300">{score}/{total}</span> điểm!
        </h1>
        <p className="mt-1 text-sm text-sky-300 font-semibold">
          Ngành {majorName} • Hoàn thành trong {time} giây
        </p>

        <div className="mt-5 overflow-hidden rounded-2xl border border-amber-300/40 bg-slate-900 shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/og/card?${ogParams.toString()}`}
            alt={`Thiệp Giáng Sinh HUPH của ${name}`}
            className="w-full h-auto"
          />
        </div>

        <p className="mt-5 text-sm text-slate-300 leading-relaxed">
          Bạn có dám thử sức vượt qua kỷ lục của <strong className="text-white">{name}</strong> để mở khóa{" "}
          <strong className="text-amber-300">3 mốc quà Noel bí mật</strong> tại gian hàng HUPH không?
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="cta-shimmer festive-cta inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-xl transition hover:brightness-110"
          >
            🎁 Vào Chơi Minigame Ngay
          </Link>
          <Link
            href="/gian-hang"
            className="festive-nav-btn inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-400/45 px-6 py-3.5 text-sm font-bold text-amber-200 hover:text-white"
          >
            🍪 Ghé Gian Hàng Bánh Noel
          </Link>
        </div>
      </div>
    </main>
  );
}
