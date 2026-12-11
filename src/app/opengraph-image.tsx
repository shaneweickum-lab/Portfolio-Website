import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Shane Weickum — Divination, Energy Cleansing & Spiritual Education";

async function loadFont(weight: 500 | 600): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@${weight}&display=swap`,
      { headers: { "User-Agent": "Mozilla/5.0 (compatible; og-image)" } },
    ).then((res) => res.text());
    const match = css.match(/src: url\((.+?)\) format\('(?:woff2|truetype|opentype)'\)/);
    if (!match) return null;
    return await fetch(match[1]).then((res) => res.arrayBuffer());
  } catch {
    return null;
  }
}

const STARS = [
  [120, 90, 3], [260, 210, 2], [980, 120, 3], [1090, 260, 2], [860, 70, 2], [90, 420, 2],
  [210, 540, 3], [1010, 500, 3], [1120, 410, 2], [720, 560, 2], [420, 70, 2], [560, 150, 2],
];

export default async function Image() {
  const [regular, bold] = await Promise.all([loadFont(500), loadFont(600)]);
  const fonts = [
    regular && { name: "Cormorant", data: regular, weight: 500 as const, style: "normal" as const },
    bold && { name: "Cormorant", data: bold, weight: 600 as const, style: "normal" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));
  const fontFamily = fonts.length > 0 ? "Cormorant" : "serif";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          fontFamily,
          background: "radial-gradient(ellipse at 50% 40%, #1b2a26 0%, #0c1412 60%, #080d0c 100%)",
        }}
      >
        {STARS.map(([x, y, r], i) => (
          <div
            key={i}
            style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: 999, background: "#e8d9a8", opacity: 0.7 }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            width: 520,
            height: 520,
            borderRadius: 999,
            border: "1px solid rgba(212,175,106,0.28)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 400,
            height: 400,
            borderRadius: 999,
            border: "1px solid rgba(212,175,106,0.16)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, textTransform: "uppercase", color: "#d4af6a", fontWeight: 500 }}>
          Divination · Energy Cleansing · Education
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 124, fontWeight: 600, color: "#f0e6c8", letterSpacing: -1 }}>
          Shane Weickum
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 40, fontWeight: 500, color: "rgba(240,230,200,0.78)", fontStyle: "italic" }}>
          Ancient Wisdom, Modern Understanding
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
