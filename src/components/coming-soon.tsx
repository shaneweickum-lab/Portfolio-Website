export function ComingSoonTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block border border-signal/35 px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.28em] text-signal ${className}`}>
      Coming soon
    </span>
  );
}
