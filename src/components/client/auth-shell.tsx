import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/magic/reveal";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-12">
      <Reveal className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="eyebrow mb-3 justify-center">Sanctuary</p>
          <h1 className="font-display text-5xl font-semibold text-gilded">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
        </div>
        <div className="arcane-card static p-6 sm:p-8">{children}</div>
        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        <p className="mt-4 text-center text-sm">
          <Link href="/" className="inline-block py-2.5 text-ember hover:text-bright">&larr; Return to the site</Link>
        </p>
      </Reveal>
    </div>
  );
}
