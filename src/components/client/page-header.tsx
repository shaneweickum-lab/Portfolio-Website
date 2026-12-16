import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-signal/10 pb-6 lg:pb-7">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">✦ {eyebrow}</p>}
        <h1 className="font-display text-4xl font-semibold text-gilded sm:text-5xl lg:text-[2.9rem]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
