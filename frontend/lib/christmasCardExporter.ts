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
  "data-science": "/images/major-data-science.webp?v=2",
  nutrition: "/images/major-nutrition.webp",
  "medical-lab": "/images/major-medical-lab.webp",
  rehab: "/images/major-rehab.webp",
  "public-health": "/images/major-public-health.webp",
  "social-work": "/images/major-social-work.webp",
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
  ctx.lineTo(cx + r * 0.26, cy - r * 0.26);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx + r * 0.26, cy + r * 0.26);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.26, cy + r * 0.26);
  ctx.lineTo(cx - r, cy);
  ctx.lineTo(cx - r * 0.26, cy - r * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  alpha = 0.38
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
  ctx.lineWidth = Math.max(1.2, r * 0.11);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    // tiny side branches
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(-r * 0.24, -r * 0.78);
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBokehOrbs(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const orbs: Array<[number, number, number, string, number]> = [
    [130, 210, 120, "#FDE047", 0.14],
    [W - 120, 320, 145, "#F43F5E", 0.13],
    [110, H * 0.62, 130, "#38BDF8", 0.12],
    [W - 110, H * 0.74, 150, "#FBBF24", 0.15],
    [W * 0.3, H - 140, 110, "#10B981", 0.13],
    [W * 0.78, 170, 90, "#FEF08A", 0.16],
  ];
  for (const [ox, oy, or, color, alpha] of orbs) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, or);
    g.addColorStop(0, color);
    g.addColorStop(0.55, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFairyLightsArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  yTop: number,
  sag: number
) {
  ctx.save();
  // Wire
  ctx.beginPath();
  ctx.moveTo(x1, yTop);
  ctx.quadraticCurveTo((x1 + x2) / 2, yTop + sag, x2, yTop);
  ctx.strokeStyle = "rgba(253, 224, 71, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const colors = ["#FDE047", "#F43F5E", "#34D399", "#38BDF8", "#FBBF24"];
  const count = 13;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const by = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop + sag) + t * t * yTop;
    const color = colors[i % colors.length];

    // Outer glow halo
    const glow = ctx.createRadialGradient(bx, by + 6, 2, bx, by + 6, 26);
    glow.addColorStop(0, color);
    glow.addColorStop(0.4, `${color}66`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 26, 0, Math.PI * 2);
    ctx.fill();

    // Bulb
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(bx, by + 7, 5.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Specular highlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(bx - 1.5, by + 4.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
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

  const leaves: Array<[number, number, number, number, number, string]> = [
    [16, 18, 44, 14, -0.35, "#15803D"],
    [36, 10, 40, 13, -0.05, "#16A34A"],
    [10, 40, 38, 13, 1.15, "#16A34A"],
    [25, 29, 34, 12, 0.45, "#14532D"],
  ];
  for (const [lx, ly, rx, ry, rot, fill] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "rgba(134, 239, 172, 0.5)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  const berries: Array<[number, number, number]> = [
    [18, 22, 8],
    [31, 17, 7],
    [15, 35, 6.5],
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

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontTemplate: (size: number) => string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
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

  // Preload local WebP assets in parallel
  const [bgImg, heroBannerImg, majorImg, mascotImg, sleighImg] =
    await Promise.all([
      loadImage("/images/winter-wonderland-bg.webp"),
      loadImage("/images/hero-title-python.webp?v=emerald"),
      loadImage(majorImgSrc),
      loadImage("/images/mascot-noel-boy.webp?v=4"),
      loadImage("/images/santa-sleigh.webp"),
    ]);

  // 1. Rich Winter-Velvet Background + Aurora + Bokeh
  if (bgImg) {
    drawImageCover(ctx, bgImg, W, H);
    const veil = ctx.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, "rgba(7, 15, 34, 0.72)");
    veil.addColorStop(0.45, "rgba(10, 21, 46, 0.68)");
    veil.addColorStop(0.8, "rgba(22, 12, 32, 0.78)");
    veil.addColorStop(1, "rgba(6, 13, 28, 0.92)");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#09152B");
    grad.addColorStop(0.5, "#0E2244");
    grad.addColorStop(1, "#060D1C");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Warm bokeh lights + central spotlight
  drawBokehOrbs(ctx, W, H);
  const aurora = ctx.createRadialGradient(W / 2, H * 0.4, 30, W / 2, H * 0.4, 580);
  aurora.addColorStop(0, `${accent}3A`);
  aurora.addColorStop(0.5, "rgba(251, 191, 36, 0.14)");
  aurora.addColorStop(1, "rgba(6, 13, 28, 0)");
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, W, H);

  // Delicate snow dots & geometric snowflakes
  for (let i = 0; i < 72; i++) {
    const sx = ((i * 173 + 47) % (W - 60)) + 30;
    const sy = ((i * 293 + 31) % (H - 60)) + 30;
    const sr = 1.8 + (i % 4);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? "rgba(254, 240, 138, 0.58)" : "rgba(224, 242, 254, 0.48)";
    ctx.fill();
  }
  drawSnowflake(ctx, 118, 260, 26, 0.34);
  drawSnowflake(ctx, W - 118, 340, 30, 0.32);
  drawSnowflake(ctx, 128, H - 310, 28, 0.28);
  drawSnowflake(ctx, W - 132, H - 410, 22, 0.3);
  drawFourPointStar(ctx, 150, 200, 15, "#FEF08A", 0.9);
  drawFourPointStar(ctx, W - 148, 245, 14, "#BAE6FD", 0.85);
  drawFourPointStar(ctx, 140, H - 220, 14, "#BAE6FD", 0.8);

  if (sleighImg && isStory) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.drawImage(sleighImg, 74, 132, 230, 128);
    ctx.restore();
  }

  // 2. Luxury Frosted Glass Card Panel with Double Gold-Foil Border
  const padX = 52;
  const padY = isStory ? 86 : 48;
  const cardW = W - padX * 2;
  const cardH = H - padY * 2;

  ctx.save();
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 46);
  const panelGrad = ctx.createLinearGradient(0, padY, 0, padY + cardH);
  panelGrad.addColorStop(0, "rgba(12, 25, 52, 0.78)");
  panelGrad.addColorStop(0.52, "rgba(10, 19, 40, 0.84)");
  panelGrad.addColorStop(1, "rgba(15, 23, 42, 0.92)");
  ctx.fillStyle = panelGrad;
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(padX, padY, padX + cardW, padY + cardH);
  borderGrad.addColorStop(0, "#FEF08A");
  borderGrad.addColorStop(0.35, "#F59E0B");
  borderGrad.addColorStop(0.68, accent);
  borderGrad.addColorStop(1, "#FDE047");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Inner golden filigree border
  drawRoundedRect(ctx, padX + 16, padY + 16, cardW - 32, cardH - 32, 34);
  ctx.strokeStyle = "rgba(254, 243, 199, 0.28)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Draped glowing fairy lights inside top of card
  drawFairyLightsArc(ctx, padX + 74, padX + cardW - 74, padY + 18, isStory ? 66 : 52);

  // Corner pine garlands & golden bells
  drawCornerGarland(ctx, padX + 10, padY + 10, false, false);
  drawCornerGarland(ctx, padX + cardW - 10, padY + 10, true, true);

  // 3. Top Header Crest
  let y = isStory ? padY + 122 : padY + 94;
  ctx.textAlign = "center";

  ctx.fillStyle = "#FDE68A";
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("✦  MERRY CHRISTMAS 2026  ✦", W / 2, y);
  y += 30;

  ctx.fillStyle = "#7DD3FC";
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("TRƯỜNG ĐẠI HỌC Y TẾ CÔNG CỘNG (HUPH)", W / 2, y);

  // 4. 3D Emerald Title Banner
  y += 16;
  if (heroBannerImg) {
    const bannerW = isStory ? 740 : 620;
    const bannerH = (heroBannerImg.naturalHeight / heroBannerImg.naturalWidth) * bannerW;
    ctx.drawImage(heroBannerImg, (W - bannerW) / 2, y, bannerW, bannerH);
    y += bannerH + (isStory ? 24 : 12);
  } else {
    y += 62;
    ctx.fillStyle = "#FDE047";
    ctx.font = '900 52px Georgia, "Times New Roman", serif';
    ctx.fillText("HUPH WINTER QUEST 2026", W / 2, y);
    y += 40;
  }

  // 5. Metallic Gold Foil Rank Ribbon
  const titleText = `★  ${getChristmasTitle(input.score)}  ★`;
  ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const pillW = Math.min(cardW - 120, ctx.measureText(titleText).width + 78);
  const pillH = 50;
  ctx.save();
  drawRoundedRect(ctx, (W - pillW) / 2, y, pillW, pillH, 25);
  const ribbonGrad = ctx.createLinearGradient((W - pillW) / 2, y, (W + pillW) / 2, y + pillH);
  ribbonGrad.addColorStop(0, "#FEF08A");
  ribbonGrad.addColorStop(0.5, "#F59E0B");
  ribbonGrad.addColorStop(1, "#FDE047");
  ctx.fillStyle = ribbonGrad;
  ctx.shadowColor = "rgba(251, 191, 36, 0.45)";
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#1E1B18";
  ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(titleText, W / 2, y + 33);
  y += pillH + (isStory ? 54 : 32);

  // 6. Centerpiece Showcase: 3D Major Orb + Circular Progress Score Medal
  const orbR = isStory ? 112 : 98;
  const centerY = y + orbR;
  const leftX = W / 2 - (isStory ? 182 : 168);
  const rightX = W / 2 + (isStory ? 182 : 168);

  // Left: 3D Major Crest Orb
  ctx.save();
  ctx.shadowColor = `${accent}66`;
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.arc(leftX, centerY, orbR, 0, Math.PI * 2);
  const iconBg = ctx.createRadialGradient(leftX - 24, centerY - 26, 12, leftX, centerY, orbR + 4);
  iconBg.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  iconBg.addColorStop(0.68, "rgba(15, 23, 42, 0.9)");
  iconBg.addColorStop(1, "rgba(8, 15, 32, 0.98)");
  ctx.fillStyle = iconBg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();

  if (majorImg) {
    const imgSize = orbR * 1.42;
    ctx.drawImage(majorImg, leftX - imgSize / 2, centerY - imgSize / 2, imgSize, imgSize);
  }
  drawFourPointStar(ctx, leftX - orbR + 14, centerY - orbR + 18, 11, "#FEF08A", 0.95);

  // Right: Circular Progress Score Gauge
  const progress = Math.max(0, Math.min(1, input.score / Math.max(1, input.totalQuestions)));
  const ringColor = input.score >= 9 ? "#FBBF24" : input.score >= 3 ? "#10B981" : "#38BDF8";

  ctx.save();
  ctx.beginPath();
  ctx.arc(rightX, centerY, orbR, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(8, 16, 34, 0.94)";
  ctx.fill();
  // Base track ring
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  // Glowing progress arc
  ctx.shadowColor = `${ringColor}88`;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(
    rightX,
    centerY,
    orbR,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * progress
  );
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${isStory ? 76 : 66}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(`${input.score}/${input.totalQuestions}`, rightX, centerY + 14);

  // Sleek time pill inside score orb
  const timeLabel = `⚡ ${input.durationSeconds} giây`;
  ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
  const timeW = ctx.measureText(timeLabel).width + 28;
  drawRoundedRect(ctx, rightX - timeW / 2, centerY + 34, timeW, 30, 15);
  ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
  ctx.fill();
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(timeLabel, rightX, centerY + 55);

  y = centerY + orbR + (isStory ? 54 : 36);

  // 7. Player Name Spotlight (auto-sized so long Vietnamese names always fit beautifully)
  ctx.fillStyle = "#94A3B8";
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("VINH DANH NGƯỜI CHƠI", W / 2, y);
  y += isStory ? 58 : 48;

  const nameFontSize = fitFontSize(
    ctx,
    input.playerName,
    cardW - 120,
    isStory ? 58 : 50,
    30,
    (s) => `700 ${s}px Georgia, "Times New Roman", serif`
  );
  ctx.save();
  ctx.font = `700 ${nameFontSize}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(254, 240, 138, 0.35)";
  ctx.shadowBlur = 16;
  ctx.fillText(input.playerName, W / 2, y);
  ctx.restore();
  y += isStory ? 28 : 20;

  // Major Pill Badge
  const majorLabel = `🎓 Ngành ${input.major?.name || input.majorSlug}`;
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const majorW = Math.min(cardW - 110, ctx.measureText(majorLabel).width + 52);
  drawRoundedRect(ctx, (W - majorW) / 2, y, majorW, 44, 22);
  ctx.fillStyle = `${accent}24`;
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(majorLabel, W / 2, y + 30);
  y += 44 + (isStory ? 44 : 26);

  // 8. Golden Ticket Reward Showcase
  const boxW = cardW - 104;
  const boxH = isStory ? 174 : 138;
  const boxX = (W - boxW) / 2;

  ctx.save();
  drawRoundedRect(ctx, boxX, y, boxW, boxH, 30);
  const rewardGrad = ctx.createLinearGradient(boxX, y, boxX + boxW, y + boxH);
  rewardGrad.addColorStop(0, "rgba(185, 28, 28, 0.36)");
  rewardGrad.addColorStop(0.5, "rgba(15, 23, 42, 0.88)");
  rewardGrad.addColorStop(1, "rgba(6, 95, 70, 0.38)");
  ctx.fillStyle = rewardGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Ticket side notches
  ctx.fillStyle = "rgba(10, 19, 40, 0.96)";
  ctx.beginPath();
  ctx.arc(boxX, y + boxH / 2, 13, 0, Math.PI * 2);
  ctx.arc(boxX + boxW, y + boxH / 2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#FDE047";
  ctx.font = `800 ${isStory ? 24 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(
    input.highestReward
      ? `🎁 ĐÃ MỞ KHÓA ${input.highestReward.tier_name.toUpperCase()} • ${input.unlockedCount}/${input.tierCount} MỐC QUÀ`
      : "🎄 HOÀN THÀNH THỬ THÁCH GIÁNG SINH HUPH",
    W / 2,
    y + (isStory ? 58 : 48)
  );

  const rewardMainText = input.highestReward
    ? `${input.highestReward.emoji} ${input.highestReward.name}`
    : "Chúc bạn mùa Noel ấm áp & rực rỡ niềm vui!";
  const rewardFontSize = fitFontSize(
    ctx,
    rewardMainText,
    boxW - 72,
    isStory ? 34 : 30,
    22,
    (s) => `700 ${s}px Georgia, "Times New Roman", serif`
  );
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${rewardFontSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(rewardMainText, W / 2, y + (isStory ? 118 : 98));

  y += boxH + (isStory ? 56 : 30);

  // 9. Personalized Holiday Quote (left-aligned nicely on Story/Feed when mascot sits on right)
  const footerY = padY + cardH - (isStory ? 96 : 62);
  const mascotH = isStory ? 250 : 168;
  const mascotW = mascotImg
    ? (mascotImg.naturalWidth / mascotImg.naturalHeight) * mascotH
    : 0;

  // Draw quote block safely above footer & clear of mascot
  const quoteMaxW = mascotImg ? cardW - mascotW - 140 : cardW - 148;
  const quoteCenterX = mascotImg ? padX + 56 + quoteMaxW / 2 : W / 2;

  const greeting = `“Chúc ${input.playerName} một mùa Giáng sinh an lành, rực rỡ niềm vui và thật nhiều kỷ niệm đẹp cùng HUPH!”`;
  ctx.fillStyle = "#E2E8F0";
  ctx.font = `italic 600 ${isStory ? 26 : 23}px Georgia, "Times New Roman", serif`;
  const greetingLines = wrapText(ctx, greeting, quoteMaxW);
  const lineH = isStory ? 38 : 32;
  let qy = y + (isStory ? 16 : 8);
  for (const line of greetingLines) {
    ctx.fillText(line, quoteCenterX, qy);
    qy += lineH;
  }

  // 10. Cute Chibi Admin Mascot Cameo sitting on bottom-right above footer
  if (mascotImg) {
    const mx = padX + cardW - mascotW - 42;
    const my = footerY - mascotH - 26;

    // Soft golden halo behind mascot
    ctx.save();
    const mGlow = ctx.createRadialGradient(
      mx + mascotW / 2,
      my + mascotH * 0.55,
      10,
      mx + mascotW / 2,
      my + mascotH * 0.55,
      mascotW * 0.72
    );
    mGlow.addColorStop(0, "rgba(253, 224, 71, 0.28)");
    mGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx + mascotW / 2, my + mascotH * 0.55, mascotW * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = "rgba(2, 6, 23, 0.65)";
    ctx.shadowBlur = 18;
    ctx.drawImage(mascotImg, mx, my, mascotW, mascotH);
    ctx.restore();
  }

  // 11. Clean Social-Share Footer Pill
  ctx.strokeStyle = "rgba(253, 224, 71, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 90, footerY - 38);
  ctx.lineTo(padX + cardW - 90, footerY - 38);
  ctx.stroke();

  const ctaText = "✨ Chơi cùng mình tại: huphminigame.vercel.app ✨";
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const ctaW = Math.min(cardW - 100, ctx.measureText(ctaText).width + 52);
  drawRoundedRect(ctx, (W - ctaW) / 2, footerY - 22, ctaW, 42, 21);
  ctx.fillStyle = "rgba(251, 191, 36, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#FEF08A";
  ctx.fillText(ctaText, W / 2, footerY + 7);

  ctx.fillStyle = "#94A3B8";
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    "Merry Christmas 2026  •  #HUPHWinterQuest  #HUPH",
    W / 2,
    footerY + 46
  );

  return canvas.toDataURL("image/png");
}

export function slugifyCardFilename(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "HUPH"
  );
}
