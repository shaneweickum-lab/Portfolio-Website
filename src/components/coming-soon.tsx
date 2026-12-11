export function ComingSoonTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block rounded-full border border-signal/40 px-3 py-1 text-xs uppercase tracking-wider text-signal ${className}`}>
      Coming soon
    </span>
  );
}
