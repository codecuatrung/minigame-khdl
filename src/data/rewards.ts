export interface RewardTier {
  id: string;
  tierName: string;
  minScore: number;
  name: string;
  shortName: string;
  description: string;
  effectDesc: string;
  badgeTitle: string;
  emoji: string;
  defaultStock: number;
}

export const REWARD_TIERS: RewardTier[] = [
  {
    id: "R1",
    tierName: "Mốc 1: Bông Tuyết Vui Vẻ",
    minScore: 4,
    name: "Bộ 3 Sticker Giáng Sinh HUPH + Thiệp điện tử",
    shortName: "Bộ 3 Sticker",
    description:
      "Bộ 3 Sticker Giáng Sinh HUPH (chống nước, dán laptop/điện thoại) + Thiệp chúc mừng Giáng sinh điện tử có tên bạn.",
    effectDesc: "Hộp quà Mốc 1 bật mở, phát sáng xanh ngọc!",
    badgeTitle: "Bông Tuyết Vui Vẻ",
    emoji: "❄️",
    defaultStock: 300,
  },
  {
    id: "R2",
    tierName: "Mốc 2: Chuông Vàng HUPH",
    minScore: 6,
    name: "Móc khóa Mica thiết kế riêng theo ngành + Quà Mốc 1",
    shortName: "Móc khóa Ngành",
    description:
      "Móc khóa Mica/Acrylic thiết kế riêng theo ngành bạn chọn + Bộ 3 Sticker Giáng Sinh HUPH.",
    effectDesc: "Rung lắc hộp quà, bắn pháo giấy chúc mừng!",
    badgeTitle: "Chuông Vàng HUPH",
    emoji: "🔔",
    defaultStock: 180,
  },
  {
    id: "R3",
    tierName: "Mốc 3: Tuần Lộc Năng Động",
    minScore: 8,
    name: "Túi Tote Canvas Noel (hoặc Sổ tay) + Móc khóa ngành",
    shortName: "Túi Tote / Sổ tay",
    description:
      "Túi Tote vải Canvas HUPH Christmas Edition HOẶC Sổ tay lò xo Giáng sinh + Móc khóa ngành.",
    effectDesc: "Tuyết vàng rơi, chuông Jingle Bells vang lên!",
    badgeTitle: "Tuần Lộc Năng Động",
    emoji: "🦌",
    defaultStock: 80,
  },
  {
    id: "R4",
    tierName: "Mốc 4 (VIP): Ngôi Sao Bắc Cực",
    minScore: 10,
    name: "Bình giữ nhiệt / Gấu bông Noel HUPH + Móc khóa + Vé Lucky Draw",
    shortName: "Quà VIP + Lucky Draw",
    description:
      "Bình giữ nhiệt Giáng sinh / Gấu bông Noel đội mũ tốt nghiệp HUPH + Móc khóa ngành + Vé quay số Lucky Draw cuối sự kiện.",
    effectDesc: "Bùng nổ pháo hoa toàn màn hình & Danh hiệu Siêu Sao Giáng Sinh HUPH!",
    badgeTitle: "Siêu Sao Giáng Sinh HUPH",
    emoji: "🌟",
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
