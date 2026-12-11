"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";

export function useLibrary<T>(url: string) {
  const [state, setState] = useState<{ data: T[] | null; error: boolean }>({ data: null, error: false });

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("bad response");
        return r.json();
      })
      .then((json) => {
        if (!cancelled) setState({ data: Array.isArray(json) ? json : [], error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ data: null, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return { data: state.data, error: state.error, loading: state.data === null && !state.error };
}

export function LibraryHeader({
  icon,
  title,
  blurb,
  count,
  countLabel,
}: {
  icon: ReactNode;
  title: string;
  blurb: string;
  count?: number | null;
  countLabel?: string;
}) {
  return (
    <section className="relative overflow-hidden px-6 pb-12 pt-14 md:pt-20">
      <div className="mx-auto max-w-5xl text-center">
        <Link href="/grimoire" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> The Grimoire
        </Link>
        <Reveal>
          <div className="font-runic mx-auto mb-4 flex h-16 w-16 items-center justify-center text-5xl text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.65)]">
            {icon}
          </div>
          <h1 className="text-gilded break-words text-4xl font-semibold sm:text-5xl md:text-6xl">{title}</h1>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">{blurb}</p>
          {typeof count === "number" && count > 0 && (
            <p className="eyebrow mt-6">
              {count} {countLabel ?? "entries"} in the library
            </p>
          )}
        </Reveal>
        <div className="divider-ornate mx-auto mt-10 max-w-md" aria-hidden>
          <span>✦</span>
        </div>
      </div>
    </section>
  );
}

export function SkeletonGrid({ count = 6, cols = "md:grid-cols-2 lg:grid-cols-3" }: { count?: number; cols?: string }) {
  return (
    <div className={`grid grid-cols-1 gap-5 ${cols}`} role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="arcane-card static h-44 animate-pulse p-6">
          <div className="h-3 w-1/3 rounded bg-signal/15" />
          <div className="mt-4 h-6 w-2/3 rounded bg-signal/10" />
          <div className="mt-6 h-3 w-full rounded bg-surface-muted" />
          <div className="mt-2 h-3 w-4/5 rounded bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <Reveal>
      <div className="arcane-card static mx-auto max-w-xl px-8 py-14 text-center">
        {icon ?? <div className="mb-4 text-3xl text-signal">✦</div>}
        <h2 className="font-display text-2xl text-foreground">{title}</h2>
        <p className="mt-3 text-muted">{children}</p>
      </div>
    </Reveal>
  );
}

export function ErrorState({ what }: { what: string }) {
  return (
    <div className="arcane-card static mx-auto max-w-xl border-danger/40 px-8 py-12 text-center" role="alert">
      <h2 className="font-display text-2xl text-danger">The pages would not open</h2>
      <p className="mt-3 text-muted">We could not load the {what} just now. Please refresh and try again in a moment.</p>
    </div>
  );
}

export function KeywordChips({ words, max = 3 }: { words?: string[] | null; max?: number }) {
  if (!words?.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {words.slice(0, max).map((w) => (
        <li key={w} className="rounded-full border border-signal/25 bg-signal/5 px-2.5 py-0.5 text-xs text-ember">
          {w}
        </li>
      ))}
    </ul>
  );
}
