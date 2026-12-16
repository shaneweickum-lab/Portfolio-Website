import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { CircuitSigil } from "@/components/magic/circuit-sigil";

/** Page header shared by the Workshop's reading pages (Field Notes, Projects). */
export function WorkshopHeader({
  icon,
  eyebrow,
  title,
  blurb,
  count,
  countLabel,
}: {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  blurb: string;
  count?: number | null;
  countLabel?: string;
}) {
  return (
    <section className="relative overflow-hidden px-6 pb-12 pt-14 md:pt-20">
      <CircuitSigil className="pointer-events-none absolute left-1/2 top-6 aspect-square w-[min(110vw,640px)] -translate-x-1/2 text-signal opacity-15" />
      <div className="relative mx-auto max-w-5xl text-center">
        <Link href="/workshop" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> DreamWell Technology
        </Link>
        <Reveal>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.6)]">
            {icon}
          </div>
          <p className="eyebrow mb-3 justify-center">{eyebrow}</p>
          <h1 className="text-gilded break-words text-4xl font-semibold sm:text-5xl md:text-6xl">{title}</h1>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">{blurb}</p>
          {typeof count === "number" && count > 0 && (
            <p className="eyebrow mt-6 justify-center">
              {count} {countLabel ?? "entries"}
            </p>
          )}
        </Reveal>
      </div>
    </section>
  );
}
