import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://huphminigame.vercel.app"),
  title: "HUPH Winter Quest 2026 | Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học",
  description:
    "Minigame Giáng Sinh Trường Đại học Y tế Công cộng (HUPH) – Trả lời nhanh 10 câu hỏi vui theo ngành, mở khóa 3 mốc quà bí mật và xuất thiệp Giáng Sinh nhận Mã QR đổi quà ngay!",
  icons: {
    icon: "/images/huph-logo.webp",
    apple: "/images/huph-logo.webp",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "https://huphminigame.vercel.app",
    siteName: "HUPH Winter Quest 2026",
    title: "🎄 HUPH Winter Quest 2026 | Vui Giáng Sinh – Rinh Quà Xinh",
    description:
      "Thử thách 10 câu hỏi Giáng sinh theo 6 ngành học HUPH, mở 3 mốc quà bí mật (Sticker, Móc khóa, Bờm Noel Limit) và tải thiệp khoe thành tích!",
    images: [
      {
        url: "/images/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "HUPH Winter Quest 2026 – Vui Giáng Sinh Rinh Quà Xinh Cùng 6 Ngành Học HUPH",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "🎄 HUPH Winter Quest 2026 | Vui Giáng Sinh – Rinh Quà Xinh",
    description:
      "Thử thách 10 câu hỏi Giáng sinh cùng 6 ngành học Trường ĐH Y tế Công cộng (HUPH) & rinh quà Noel!",
    images: ["/images/og-cover.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${lora.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#0F172A] text-[#F8FAFC] font-sans antialiased selection:bg-sky-400/30 selection:text-sky-200">
        {children}
      </body>
    </html>
  );
}
