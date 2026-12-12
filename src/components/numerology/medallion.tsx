/** A gilded ring holding a number. `compound` shows karmic debt or a master's root, e.g. 13/4. */
export function Medallion({ n, compound, size = "md", className = "" }: { n: number | string; compound?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = size === "lg" ? "h-28 w-28 text-6xl" : size === "sm" ? "h-12 w-12 text-2xl" : "h-20 w-20 text-4xl";
  return (
    <div className={`num-medallion relative flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-bright ${box} ${className}`}>
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full text-signal" fill="none" stroke="currentColor" aria-hidden>
        <circle r="47" strokeWidth="1" opacity="0.8" />
        <circle r="42" strokeWidth="0.5" strokeDasharray="1 3" opacity="0.6" />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} r="1.4" cx="0" cy="-47" transform={`rotate(${i * 40})`} fill="currentColor" stroke="none" />
        ))}
      </svg>
      <span className="relative leading-none">{n}</span>
      {compound ? <span className="absolute -bottom-2 rounded-full border border-signal/40 bg-background px-1.5 font-sans text-[10px] font-medium tracking-wider text-signal">{compound}</span> : null}
    </div>
  );
}
