import type { Metadata } from "next";
import BoothStoreView from "@frontend/views/BoothStoreView";

export const metadata: Metadata = {
  title: "Gian Hàng Bánh Noel HUPH | Crinkle Tuyết & Cookie Chocochip Xanh – Đỏ",
  description:
    "Menu gian hàng bánh handmade Giáng Sinh HUPH: Bánh Quy Nứt Tuyết & Cookie Chocochip Mềm 2 vị Xanh Matcha – Đỏ Red Velvet. Mua bánh tặng lượt chơi Minigame rinh quà Noel!",
};

export default function GianHangPage() {
  return <BoothStoreView />;
}
