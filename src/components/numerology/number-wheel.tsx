/** The nine digits around a circle, joined as a nine-pointed star, turning slowly. Decorative. */
export function NumberWheel({ className = "" }: { className?: string }) {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i * 40 - 90) * (Math.PI / 180);
    return { x: Math.cos(a) * 120, y: Math.sin(a) * 120, lx: Math.cos(a) * 150, ly: Math.sin(a) * 150, n: i + 1 };
  });
  const star = Array.from({ length: 9 }, (_, i) => pts[(i * 4) % 9]);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <svg viewBox="-180 -180 360 360" className="h-full w-full text-signal" fill="none" stroke="currentColor">
        <defs>
          <radialGradient id="nw-glow">
            <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--accent-bright)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle r="110" fill="url(#nw-glow)" stroke="none" className="glow-orb" />
        <g className="num-wheel-spin">
          <circle r="170" strokeWidth="0.5" strokeDasharray="1 5" opacity="0.6" />
          <circle r="132" strokeWidth="0.7" opacity="0.5" />
          <polygon points={star.map((p) => `${r2(p.x)},${r2(p.y)}`).join(" ")} strokeWidth="0.8" opacity="0.65" />
          <polygon points={pts.map((p) => `${r2(p.x)},${r2(p.y)}`).join(" ")} strokeWidth="0.5" opacity="0.4" />
          {pts.map((p) => (
            <g key={p.n} transform={`translate(${r2(p.lx)} ${r2(p.ly)})`}>
              {/* The badge turns against the wheel about its own centre, so the digit stays upright and centred. */}
              <g className="num-wheel-digit">
                <circle r="15" fill="var(--background)" strokeWidth="0.8" opacity="0.9" />
                <text textAnchor="middle" y="0" dy="0.298em" fontSize="17" fill="var(--accent-bright)" stroke="none"
                  style={{ fontFamily: "var(--font-display)", fontVariantNumeric: "lining-nums tabular-nums", fontFeatureSettings: '"lnum" 1, "tnum" 1' }}>{p.n}</text>
              </g>
            </g>
          ))}
        </g>
        <circle r="30" strokeWidth="0.8" opacity="0.7" />
        <circle r="5" fill="var(--accent-bright)" stroke="none" className="tarot-twinkle" />
      </svg>
    </div>
  );
}
