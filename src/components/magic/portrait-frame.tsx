import fs from "node:fs";
import path from "node:path";
import Image from "next/image";

/** Drop a photo at public/portrait.jpg (portrait orientation, about 4:5) and it appears here at the next build. */
const PHOTO = "/portrait.jpg";
const hasPhoto = () => {
  try {
    return fs.existsSync(path.join(process.cwd(), "public", PHOTO));
  } catch {
    return false;
  }
};

export function PortraitFrame({ className = "", alt = "Shane Weickum" }: { className?: string; alt?: string }) {
  const photo = hasPhoto();
  return (
    <figure className={`portrait-frame ${className}`}>
      <div className="portrait-arch">
        {photo ? (
          <Image src={PHOTO} alt={alt} fill sizes="(min-width: 640px) 240px, 70vw" className="object-cover" priority />
        ) : (
          <svg viewBox="0 0 160 200" className="h-full w-full text-signal" fill="none" stroke="currentColor" role="img" aria-label={alt}>
            <defs>
              <radialGradient id="pf-glow" cx="50%" cy="42%" r="45%">
                <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--accent-bright)" stopOpacity="0" />
              </radialGradient>
              <mask id="pf-crescent">
                <rect x="0" y="0" width="160" height="200" fill="white" />
                <circle cx="92" cy="74" r="26" fill="black" />
              </mask>
            </defs>
            <rect width="160" height="200" fill="url(#pf-glow)" stroke="none" />
            <circle cx="80" cy="84" r="30" fill="var(--accent-bright)" fillOpacity="0.85" stroke="none" mask="url(#pf-crescent)" />
            <g strokeWidth="0.6" opacity="0.6">
              <circle cx="80" cy="84" r="44" />
              <polygon points="80,40 118,106 42,106" />
              <polygon points="80,128 118,62 42,62" />
            </g>
            {[[30, 40], [128, 46], [24, 120], [136, 132], [60, 30]].map(([x, y], i) => (
              <path key={i} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z" transform={`translate(${x} ${y})`} fill="var(--accent-bright)" stroke="none" className="tarot-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />
            ))}
            <text x="80" y="168" textAnchor="middle" fontSize="13" fill="var(--accent-bright)" stroke="none" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.12em" }}>SHANE</text>
          </svg>
        )}
      </div>
    </figure>
  );
}
