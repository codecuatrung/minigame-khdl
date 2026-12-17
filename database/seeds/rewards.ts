export interface RewardTier {
  id: string;
  tierName: string;
  minScore: number;
  name: string;
  shortName: string;
  description: string;
  emoji: string;
  defaultStock: number;
}

export const REWARD_TIERS: RewardTier[] = [
  {
    id: "R1",
    tierName: "Mốc 1",
    minScore: 1,
    name: "Sticker",
    shortName: "Sticker",
    description: "Một chiếc sticker để lưu lại kỷ niệm Giáng sinh cùng HUPH.",
    emoji: "❄️",
    defaultStock: 180,
  },
  {
    id: "R2",
    tierName: "Mốc 2",
    minScore: 5,
    name: "Móc khoá",
    shortName: "Móc khoá",
    description: "Móc khoá Giáng sinh để gắn vào balô hoặc chùm chìa khoá của bạn.",
    emoji: "🔑",
    defaultStock: 300,
  },
  {
    id: "R3",
    tierName: "Mốc 3",
    minScore: 8,
    name: "Bờm Giáng sinh phiên bản giới hạn",
    shortName: "Bờm",
    description: "Bạn đã chinh phục mốc cao nhất! Hãy mang mã QR tới gian hàng khi chơi xong.",
    emoji: "🦌",
    defaultStock: 30,
  },
];

export function getUnlockedRewards(score: number): RewardTier[] {
  return REWARD_TIERS.filter((r) => score >= r.minScore);
}

export function getHighestReward(score: number): RewardTier | null {
  const unlocked = getUnlockedRewards(score);
  return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
}
