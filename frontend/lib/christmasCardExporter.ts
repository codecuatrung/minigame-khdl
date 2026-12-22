// High-resolution client-side Pastel Pink "Letter from Santa Claus" Christmas Card exporter (4:5 Feed & 9:16 Story)
// Uses local WebP assets + HTML5 Canvas so it works reliably on mobile & desktop without CORS issues.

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
  siteQrDataUrl?: string;
}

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

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 0.85
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.25, cy - r * 0.25);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx + r * 0.25, cy + r * 0.25);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.25, cy + r * 0.25);
  ctx.lineTo(cx - r, cy);
  ctx.lineTo(cx - r * 0.25, cy - r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color = "rgba(255, 255, 255, 0.72)"
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.11);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(-r * 0.25, -r * 0.78);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.25, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

/** Classic festive candy-cane / airmail diagonal striped border */
function drawAirmailBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  thickness: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  // Fill soft cream base
  ctx.fillStyle = "#FFF5F7";
  ctx.fillRect(x, y, w, h);

  // Diagonal festive stripes (rose-red, blush-pink, warm-gold)
  const stripeW = 28;
  const colors = ["#F43F5E", "#FFF5F7", "#FDA4AF", "#FFF5F7", "#F59E0B", "#FFF5F7"];
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 4);
  const diag = Math.ceil(Math.sqrt(w * w + h * h)) + 200;
  let idx = 0;
  for (let sx = -diag; sx < diag * 2; sx += stripeW) {
    ctx.fillStyle = colors[idx % colors.length];
    ctx.fillRect(sx, -diag, stripeW, diag * 3);
    idx++;
  }
  ctx.restore();

  // Punch inner ivory letter sheet over the stripes
  ctx.save();
  drawRoundedRect(
    ctx,
    x + thickness,
    y + thickness,
    w - thickness * 2,
    h - thickness * 2,
    Math.max(14, radius - thickness * 0.7)
  );
  const paperGrad = ctx.createLinearGradient(0, y, 0, y + h);
  paperGrad.addColorStop(0, "#FFFDFB");
  paperGrad.addColorStop(0.55, "#FFF7F9");
  paperGrad.addColorStop(1, "#FFF0F5");
  ctx.fillStyle = paperGrad;
  ctx.shadowColor = "rgba(190, 24, 93, 0.12)";
  ctx.shadowBlur = 18;
  ctx.fill();

  // Delicate rose-gold inner hairline border
  drawRoundedRect(
    ctx,
    x + thickness + 14,
    y + thickness + 14,
    w - (thickness + 14) * 2,
    h - (thickness + 14) * 2,
    Math.max(10, radius - thickness - 4)
  );
  ctx.strokeStyle = "rgba(244, 114, 182, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** Cute North Pole Postage Stamp in the top-right corner of the Santa letter */
function drawNorthPoleStamp(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.06);

  // Scalloped stamp outer card
  drawRoundedRect(ctx, 0, 0, size, size * 1.18, 10);
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(159, 18, 57, 0.18)";
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.strokeStyle = "#FDA4AF";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner rose-red stamp art
  drawRoundedRect(ctx, 9, 9, size - 18, size * 1.18 - 18, 6);
  const stampGrad = ctx.createLinearGradient(0, 9, size, size);
  stampGrad.addColorStop(0, "#FB7185");
  stampGrad.addColorStop(1, "#E11D48");
  ctx.fillStyle = stampGrad;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFF1F2";
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("NORTH POLE", size / 2, 28);

  ctx.font = '40px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.fillText("🎅", size / 2, size * 0.68);

  ctx.fillStyle = "#FEF08A";
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("NOEL 2026", size / 2, size * 1.18 - 17);

  // Vintage circular postmark overlapping bottom-left of stamp
  ctx.beginPath();
  ctx.arc(-8, size * 0.92, 34, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(190, 24, 93, 0.42)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(190, 24, 93, 0.55)";
  ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("HUPH", -8, size * 0.92 - 3);
  ctx.fillText("24·12", -8, size * 0.92 + 12);

  ctx.restore();
}

