import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { MAJORS } from "@database/seeds/majors";

export const runtime = "nodejs";

let cachedViFont: ArrayBuffer | null = null;
async function loadVietnameseFont(): Promise<ArrayBuffer | null> {
  if (cachedViFont) return cachedViFont;
  try {
    const cssRes = await fetch(
      "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@700&display=swap",
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)",
        },
      }
    );
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]truetype['"]\)/i) || css.match(/url\((https:\/\/[^)]+\.ttf)\)/i);
    if (!match?.[1]) return null;
    const fontRes = await fetch(match[1]);
    if (!fontRes.ok) return null;
    cachedViFont = await fontRes.arrayBuffer();
    return cachedViFont;
  } catch {
    return null;
  }
}

function getShortMajorWish(majorSlug: string, majorName: string): string {
  switch (majorSlug) {
    case "data-science":
      return "Chúc bạn một mùa Giáng Sinh an lành, nhiều sức khỏe và thật nhiều thành công cùng Khoa học dữ liệu. 🎄";
    case "nutrition":
      return "Chúc bạn một mùa Giáng Sinh ấm áp, bình an, luôn khỏe mạnh và nhiều niềm vui cùng ngành Dinh dưỡng. 🎄";
    case "medical-lab":
      return "Chúc bạn một mùa Giáng Sinh an lành, học tập thật tốt và vững vàng trên hành trình Xét nghiệm y học. 🎄";
    case "rehab":
      return "Chúc bạn một mùa Giáng Sinh ấm áp, dồi dào sức khỏe và luôn nhiệt huyết cùng Phục hồi chức năng. 🎄";
    case "public-health":
      return "Chúc bạn một mùa Giáng Sinh bình an, nhiều sức khỏe và lan tỏa giá trị tốt đẹp cùng Y tế công cộng. 🎄";
    case "social-work":
      return "Chúc bạn một mùa Giáng Sinh an lành, ấm áp và luôn giữ trọn niềm vui trên hành trình Công tác xã hội. 🎄";
    default:
      return `Chúc bạn ngành ${majorName} một mùa Giáng Sinh an lành, ấm áp và nhiều niềm vui bên người thân. 🎄`;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const playerName = (searchParams.get("name") || "Bạn nhỏ HUPH").slice(0, 42);
  const majorSlug = searchParams.get("major") || "data-science";
  const score = Math.max(0, Math.min(20, Number(searchParams.get("score") || "10") || 0));
  const total = Math.max(1, Math.min(20, Number(searchParams.get("total") || "10") || 10));
  const time = Math.max(0, Math.min(3600, Number(searchParams.get("time") || "45") || 0));
  const tier = (searchParams.get("tier") || "").slice(0, 32);
  const reward = (searchParams.get("reward") || "").slice(0, 64);

  const major = MAJORS.find((m) => m.slug === majorSlug);
  const majorName = major?.name || "Đại học Y tế Công cộng";
  const viFontData = await loadVietnameseFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "linear-gradient(135deg, #FFD6E5 0%, #FFE8F0 50%, #F9A8D4 100%)",
          fontFamily: viFontData ? '"Be Vietnam Pro", sans-serif' : "sans-serif",
        }}
      >
        {/* Stationery Letter Paper */}
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "32px",
            background: "linear-gradient(180deg, #FFFDFB 0%, #FFF3F7 100%)",
            border: "8px solid #F43F5E",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "32px 46px",
            boxShadow: "0 18px 40px rgba(159, 18, 57, 0.18)",
          }}
        >
          {/* Header Row */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  color: "#BE123C",
                  background: "#FFE4E6",
                  padding: "8px 20px",
                  borderRadius: "999px",
                  border: "2px solid #FDA4AF",
                }}
              >
                ✉ THƯ GIÁNG SINH TỪ ÔNG GIÀ NOEL • HUPH 2026
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(135deg, #FB7185, #E11D48)",
                color: "#FFFFFF",
                padding: "10px 18px",
                borderRadius: "14px",
                border: "3px dashed #FFE4E6",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 800 }}>NORTH POLE</span>
              <span style={{ fontSize: "24px", fontWeight: 900 }}>🎅 NOEL 2026</span>
            </div>
          </div>

          {/* Center Letter Content */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "32px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <span
                style={{
                  fontSize: "22px",
                  fontStyle: "italic",
                  color: "#BE185D",
                  fontWeight: 700,
                }}
              >
                Thân gửi,
              </span>
              <span
                style={{
                  fontSize: "50px",
                  fontWeight: 900,
                  color: "#881337",
                  marginTop: "4px",
                  lineHeight: 1.15,
                }}
              >
                {playerName}
              </span>
              <span
                style={{
                  fontSize: "21px",
                  color: "#4C1D35",
                  marginTop: "12px",
                  lineHeight: 1.45,
                }}
              >
                {getShortMajorWish(majorSlug, majorName)}
              </span>

              {/* Pink Gift Ticket */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  marginTop: "18px",
                  padding: "14px 22px",
                  borderRadius: "20px",
                  background: "linear-gradient(90deg, #FFE4EC, #FEF3C7)",
                  border: "2px solid #F472B6",
                }}
              >
                <span style={{ fontSize: "16px", fontWeight: 800, color: "#BE123C" }}>
                  {tier
                    ? `🎁 QUÀ ĐÃ MỞ KHÓA (${tier.toUpperCase()})`
                    : "🎄 THƯ CHÚC MỪNG GIÁNG SINH HUPH"}
                </span>
                <span style={{ fontSize: "23px", fontWeight: 800, color: "#881337", marginTop: "4px" }}>
                  {reward || "Bấm vào thiệp để nhận thư Giáng Sinh của riêng bạn!"}
                </span>
              </div>
            </div>

            {/* Score Wax-Style Medal */}
            <div
              style={{
                width: "220px",
                height: "220px",
                borderRadius: "110px",
                background: "linear-gradient(135deg, #FB7185, #E11D48)",
                border: "8px solid #FFE4E6",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: "64px", fontWeight: 900, lineHeight: 1 }}>
                {score}/{total}
              </span>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  marginTop: "10px",
                  background: "rgba(255,255,255,0.22)",
                  padding: "5px 16px",
                  borderRadius: "999px",
                }}
              >
                ⚡ {time} giây
              </span>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "2px solid rgba(244, 114, 182, 0.3)",
              paddingTop: "12px",
            }}
          >
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#BE123C" }}>
              Merry Christmas 2026 • #HUPHWinterQuest
            </span>
            <span style={{ fontSize: "19px", fontWeight: 700, color: "#9D174D" }}>
              Thân thương, Ông già Noel 🎅💌
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      ...(viFontData
        ? {
            fonts: [
              {
                name: "Be Vietnam Pro",
                data: viFontData,
                style: "normal" as const,
                weight: 700 as const,
              },
            ],
          }
        : {}),
    }
  );
}
