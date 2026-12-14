export interface MajorConfig {
  slug: string;
  name: string;
  englishName: string;
  shortName: string;
  tagline: string;
  description: string;
  icon: string;
  keychainDesc: string;
  featured?: boolean;
  theme: {
    bgFrom: string;
    bgVia: string;
    bgTo: string;
    primary: string;
    accent: string;
    glow: string;
    badgeBg: string;
    badgeText: string;
    border: string;
    snowType: "cyber" | "classic" | "gold";
  };
}

export const MAJORS: MajorConfig[] = [
  {
    slug: "data-science",
    name: "Khoa học dữ liệu",
    englishName: "Data Science",
    shortName: "KHDL",
    tagline: "Cyber-Christmas & Data Wonderland",
    description:
      "Giải mã dữ liệu đêm Giáng sinh cùng AI, Big Data và cây thông biểu đồ phát sáng!",
    icon: "BarChart3",
    keychainDesc: "Móc khóa Cây thông biểu đồ dữ liệu phát sáng Cyan",
    featured: true,
    theme: {
      bgFrom: "#0F172A",
      bgVia: "#0B1E3B",
      bgTo: "#111827",
      primary: "#38BDF8",
      accent: "#DC2626",
      glow: "rgba(56, 189, 248, 0.35)",
      badgeBg: "rgba(56, 189, 248, 0.15)",
      badgeText: "#38BDF8",
      border: "rgba(56, 189, 248, 0.45)",
      snowType: "cyber",
    },
  },
  {
    slug: "nutrition",
    name: "Dinh dưỡng",
    englishName: "Nutrition",
    shortName: "Dinh dưỡng",
    tagline: "Ấm Áp Tiệc Noel – Sống Khỏe Mỗi Ngày",
    description:
      "Khám phá bàn tiệc Giáng sinh thơm lừng bánh quy gừng, gà tây nướng và bí kíp ăn khỏe!",
    icon: "Apple",
    keychainDesc: "Móc khóa Bánh quy gừng & Trà ấm Giáng sinh",
    theme: {
      bgFrom: "#1C120C",
      bgVia: "#2E190F",
      bgTo: "#18100C",
      primary: "#F59E0B",
      accent: "#EF4444",
      glow: "rgba(245, 158, 11, 0.3)",
      badgeBg: "rgba(245, 158, 11, 0.16)",
      badgeText: "#FBBF24",
      border: "rgba(245, 158, 11, 0.4)",
      snowType: "classic",
    },
  },
  {
    slug: "medical-lab",
    name: "Kỹ thuật xét nghiệm y học",
    englishName: "Medical Lab",
    shortName: "Xét nghiệm",
    tagline: "Phòng Lab Bông Tuyết – Chuẩn Từng Milimet",
    description:
      "Bước vào phòng xét nghiệm mùa đông cùng kính hiển vi, áo blouse trắng và ống nghiệm tuyết!",
    icon: "Microscope",
    keychainDesc: "Móc khóa Ống nghiệm bông tuyết lấp lánh",
    theme: {
      bgFrom: "#071B21",
      bgVia: "#0B2C34",
      bgTo: "#0A1722",
      primary: "#2DD4BF",
      accent: "#38BDF8",
      glow: "rgba(45, 212, 191, 0.3)",
      badgeBg: "rgba(45, 212, 191, 0.15)",
      badgeText: "#5EEAD4",
      border: "rgba(45, 212, 191, 0.4)",
      snowType: "classic",
    },
  },
  {
    slug: "rehab",
    name: "Kỹ thuật phục hồi chức năng",
    englishName: "Rehabilitation",
    shortName: "PHCN",
    tagline: "Tuần Lộc Năng Động – Khỏe Xương Khớp Mùa Đông",
    description:
      "Chăm sóc cột sống, giữ dáng dẻo dai để dạo phố Giáng sinh cả tối vẫn nhẹ tênh!",
    icon: "Activity",
    keychainDesc: "Móc khóa Tuần lộc năng động HUPH",
    theme: {
      bgFrom: "#0E1D1B",
      bgVia: "#132E28",
      bgTo: "#0D1724",
      primary: "#34D399",
      accent: "#FBBF24",
      glow: "rgba(52, 211, 153, 0.3)",
      badgeBg: "rgba(52, 211, 153, 0.15)",
      badgeText: "#6EE7B7",
      border: "rgba(52, 211, 153, 0.4)",
      snowType: "classic",
    },
  },
  {
    slug: "public-health",
    name: "Y tế công cộng",
    englishName: "Public Health",
    shortName: "YTCC",
    tagline: "Giáng Sinh An Lành – Cộng Đồng Khỏe Mạnh",
    description:
      "Lan tỏa thông điệp phòng bệnh, giữ gìn sức khỏe và môi trường xanh sạch mùa lễ hội!",
    icon: "ShieldCheck",
    keychainDesc: "Móc khóa Khiên xanh & Chuông vàng HUPH",
    theme: {
      bgFrom: "#1E0E14",
      bgVia: "#2E1019",
      bgTo: "#131726",
      primary: "#F87171",
      accent: "#10B981",
      glow: "rgba(248, 113, 113, 0.3)",
      badgeBg: "rgba(248, 113, 113, 0.16)",
      badgeText: "#FCA5A5",
      border: "rgba(248, 113, 113, 0.4)",
      snowType: "classic",
    },
  },
  {
    slug: "social-work",
    name: "Công tác xã hội",
    englishName: "Social Work",
    shortName: "CTXH",
    tagline: "Sẻ Chia Yêu Thương – Ấm Áp Mùa Đông",
    description:
      "Cùng lan tỏa yêu thương, lắng nghe thấu cảm và mang hơi ấm Noel đến mọi người!",
    icon: "HeartHandshake",
    keychainDesc: "Móc khóa Trái tim ấm áp & Mũ Noel",
    theme: {
      bgFrom: "#1C1026",
      bgVia: "#2C1438",
      bgTo: "#151226",
      primary: "#F472B6",
      accent: "#FBBF24",
      glow: "rgba(244, 114, 182, 0.3)",
      badgeBg: "rgba(244, 114, 182, 0.15)",
      badgeText: "#F9A8D4",
      border: "rgba(244, 114, 182, 0.4)",
      snowType: "classic",
    },
  },
];

export function getMajorBySlug(slug: string): MajorConfig | undefined {
  return MAJORS.find((m) => m.slug === slug);
}
