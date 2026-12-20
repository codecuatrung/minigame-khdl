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
  title: "HUPH Winter Quest | Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học",
  description:
    "Web Minigame Giáng Sinh Trường Đại học Y tế Công cộng (HUPH) – Trả lời nhanh 10 câu hỏi vui theo ngành, mở khóa 3 mốc quà bí mật và nhận Mã QR đổi quà ngay!",
  icons: {
    icon: "/images/huph-logo.webp",
    apple: "/images/huph-logo.webp",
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