/** Glossy Crimson Wax Seal with Snowflake */
function drawWaxSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 4, cx, cy, r);
  grad.addColorStop(0, "#FB7185");
  grad.addColorStop(0.55, "#E11D48");
  grad.addColorStop(1, "#9F1239");
  ctx.fillStyle = grad;
  ctx.shadowColor = "rgba(159, 18, 57, 0.35)";
  ctx.shadowBlur = 14;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 228, 230, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawSnowflake(ctx, cx, cy, r * 0.44, "#FFF1F2");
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

function getMajorChristmasWish(majorSlug: string): string {
  switch (majorSlug) {
    case "data-science":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn dồi dào sức khỏe, giữ vững tư duy sắc bén cùng sự kiên trì trong học tập và nghiên cứu, để mỗi bước đi trên hành trình Khoa học dữ liệu đều mang lại những thành quả xứng đáng. Mong rằng mùa đông này sẽ mang đến cho bạn thật nhiều bình an, niềm vui và những kỷ niệm thật ấm áp bên gia đình, bạn bè.";
    case "nutrition":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn mạnh khỏe, học tập thật tốt và giữ trọn niềm đam mê với con đường chăm sóc sức khỏe, nâng cao chất lượng cuộc sống cùng ngành Dinh dưỡng. Mong rằng mùa lễ hội cuối năm sẽ mang đến cho bạn thật nhiều bình yên, niềm vui và những khoảnh khắc ấm áp, trọn vẹn bên những người thân yêu.";
    case "medical-lab":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn dồi dào sức khỏe, vững vàng chuyên môn và giữ mãi sự tỉ mỉ, tận tâm của người làm nghề y trên hành trình Kỹ thuật xét nghiệm y học. Mong rằng mùa đông này sẽ gửi đến bạn thật nhiều niềm vui, sự bình an và những kết quả rực rỡ trong chặng đường học tập sắp tới.";
    case "rehab":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn mạnh khỏe, tràn đầy năng lượng tích cực và giữ vững ngọn lửa nhiệt huyết trên hành trình mang lại sự hồi phục, niềm hy vọng cho mọi người cùng ngành Phục hồi chức năng. Chúc bạn đón một mùa lễ hội thật ấm áp, bình yên và đáng nhớ bên gia đình, bạn bè.";
    case "public-health":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn bình an, dồi dào sức khỏe, học tập thật tốt và tiếp tục lan tỏa những giá trị nhân văn, tốt đẹp vì sức khỏe cộng đồng cùng ngành Y tế công cộng. Mong rằng mùa đông năm nay sẽ mang đến cho bạn thật nhiều niềm vui, sự ấm áp và những kỷ niệm thật đẹp.";
    case "social-work":
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn mạnh khỏe, giữ mãi trái tim ấm áp, sự tử tế và thật nhiều nghị lực để tiếp tục lan tỏa yêu thương, sẻ chia đến với cộng đồng cùng ngành Công tác xã hội. Chúc bạn một mùa lễ hội thật bình yên, hạnh phúc và gặp thật nhiều điều tốt đẹp trong năm mới sắp tới.";
    default:
      return "Nhân dịp mùa Giáng Sinh an lành, kính chúc bạn luôn dồi dào sức khỏe, học tập thật tốt, giữ trọn niềm tin trên con đường mình đã chọn và gặt hái thật nhiều thành công. Mong rằng mùa đông này sẽ mang đến cho bạn thật nhiều bình an, niềm vui và những khoảnh khắc ấm áp bên gia đình, bạn bè.";
  }
}

