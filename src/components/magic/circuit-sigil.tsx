/** The Workshop's counterpart to the Sigil: a slowly turning constellation drawn as a circuit.
 *  Pure SVG + CSS; colours follow the active wing through `currentColor`. */
export function CircuitSigil({ className = "" }: { className?: string }) {
  const nodes = Array.from({ length: 12 }, (_, i) => i);
  const ticks = Array.from({ length: 48 }, (_, i) => i);
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <svg viewBox="-200 -200 400 400" className="h-full w-full" fill="none" stroke="currentColor">
        <defs>
          <radialGradient id="circuit-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.45" />
            <stop offset="55%" stopColor="var(--accent-signal)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--accent-signal)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle r="150" fill="url(#circuit-glow)" stroke="none" className="glow-orb" />

        <g style={{ animation: "spin-slow 160s linear infinite", transformOrigin: "center" }} strokeWidth="0.6" opacity="0.65">
          <circle r="190" />
          <circle r="182" strokeDasharray="6 4" />
          {ticks.map((i) => (
            <line key={i} x1="0" y1="-182" x2="0" y2={i % 4 === 0 ? -170 : -176} transform={`rotate(${i * 7.5})`} />
          ))}
        </g>

        {/* Constellation of nodes joined by right-angle traces */}
        <g style={{ animation: "spin-slow-reverse 110s linear infinite", transformOrigin: "center" }} strokeWidth="0.8" opacity="0.7">
          <circle r="140" strokeDasharray="2 6" />
          {nodes.map((i) => {
            const a = (i * 30 * Math.PI) / 180;
            const r = i % 2 ? 140 : 104;
            const x = Math.sin(a) * r;
            const y = -Math.cos(a) * r;
            return (
              <g key={i}>
                <path d={`M ${Math.sin(a) * 60} ${-Math.cos(a) * 60} L ${Math.sin(a) * (r - 14)} ${-Math.cos(a) * (r - 14)}`} />
                <rect x={x - 4} y={y - 4} width="8" height="8" rx="1.5" fill="currentColor" fillOpacity="0.5" />
              </g>
            );
          })}
        </g>

        <g style={{ animation: "spin-slow 70s linear infinite", transformOrigin: "center" }} strokeWidth="0.7" opacity="0.5">
          <path d="M-70 -70 H0 V-30 H70 V30 H0 V70 H-70 V0" />
          <path d="M70 -70 V-40 H30 M-70 70 V40 H-30" />
          <circle r="80" strokeDasharray="1 4" />
        </g>

        <g strokeWidth="1" opacity="0.9">
          <rect x="-26" y="-26" width="52" height="52" rx="8" />
          <rect x="-14" y="-14" width="28" height="28" rx="4" fill="currentColor" fillOpacity="0.2" />
          {[-18, 0, 18].map((p) => (
            <g key={p}>
              <line x1={p} y1="-26" x2={p} y2="-36" />
              <line x1={p} y1="26" x2={p} y2="36" />
              <line x1="-26" y1={p} x2="-36" y2={p} />
              <line x1="26" y1={p} x2="36" y2={p} />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
