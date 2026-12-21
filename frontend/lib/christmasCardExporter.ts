// High-resolution client-side Christmas Greeting & Achievement Card exporter (4:5 Feed & 9:16 Story)
// Uses local 3D WebP assets + HTML5 Canvas so it works reliably on mobile & desktop without CORS issues.

import type { MajorConfig } from "@database/seeds/majors";

export type ShareCardFormat = "feed" | "story";

export interface ShareCardInput {
  playerName: string;
  majorSlug: string;
  major: MajorConfig | null;
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  highestReward: {
    tier_name: string;
    name: string;
    short_name: string;
    emoji: string;
  } | null;
  unlockedCount: number;
  tierCount: number;
  format: ShareCardFormat;
}

const MAJOR_IMAGE_MAP: Record<string, string> = {
  "data-science": "/images/major-data-science-v2.jpg",
  nutrition: "/images/major-nutrition-v2.jpg",
  "medical-lab": "/images/major-medical-lab-v2.jpg",
  rehab: "/images/major-rehab-v2.jpg",
  "public-health": "/images/major-public-health.webp",
  "social-work": "/images/major-social-work-v2.jpg",
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = (w - drawW) / 2;
  const dy = (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 0.9
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.28, cy - r * 0.28);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx + r * 0.28, cy + r * 0.28);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.28, cy + r * 0.28);
  ctx.lineTo(cx - r, cy);
  ctx.lineTo(cx - r * 0.28, cy - r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCornerGarland(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: boolean,
  withBells: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  if (flipX) ctx.scale(-1, 1);

  // Pine leaves spray
  const leaves: Array<[number, number, number, number, number, string]> = [
    [16, 18, 42, 14, -0.35, "#15803D"],
    [34, 10, 38, 13, -0.05, "#16A34A"],
    [10, 38, 36, 13, 1.15, "#16A34A"],
    [24, 28, 34, 12, 0.45, "#14532D"],
  ];
  for (const [lx, ly, rx, ry, rot, fill] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "rgba(134, 239, 172, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Glossy red holly berries
  const berries: Array<[number, number, number]> = [
    [18, 22, 8],
    [30, 17, 7],
    [15, 34, 6.5],
  ];
  for (const [bx, by, br] of berries) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = "#DC2626";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#FECACA";
    ctx.fill();
  }

  // Golden jingle bell + crimson bow on top-right
  if (withBells) {
    const drawBell = (bx: number, by: number, angle: number, s: number) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.scale(s, s);
      const bellGrad = ctx.createLinearGradient(-18, 0, 18, 36);
      bellGrad.addColorStop(0, "#FEF9C3");
      bellGrad.addColorStop(0.45, "#FBBF24");
      bellGrad.addColorStop(1, "#B45309");
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-15, 3, -18, 18, -22, 30);
      ctx.lineTo(22, 30);
      ctx.bezierCurveTo(18, 18, 15, 3, 0, 0);
      ctx.closePath();
      ctx.fillStyle = bellGrad;
      ctx.fill();
      ctx.strokeStyle = "#FEF08A";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 33, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FDE047";
      ctx.fill();
      ctx.restore();
    };

    drawBell(30, 34, 0.22, 0.95);
    drawBell(48, 38, -0.28, 0.82);

    // Crimson ribbon bow
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.ellipse(26, 28, 15, 8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(50, 28, 15, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(38, 29, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#EF4444";
    ctx.fill();
  }

  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function getChristmasTitle(score: number): string {
  if (score === 10) return "HUYỀN THOẠI GIÁNG SINH HUPH";
  if (score >= 9) return "SIÊU SAO MÙA ĐÔNG HUPH";
  if (score >= 6) return "CHIẾN BINH NOEL XUẤT SẮC";
  if (score >= 3) return "NGƯỜI BẠN GIÁNG SINH HUPH";
  return "GỬI TRAO HƠI ẤM GIÁNG SINH";
}

/**
 * Render a crisp 1080x1350 (Feed) or 1080x1920 (Story) Christmas greeting & achievement PNG
 * Intentionally excludes student_id and secret QR redemption code for safe social media sharing.
 */
export async function renderChristmasShareCardDataUrl(
  input: ShareCardInput
): Promise<string> {
  const isStory = input.format === "story";
  const W = 1080;
  const H = isStory ? 1920 : 1350;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không hỗ trợ xuất ảnh Canvas.");
  }

  const accent = input.major?.theme.primary || "#38BDF8";
  const majorImgSrc =
    MAJOR_IMAGE_MAP[input.majorSlug] || "/images/major-data-science.webp?v=2";

  // Preload local 3D WebP assets in parallel
  const [bgImg, heroBannerImg, majorImg, fireplaceImg, sleighImg] =
    await Promise.all([
      loadImage("/images/winter-wonderland-bg.webp"),
      loadImage("/images/hero-title-python.webp?v=emerald"),
      loadImage(majorImgSrc),
      loadImage("/images/cozy-fireplace.webp"),
      loadImage("/images/santa-sleigh.webp"),
    ]);

  // 1. Background: Winter Wonderland + dark aurora veil
  if (bgImg) {
    drawImageCover(ctx, bgImg, W, H);
    const veil = ctx.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, "rgba(6, 13, 28, 0.72)");
    veil.addColorStop(0.5, "rgba(8, 17, 36, 0.68)");
    veil.addColorStop(1, "rgba(6, 13, 28, 0.88)");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#09152B");
    grad.addColorStop(0.55, "#0B1E3B");
    grad.addColorStop(1, "#060D1C");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Soft aurora spotlight behind centerpiece
  const aurora = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 560);
  aurora.addColorStop(0, `${accent}35`);
  aurora.addColorStop(0.55, "rgba(251, 191, 36, 0.12)");
  aurora.addColorStop(1, "rgba(6, 13, 28, 0)");
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, W, H);

  // Twinkling stars & gentle snow dots
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 173 + 47) % (W - 80)) + 40;
    const sy = ((i * 293 + 31) % (H - 80)) + 40;
    const sr = 2 + (i % 4);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? "rgba(254, 240, 138, 0.55)" : "rgba(224, 242, 254, 0.45)";
    ctx.fill();
  }
  drawFourPointStar(ctx, 135, 220, 16, "#FEF08A", 0.85);
  drawFourPointStar(ctx, W - 140, 260, 14, "#BAE6FD", 0.85);
  drawFourPointStar(ctx, 155, H - 260, 15, "#BAE6FD", 0.75);
  drawFourPointStar(ctx, W - 155, H - 240, 18, "#FEF08A", 0.85);

  // Subtle flying Santa sleigh near upper-left sky on Story format
  if (sleighImg && isStory) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.drawImage(sleighImg, 72, 132, 240, 135);
    ctx.restore();
  }

  // 2. Main Frosted Glass Card Panel
  const padX = 56;
  const padY = isStory ? 92 : 54;
  const cardW = W - padX * 2;
  const cardH = H - padY * 2;

  ctx.save();
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 44);
  const panelGrad = ctx.createLinearGradient(0, padY, 0, padY + cardH);
  panelGrad.addColorStop(0, "rgba(13, 25, 48, 0.76)");
  panelGrad.addColorStop(0.55, "rgba(10, 20, 40, 0.82)");
  panelGrad.addColorStop(1, "rgba(15, 23, 42, 0.9)");
  ctx.fillStyle = panelGrad;
  ctx.fill();

  // Outer golden border
  const borderGrad = ctx.createLinearGradient(padX, padY, padX + cardW, padY + cardH);
  borderGrad.addColorStop(0, "#FDE047");
  borderGrad.addColorStop(0.5, accent);
  borderGrad.addColorStop(1, "#F59E0B");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner delicate filigree border
  drawRoundedRect(ctx, padX + 16, padY + 16, cardW - 32, cardH - 32, 34);
  ctx.strokeStyle = "rgba(254, 243, 199, 0.28)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Ornate pine-vine & golden bells corner garlands
  drawCornerGarland(ctx, padX + 12, padY + 12, false, false);
  drawCornerGarland(ctx, padX + cardW - 12, padY + 12, true, true);

  // 3. Top Header Badge
  let y = isStory ? padY + 95 : padY + 68;
  ctx.textAlign = "center";

  ctx.fillStyle = "#7DD3FC";
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("TRƯỜNG ĐẠI HỌC Y TẾ CÔNG CỘNG (HUPH)", W / 2, y);

  // 4. 3D Emerald Python Title Banner
  y += 22;
  if (heroBannerImg) {
    const bannerW = isStory ? 760 : 660;
    const bannerH = (heroBannerImg.naturalHeight / heroBannerImg.naturalWidth) * bannerW;
    ctx.drawImage(heroBannerImg, (W - bannerW) / 2, y, bannerW, bannerH);
    y += bannerH + (isStory ? 28 : 14);
  } else {
    y += 66;
    ctx.fillStyle = "#FDE047";
    ctx.font = '900 54px Georgia, "Times New Roman", serif';
    ctx.fillText("HUPH WINTER QUEST 2026", W / 2, y);
    y += 46;
  }

  // 5. Title Ribbon Pill
  const titleText = `✦  ${getChristmasTitle(input.score)}  ✦`;
  ctx.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif';
  const pillW = Math.min(cardW - 120, ctx.measureText(titleText).width + 72);
  const pillH = 50;
  drawRoundedRect(ctx, (W - pillW) / 2, y, pillW, pillH, 25);
  ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FDE68A";
  ctx.fillText(titleText, W / 2, y + 33);
  y += pillH + (isStory ? 54 : 34);

  // 6. Centerpiece: 3D Major Icon Medallion + Score Medal side-by-side
  const centerY = y + 112;
  const leftX = W / 2 - 175;
  const rightX = W / 2 + 175;

  // Left: Major 3D Icon Medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(leftX, centerY, 108, 0, Math.PI * 2);
  const iconBg = ctx.createRadialGradient(leftX - 24, centerY - 24, 10, leftX, centerY, 110);
  iconBg.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  iconBg.addColorStop(0.7, "rgba(15, 23, 42, 0.88)");
  iconBg.addColorStop(1, "rgba(9, 17, 34, 0.96)");
  ctx.fillStyle = iconBg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  if (majorImg) {
    ctx.drawImage(majorImg, leftX - 78, centerY - 78, 156, 156);
  }
  ctx.restore();

  // Right: Score Medal
  ctx.save();
  ctx.beginPath();
  ctx.arc(rightX, centerY, 108, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(9, 17, 34, 0.92)";
  ctx.fill();
  const ringColor = input.score >= 9 ? "#FBBF24" : input.score >= 3 ? "#10B981" : "#64748B";
  ctx.lineWidth = 7;
  ctx.strokeStyle = ringColor;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '900 78px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${input.score}/${input.totalQuestions}`, rightX, centerY + 18);

  ctx.fillStyle = "#CBD5E1";
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`ĐIỂM • ${input.durationSeconds} GIÂY`, rightX, centerY + 56);
  ctx.restore();

  y = centerY + 148 + (isStory ? 26 : 6);

  // 7. Player Name & Major Name
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 54px Georgia, "Times New Roman", serif';
  ctx.fillText(input.playerName, W / 2, y);
  y += 46;

  ctx.fillStyle = accent;
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Ngành: ${input.major?.name || input.majorSlug}`,
    W / 2,
    y
  );
  y += isStory ? 56 : 36;

  // 8. Reward Achievement Banner
  const boxW = cardW - 112;
  const boxH = isStory ? 168 : 138;
  const boxX = (W - boxW) / 2;

  drawRoundedRect(ctx, boxX, y, boxW, boxH, 28);
  const rewardGrad = ctx.createLinearGradient(boxX, y, boxX + boxW, y + boxH);
  rewardGrad.addColorStop(0, "rgba(185, 28, 28, 0.28)");
  rewardGrad.addColorStop(0.5, "rgba(30, 41, 59, 0.85)");
  rewardGrad.addColorStop(1, "rgba(6, 95, 70, 0.3)");
  ctx.fillStyle = rewardGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#FDE047";
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    input.highestReward
      ? `🎁 ĐÃ MỞ KHÓA ${input.highestReward.tier_name.toUpperCase()} (${input.unlockedCount}/${input.tierCount} MỐC)`
      : "🎄 HOÀN THÀNH THỬ THÁCH GIÁNG SINH HUPH",
    W / 2,
    y + (isStory ? 62 : 52)
  );

  ctx.fillStyle = "#F8FAFC";
  ctx.font = '700 32px Georgia, "Times New Roman", serif';
  ctx.fillText(
    input.highestReward
      ? `${input.highestReward.emoji} ${input.highestReward.name}`
      : "Chúc bạn mùa Noel ấm áp & rực rỡ niềm vui!",
    W / 2,
    y + (isStory ? 118 : 102)
  );

  y += boxH + (isStory ? 64 : 38);

  // 9. Personalized Christmas Greeting Quote
  const greeting = `“Chúc ${input.playerName} một mùa Giáng sinh an lành, rực rỡ niềm vui và thật nhiều kỷ niệm đẹp cùng Đại học Y tế Công cộng!”`;
  ctx.fillStyle = "#E2E8F0";
  ctx.font = 'italic 600 26px Georgia, "Times New Roman", serif';
  const greetingLines = wrapText(ctx, greeting, cardW - 148);
  for (const line of greetingLines) {
    ctx.fillText(line, W / 2, y);
    y += 38;
  }

  // 10. Cozy Fireplace mini emblem + Invite CTA Footer
  const footerY = padY + cardH - (isStory ? 92 : 66);
  if (fireplaceImg) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    const fpSize = isStory ? 128 : 96;
    ctx.drawImage(fireplaceImg, padX + 36, footerY - fpSize + 36, fpSize, fpSize);
    ctx.restore();
  }

  // Divider line above footer
  ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 120, footerY - 38);
  ctx.lineTo(padX + cardW - 120, footerY - 38);
  ctx.stroke();

  ctx.fillStyle = "#FDE68A";
  ctx.font = '800 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("✨ Thử sức cùng mình tại: huphminigame.vercel.app ✨", W / 2, footerY);

  ctx.fillStyle = "#94A3B8";
  ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    "Merry Christmas 2026 • #HUPHWinterQuest #HUPH",
    W / 2,
    footerY + 36
  );

  return canvas.toDataURL("image/png");
}

export function slugifyCardFilename(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32) || "HUPH";
}
