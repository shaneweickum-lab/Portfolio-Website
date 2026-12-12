/**
 * A smoke-cleansing bowl: a shell resting on a stand, a smouldering bundle and slow wisps of smoke
 * curling up into a ring of sacred geometry. Decorative only. Pure SVG + CSS.
 */
export function RitualBowl({ className = "" }: { className?: string }) {
  const wisps = [
    { d: "M100 118 C 86 98, 114 84, 98 64 S 90 30, 104 10", delay: "0s", dur: "7s" },
    { d: "M106 120 C 122 100, 94 86, 112 66 S 124 34, 108 14", delay: "2.3s", dur: "8s" },
    { d: "M96 120 C 80 104, 100 90, 86 72 S 76 44, 90 22", delay: "4.6s", dur: "7.5s" },
  ];
  const sparks = [[84, 108], [116, 104], [100, 96], [92, 88], [110, 80]];
  return (
    <div aria-hidden className={`ritual-bowl pointer-events-none select-none ${className}`}>
      <svg viewBox="30 0 140 236" className="h-full w-full overflow-visible" fill="none">
        <defs>
          <radialGradient id="rb-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent-ember)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--accent-ember)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rb-shell" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.9" />
            <stop offset="45%" stopColor="var(--accent-signal)" stopOpacity="0.75" />
            <stop offset="100%" stopColor="var(--accent-ember)" stopOpacity="0.55" />
          </linearGradient>
          <filter id="rb-blur" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
        </defs>

        {/* Sacred geometry the smoke rises into */}
        <g className="ritual-ring" stroke="var(--accent-signal)" strokeWidth="0.6" opacity="0.5">
          <circle cx="100" cy="70" r="62" strokeDasharray="1 4" />
          <circle cx="100" cy="70" r="48" />
          <polygon points="100,22 141.6,94 58.4,94" />
          <polygon points="100,118 141.6,46 58.4,46" />
        </g>

        {/* Smoke */}
        <g filter="url(#rb-blur)" strokeLinecap="round">
          {wisps.map((w, i) => (
            <path key={i} d={w.d} className="ritual-wisp" stroke="var(--accent-bright)" strokeWidth={4 - i * 0.7}
              style={{ animationDelay: w.delay, animationDuration: w.dur }} />
          ))}
        </g>
        {sparks.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.3" fill="var(--accent-bright)" className="ritual-spark" style={{ animationDelay: `${i * 0.9}s` }} />
        ))}

        {/* Ember glow */}
        <ellipse cx="100" cy="128" rx="46" ry="26" fill="url(#rb-glow)" className="ritual-ember" />

        {/* Bundle of dried herbs: leaves bound with red thread, the tip smouldering */}
        <g transform="rotate(-28 100 150)">
          <path d="M100 116 C 86 122, 86 140, 94 170 L 106 170 C 114 140, 114 122, 100 116Z" fill="var(--surface-muted)" stroke="var(--accent-signal)" strokeOpacity="0.8" strokeWidth="0.9" />
          <g stroke="var(--accent-signal)" strokeOpacity="0.55" strokeWidth="0.7" fill="none">
            <path d="M100 120 L 100 168" />
            <path d="M100 128 l -7 -5 M100 128 l 7 -5 M100 138 l -9 -6 M100 138 l 9 -6 M100 148 l -8 -6 M100 148 l 8 -6" />
          </g>
          <path d="M92 156 l16 4 M92 161 l16 -4 M93 166 l14 0" stroke="var(--accent-ember)" strokeWidth="1.1" />
          <ellipse cx="100" cy="118" rx="6" ry="4" fill="var(--accent-bright)" className="ritual-ember" />
        </g>

        {/* Shell */}
        <path d="M44 158 C 52 196, 148 196, 156 158 C 140 168, 60 168, 44 158Z" fill="url(#rb-shell)" opacity="0.92" />
        <path d="M44 158 C 60 168, 140 168, 156 158" stroke="var(--accent-bright)" strokeOpacity="0.8" strokeWidth="1" />
        <g stroke="var(--background)" strokeOpacity="0.35" strokeWidth="0.8">
          <path d="M70 166 C 74 176, 80 184, 88 188" />
          <path d="M100 168 L 100 190" />
          <path d="M130 166 C 126 176, 120 184, 112 188" />
        </g>

        {/* Stand */}
        <path d="M78 190 L 70 214 M122 190 L 130 214 M100 192 L 100 218" stroke="var(--accent-signal)" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="100" cy="222" rx="54" ry="6" fill="var(--accent-signal)" fillOpacity="0.08" stroke="var(--accent-signal)" strokeOpacity="0.3" strokeWidth="0.6" />
      </svg>
    </div>
  );
}