/**
 * Render a dreamy Pastel Pink "Letter from Santa Claus" Christmas Greeting Card (4:5 Feed & 9:16 Story)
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

  // Wait for Next.js Vietnamese web fonts (Lora & Plus Jakarta Sans) so diacritics render cleanly
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }
  const rootStyle = getComputedStyle(document.documentElement);
  const sansFont =
    rootStyle.getPropertyValue("--font-sans").trim() ||
    '"Segoe UI", system-ui, Arial, sans-serif';
  const serifFont = '"Times New Roman", Times, serif';

  const [mascotImg, siteQrImg] = await Promise.all([
    loadImage("/images/mascot-noel-boy.webp?v=4"),
    input.siteQrDataUrl ? loadImage(input.siteQrDataUrl) : Promise.resolve(null),
  ]);

  // 1. Dreamy Pastel Pink Winter Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#FFD6E5");
  bgGrad.addColorStop(0.45, "#FFE8F0");
  bgGrad.addColorStop(0.75, "#FBCFE8");
  bgGrad.addColorStop(1, "#F9A8D4");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft pastel bokeh orbs
  const bokehs: Array<[number, number, number, string, number]> = [
    [130, 160, 170, "#FFFFFF", 0.45],
    [W - 100, 240, 190, "#FFF1F2", 0.48],
    [150, H - 180, 180, "#FDE68A", 0.25],
    [W - 140, H - 150, 200, "#FFFFFF", 0.42],
  ];
  for (const [bx, by, br, col, al] of bokehs) {
    ctx.save();
    ctx.globalAlpha = al;
    const g = ctx.createRadialGradient(bx, by, 10, bx, by, br);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Snowflakes & sparkles around background
  drawSnowflake(ctx, 84, 110, 28, "rgba(255,255,255,0.85)");
  drawSnowflake(ctx, W - 82, 130, 24, "rgba(255,255,255,0.8)");
  drawSnowflake(ctx, 64, H - 110, 26, "rgba(255,255,255,0.78)");
  drawSnowflake(ctx, W - 70, H - 96, 30, "rgba(255,255,255,0.82)");
  drawFourPointStar(ctx, 190, 68, 12, "#FFFFFF", 0.9);
  drawFourPointStar(ctx, W - 210, H - 56, 14, "#FFFBEB", 0.9);

  // 2. Main Santa Letter Stationery with Candy-Cane Airmail Frame
  const padX = 48;
  const padY = isStory ? 84 : 46;
  const cardW = W - padX * 2;
  const cardH = H - padY * 2;
  const borderThick = 16;

  drawAirmailBorder(ctx, padX, padY, cardW, cardH, 42, borderThick);

  // Subtle decorative horizontal letter lines in the middle paper area
  const innerLeft = padX + borderThick + 54;
  const innerRight = padX + cardW - borderThick - 54;
  const innerW = innerRight - innerLeft;

  // Vintage North Pole Stamp on top-right
  drawNorthPoleStamp(
    ctx,
    padX + cardW - borderThick - (isStory ? 142 : 126),
    padY + borderThick + 28,
    isStory ? 104 : 90
  );

  // 3. Letter Header (From Santa Claus)
  let y = padY + borderThick + (isStory ? 86 : 64);
  ctx.textAlign = "left";

  // Top rose pill badge
  const badgeText = "✉  THƯ GIÁNG SINH TỪ ÔNG GIÀ NOEL";
  ctx.font = `800 ${isStory ? 21 : 19}px ${sansFont}`;
  const badgeW = ctx.measureText(badgeText).width + 40;
  drawRoundedRect(ctx, innerLeft, y - 32, badgeW, 44, 22);
  ctx.fillStyle = "#FFE4E6";
  ctx.fill();
  ctx.strokeStyle = "#FDA4AF";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#BE123C";
  ctx.fillText(badgeText, innerLeft + 20, y - 3);

  y += isStory ? 44 : 34;
  ctx.fillStyle = "#9D174D";
  ctx.font = `700 ${isStory ? 22 : 19}px ${sansFont}`;
  ctx.fillText("HUPH WINTER QUEST 2026 • ĐH Y TẾ CÔNG CỘNG", innerLeft, y);

  // Divider with tiny heart/star
  y += isStory ? 34 : 24;
  ctx.strokeStyle = "rgba(244, 114, 182, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerLeft, y);
  ctx.lineTo(innerRight - (isStory ? 130 : 115), y);
  ctx.stroke();

  // 4. Dear Player Salutation
  y += isStory ? 68 : 48;
  ctx.fillStyle = "#BE185D";
  ctx.font = `italic 700 ${isStory ? 31 : 25}px ${serifFont}`;
  ctx.fillText("Thân gửi,", innerLeft, y);

  y += isStory ? 64 : 50;
  const nameSize = fitFontSize(
    ctx,
    input.playerName,
    innerW,
    isStory ? 60 : 50,
    30,
    (s) => `700 ${s}px ${serifFont}`
  );
  ctx.fillStyle = "#881337";
  ctx.font = `700 ${nameSize}px ${serifFont}`;
  ctx.fillText(input.playerName, innerLeft, y);

  // 5. Simple, Sincere & Meaningful Christmas Letter Body
  y += isStory ? 46 : 32;
  const majorName = input.major?.name || input.majorSlug;
  const para1 = `Chúc mừng bạn đã hoàn thành thử thách Giáng Sinh ngành ${majorName} với kết quả ${input.score}/${input.totalQuestions} điểm.`;
  const para2 = getMajorChristmasWish(input.majorSlug);

  const bodyFontSize = isStory ? 27 : 21.5;
  const bodyLineH = isStory ? 42 : 33;
  ctx.fillStyle = "#4C1D35";
  ctx.font = `400 ${bodyFontSize}px ${serifFont}`;

  for (const line of wrapText(ctx, para1, innerW)) {
    ctx.fillText(line, innerLeft, y);
    y += bodyLineH;
  }

  y += isStory ? 18 : 10;
  for (const line of wrapText(ctx, para2, innerW)) {
    ctx.fillText(line, innerLeft, y);
    y += bodyLineH;
  }

  y += isStory ? 30 : 18;

  // 6. Soft Blush Achievement & Gift Voucher Box inside the Letter
  const boxH = isStory ? 216 : 162;
  ctx.save();
  drawRoundedRect(ctx, innerLeft, y, innerW, boxH, 28);
  const boxGrad = ctx.createLinearGradient(innerLeft, y, innerLeft + innerW, y + boxH);
  boxGrad.addColorStop(0, "#FFF1F2");
  boxGrad.addColorStop(0.5, "#FFE4EC");
  boxGrad.addColorStop(1, "#FEF3C7");
  ctx.fillStyle = boxGrad;
  ctx.fill();
  ctx.strokeStyle = "#F472B6";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Wax seal perched on top-right corner of the gift voucher
  drawWaxSeal(ctx, innerRight - 14, y + 10, isStory ? 34 : 28);

  // Score & time pills inside voucher
  ctx.textAlign = "left";
  const pillY = y + (isStory ? 34 : 24);
  const scorePillText = `⭐ Điểm: ${input.score}/${input.totalQuestions}`;
  const timePillText = `⚡ Thời gian: ${input.durationSeconds} giây`;
  ctx.font = `800 ${isStory ? 24 : 20}px ${sansFont}`;
  const spW = ctx.measureText(scorePillText).width + 38;
  const tpW = ctx.measureText(timePillText).width + 38;

  drawRoundedRect(ctx, innerLeft + 28, pillY, spW, isStory ? 48 : 40, 24);
  ctx.fillStyle = "#E11D48";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(scorePillText, innerLeft + 47, pillY + (isStory ? 32 : 27));

  drawRoundedRect(ctx, innerLeft + 42 + spW, pillY, tpW, isStory ? 48 : 40, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#FDA4AF";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#9F1239";
  ctx.fillText(timePillText, innerLeft + 61 + spW, pillY + (isStory ? 32 : 27));

  // Reward line inside voucher
  const rewY = pillY + (isStory ? 88 : 70);
  ctx.fillStyle = "#BE123C";
  ctx.font = `800 ${isStory ? 22 : 18}px ${sansFont}`;
  ctx.fillText(
    input.highestReward
      ? `🎁 QUÀ TẶNG ĐÃ MỞ KHÓA (${input.highestReward.tier_name.toUpperCase()}):`
      : "🎄 KỶ NIỆM THAM GIA GIÁNG SINH HUPH 2026:",
    innerLeft + 28,
    rewY
  );

  const rewardText = input.highestReward
    ? `${input.highestReward.emoji} ${input.highestReward.name}`
    : "Chúc bạn mùa Giáng Sinh tràn đầy yêu thương & may mắn!";
  const rewardSize = fitFontSize(
    ctx,
    rewardText,
    innerW - 70,
    isStory ? 32 : 26,
    20,
    (s) => `700 ${s}px ${serifFont}`
  );
  ctx.fillStyle = "#881337";
  ctx.font = `700 ${rewardSize}px ${serifFont}`;
  ctx.fillText(rewardText, innerLeft + 28, rewY + (isStory ? 48 : 38));

  // 7. Bottom Row: Scannable Site QR (left) + Signature (center) + Cute Admin Mascot (right)
  const footerY = padY + cardH - borderThick - (isStory ? 48 : 36);
  const mascotH = isStory ? 265 : 196;
  const mascotW = mascotImg
    ? (mascotImg.naturalWidth / mascotImg.naturalHeight) * mascotH
    : 0;
  const qrSize = isStory ? 148 : 114;

  // Signature block positioned gracefully
  const sigY = isStory ? y + boxH + 84 : y + boxH + 54;
  const sigX = siteQrImg ? innerLeft + qrSize + 44 : innerLeft;
  ctx.textAlign = "left";
  ctx.fillStyle = "#9D174D";
  ctx.font = `italic 600 ${isStory ? 26 : 21}px ${serifFont}`;
  ctx.fillText("Thân mến,", sigX, sigY);

  ctx.fillStyle = "#BE123C";
  ctx.font = `700 ${isStory ? 32 : 26}px ${serifFont}`;
  ctx.fillText("Ông già Noel & Admin HUPH", sigX, sigY + (isStory ? 44 : 34));

  // Scannable QR Code Badge on bottom-left
  if (siteQrImg) {
    const qx = innerLeft;
    const qyBox = footerY - qrSize - (isStory ? 62 : 44);
    ctx.save();
    drawRoundedRect(ctx, qx - 8, qyBox - 8, qrSize + 16, qrSize + 40, 18);
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(190, 24, 93, 0.16)";
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.strokeStyle = "#FBCFE8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.drawImage(siteQrImg, qx, qyBox, qrSize, qrSize);
    ctx.textAlign = "center";
    ctx.fillStyle = "#9F1239";
    ctx.font = `800 ${isStory ? 15 : 12.5}px ${sansFont}`;
    ctx.fillText("QUÉT CHƠI NGAY", qx + qrSize / 2, qyBox + qrSize + 22);
  }

  // Cute Chibi Admin Mascot on bottom-right
  if (mascotImg) {
    const mx = innerRight - mascotW + 14;
    const my = footerY - mascotH - 18;
    ctx.save();
    ctx.shadowColor = "rgba(159, 18, 57, 0.22)";
    ctx.shadowBlur = 16;
    ctx.drawImage(mascotImg, mx, my, mascotW, mascotH);
    ctx.restore();
  }

  // 8. Clean Minimal Pink-Rose Footer
  ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(244, 114, 182, 0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerLeft + 20, footerY - 22);
  ctx.lineTo(innerRight - 20, footerY - 22);
  ctx.stroke();

  ctx.fillStyle = "#9D174D";
  ctx.font = `700 ${isStory ? 21 : 18}px ${sansFont}`;
  ctx.fillText("Merry Christmas 2026  •  #HUPHWinterQuest  #ThuGuiTuOngGiaNoel", W / 2, footerY + 12);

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
