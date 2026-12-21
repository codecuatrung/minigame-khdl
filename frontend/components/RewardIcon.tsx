"use client";

import React from "react";

const REWARD_IMAGE_MAP: Record<string, { src: string; alt: string }> = {
  R1: {
    src: "/images/reward-sticker.jpg",
    alt: "Sticker Giáng sinh HUPH",
  },
  R2: {
    src: "/images/reward-keychain.jpg",
    alt: "Móc khoá Giáng sinh HUPH",
  },
  R3: {
    src: "/images/reward-headband.jpg",
    alt: "Bờm Giáng sinh phiên bản giới hạn",
  },
  combo: {
    src: "/images/reward-combo.jpg",
    alt: "Combo Móc khoá + Sticker Giáng sinh",
  },
  stamp: {
    src: "/images/reward-stamp.jpg",
    alt: "Con dấu đã tham gia trò chơi của Ban tổ chức",
  },
};

/**
 * Renders the Nano Banana 3D Christmas reward sticker for R1, R2, R3, Combo, and BTC Stamp.
 * Falls back to the reward's text emoji for any custom rewards added by Admin.
 */
export function RewardStickerIcon({
  rewardId,
  kind,
  emoji,
  size = "md",
}: {
  rewardId?: string | null;
  kind?: "exact" | "combo" | "downgrade" | "stamp" | null;
  emoji: string;
  size?: "sm" | "md" | "lg";
}) {
  const assetKey =
    kind === "combo"
      ? "combo"
      : kind === "stamp"
      ? "stamp"
      : rewardId && REWARD_IMAGE_MAP[rewardId]
      ? rewardId
      : null;

  if (assetKey) {
    const meta = REWARD_IMAGE_MAP[assetKey];
    const dim =
      size === "lg"
        ? "h-20 w-20 rounded-2xl"
        : size === "sm"
        ? "h-6 w-6 rounded-lg"
        : "h-10 w-10 rounded-xl";
    return (
      <img
        src={meta.src}
        alt={meta.alt}
        className={`${dim} inline-block shrink-0 object-cover ring-1 ring-amber-300/35 shadow-[0_0_14px_rgba(251,191,36,0.28)]`}
        loading="lazy"
      />
    );
  }

  const textDim =
    size === "lg"
      ? "text-5xl leading-none"
      : size === "sm"
      ? "text-sm sm:text-base leading-none"
      : "text-xl leading-none";
  return <span className={textDim}>{emoji}</span>;
}
