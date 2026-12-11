import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Shane Weickum: tarot, runes, I Ching, energy cleansing and spiritual education";

async function loadFont(weight: 500 | 600, italic = false): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Cormorant+Garamond:${italic ? "ital," : ""}wght@${italic ? "1," : ""}${weight}&display=swap`,
      { headers: { "User-Agent": "Mozilla/5.0 (compatible; og-image)" } },
    ).then((res) => res.text());
    const match = css.match(/src: url\((.+?)\) format\('(?:woff2|truetype|opentype)'\)/);
    if (!match) return null;
    return await fetch(match[1]).then((res) => res.arrayBuffer());
  } catch {
    return null;
  }
}

const GOLD = "#d4af6a";
const GOLD_LIGHT = "#ecd9a0";
const INK = "#2a2418";

const BG_STARS = [
  [70, 70, 3], [250, 40, 2], [420, 120, 2], [90, 560, 3], [380, 590, 2], [470, 40, 2],
  [1130, 70, 3], [1040, 150, 2], [1160, 330, 2], [1100, 580, 3], [980, 600, 2], [900, 40, 2],
];

// Stars inside the card art (x, y, radius)
const ART_STARS = [
  [34, 40, 2], [86, 22, 1.5], [128, 54, 1.5], [220, 28, 2], [290, 50, 2.5], [314, 112, 1.5],
  [28, 124, 1.5], [52, 190, 2], [300, 196, 2], [100, 96, 1.5], [248, 92, 1.5],
];

/** The Moon (XVIII), drawn as SVG: halo and rays, a crescent, two towers, a path and water. */
function MoonArt() {
  const cx = 172;
  const cy = 150;
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r1 = 96;
    const r2 = i % 2 === 0 ? 136 : 118;
    return (
      <line
        key={i}
        x1={cx + Math.cos(a) * r1}
        y1={cy + Math.sin(a) * r1}
        x2={cx + Math.cos(a) * r2}
        y2={cy + Math.sin(a) * r2}
        stroke={GOLD}
        strokeWidth={i % 2 === 0 ? 2 : 1.2}
        strokeLinecap="round"
        opacity={0.75}
      />
    );
  });
  const wave = (y: number, o: number) => {
    let d = `M0 ${y}`;
    for (let x = 0; x < 344; x += 43) d += ` q 10.75 -9 21.5 0 t 21.5 0`;
    return <path key={y} d={d} stroke={GOLD} strokeWidth={1.6} fill="none" opacity={o} />;
  };
  const tower = (x: number) => (
    <g key={x}>
      <rect x={x} y={262} width={46} height={92} fill="#173a38" stroke={GOLD} strokeWidth={1.5} />
      <path d={`M${x - 4} 262 h8 v-12 h8 v12 h8 v-12 h8 v12 h8 v-12 h8 v12 h6`} stroke={GOLD} strokeWidth={1.5} fill="#173a38" />
      <rect x={x + 18} y={286} width={10} height={20} rx={5} fill="#0b1a1b" stroke={GOLD} strokeWidth={1} />
    </g>
  );

  return (
    <svg width={344} height={404} viewBox="0 0 344 404">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15322f" />
          <stop offset="0.6" stopColor="#0b1a1b" />
          <stop offset="1" stopColor="#112c2d" />
        </linearGradient>
        <linearGradient id="moon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4e6b4" />
          <stop offset="1" stopColor="#c9a45f" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#d4af6a" stopOpacity="0.38" />
          <stop offset="1" stopColor="#d4af6a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={344} height={404} fill="url(#sky)" />
      <circle cx={cx} cy={cy} r={150} fill="url(#glow)" />
      {ART_STARS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={GOLD_LIGHT} opacity={0.85} />
      ))}
      <circle cx={cx} cy={cy} r={86} fill="none" stroke={GOLD} strokeWidth={1} opacity={0.55} />
      {rays}
      <path d="M178 78 A72 72 0 1 0 178 222 A104 104 0 0 1 178 78 Z" fill="url(#moon)" />
      <circle cx={214} cy={150} r={3.5} fill={GOLD_LIGHT} />
      {tower(48)}
      {tower(250)}
      <path d="M150 404 L194 404 L182 292 L162 292 Z" fill="#d4af6a" opacity={0.28} />
      <path d="M150 404 L162 292 M194 404 L182 292" stroke={GOLD} strokeWidth={1.4} opacity={0.8} />
      {wave(368, 0.7)}
      {wave(384, 0.45)}
      <rect x={1} y={1} width={342} height={402} fill="none" stroke={GOLD} strokeWidth={2} />
    </svg>
  );
}

export default async function Image() {
  const [regular, bold, italic] = await Promise.all([loadFont(500), loadFont(600), loadFont(500, true)]);
  const fonts = [
    regular && { name: "Cormorant", data: regular, weight: 500 as const, style: "normal" as const },
    bold && { name: "Cormorant", data: bold, weight: 600 as const, style: "normal" as const },
    italic && { name: "Cormorant", data: italic, weight: 500 as const, style: "italic" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));
  const fontFamily = fonts.length > 0 ? "Cormorant" : "serif";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          fontFamily,
          background: "radial-gradient(ellipse at 28% 50%, #1d2e2a 0%, #0c1412 62%, #070c0b 100%)",
        }}
      >
        {BG_STARS.map(([x, y, r], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: 999, background: GOLD_LIGHT, opacity: 0.65 }} />
        ))}
        <div style={{ position: "absolute", left: 28, top: 75, width: 480, height: 480, borderRadius: 999, border: "1px solid rgba(212,175,106,0.22)", display: "flex" }} />
        <div style={{ position: "absolute", left: -12, top: 35, width: 560, height: 560, borderRadius: 999, border: "1px solid rgba(212,175,106,0.12)", display: "flex" }} />

        {/* The card */}
        <div
          style={{
            position: "absolute",
            left: 96,
            top: 28,
            width: 392,
            height: 574,
            display: "flex",
            transform: "rotate(-4deg)",
            borderRadius: 24,
            padding: 9,
            background: "linear-gradient(135deg, #f0dfa8 0%, #b8975a 55%, #e3cd8f 100%)",
            boxShadow: "0 0 60px rgba(212,175,106,0.35), 0 24px 50px rgba(0,0,0,0.6)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              height: "100%",
              borderRadius: 16,
              padding: "12px 15px 10px",
              background: "#efe3bd",
              border: "2px solid rgba(42,36,24,0.55)",
            }}
          >
            <div style={{ display: "flex", fontSize: 38, fontWeight: 600, color: INK, letterSpacing: 6 }}>XVIII</div>
            <div style={{ display: "flex", border: "2px solid rgba(42,36,24,0.7)" }}>
              <MoonArt />
            </div>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 600, color: INK, letterSpacing: 10, paddingLeft: 10 }}>THE MOON</div>
          </div>
        </div>

        {/* Title */}
        <div style={{ position: "absolute", left: 560, top: 0, width: 600, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 7, textTransform: "uppercase", color: GOLD, fontWeight: 500 }}>
            Tarot · Runes · I Ching
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 18, fontSize: 128, lineHeight: 0.92, fontWeight: 600, color: "#f0e6c8", letterSpacing: -1 }}>
            <div style={{ display: "flex" }}>Shane</div>
            <div style={{ display: "flex" }}>Weickum</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
            <div style={{ display: "flex", width: 150, height: 1, background: GOLD, opacity: 0.7 }} />
            <div style={{ display: "flex", width: 10, height: 10, margin: "0 12px", background: GOLD, transform: "rotate(45deg)" }} />
            <div style={{ display: "flex", width: 150, height: 1, background: GOLD, opacity: 0.7 }} />
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 40, fontWeight: 500, fontStyle: "italic", color: "rgba(240,230,200,0.82)" }}>
            Ancient Wisdom, Modern Understanding
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 22, letterSpacing: 6, textTransform: "uppercase", color: "rgba(212,175,106,0.8)", fontWeight: 500 }}>
            shaneweickum.com
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
