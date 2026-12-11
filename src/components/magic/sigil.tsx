/** Slowly turning ceremonial circle used behind hero sections. Pure SVG + CSS. */
export function Sigil({ className = "" }: { className?: string }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  const stars = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <svg viewBox="-200 -200 400 400" className="h-full w-full" fill="none" stroke="currentColor">
        <defs>
          <radialGradient id="sigil-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.55" />
            <stop offset="55%" stopColor="var(--accent-signal)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--accent-signal)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle r="150" fill="url(#sigil-glow)" stroke="none" className="glow-orb" />

        <g style={{ animation: "spin-slow 140s linear infinite", transformOrigin: "center" }} strokeWidth="0.6" opacity="0.7">
          <circle r="190" />
          <circle r="182" strokeDasharray="1 5" />
          {ticks.map((i) => (
            <line key={i} x1="0" y1="-182" x2="0" y2={i % 6 === 0 ? -170 : -176} transform={`rotate(${i * 5})`} />
          ))}
        </g>

        <g style={{ animation: "spin-slow-reverse 90s linear infinite", transformOrigin: "center" }} strokeWidth="0.7" opacity="0.65">
          <circle r="150" />
          <circle r="142" />
          {stars.map((i) => (
            <g key={i} transform={`rotate(${i * 30}) translate(0 -146)`}>
              <path d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z" fill="currentColor" stroke="none" />
            </g>
          ))}
        </g>

        <g style={{ animation: "spin-slow 60s linear infinite", transformOrigin: "center" }} strokeWidth="0.7" opacity="0.55">
          <polygon points="0,-110 95.3,55 -95.3,55" />
          <polygon points="0,110 95.3,-55 -95.3,-55" />
          <circle r="110" />
        </g>

        <g strokeWidth="1" opacity="0.9">
          <circle r="46" />
          <path d="M14 -34 A36 36 0 1 0 14 34 A28 28 0 1 1 14 -34 Z" fill="currentColor" fillOpacity="0.22" />
        </g>
      </svg>
    </div>
  );
}
