"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote } from "@/components/client/page-header";
import { api, formatDay } from "@/components/client/api";
import { Sigil } from "@/components/magic/sigil";
import { CircuitSigil } from "@/components/magic/circuit-sigil";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Data {
  certificate: { id: string; issued_at: string };
  course: { title: string; slug: string; wing?: "spiritual" | "tech" };
  name: string;
}

// Hides the site chrome and swaps to a light page when printing / saving as PDF.
const PRINT_CSS = `
@media print {
  header, footer, nav, .no-print { display: none !important; }
  body { background: #fff !important; }
  body::before { display: none !important; }
  main { padding: 0 !important; }
  .certificate { box-shadow: none !important; border: 3px double #8a6d2f !important; background: #fff !important; color: #1c1a14 !important; }
  .certificate * { color: #1c1a14 !important; -webkit-text-fill-color: #1c1a14 !important; background: none !important; text-shadow: none !important; }
  .certificate svg { opacity: 0.12 !important; }
  @page { size: landscape; margin: 12mm; }
}
`;

export default function CertificatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<Data>(`/api/client/learning/${slug}/certificate`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load your certificate"));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorNote message={error} />
        <Link href={`/client/learning/${slug}`} className="btn-ghost">Back to the course</Link>
      </div>
    );
  }
  if (!data) return <PageSkeleton rows={2} />;

  const isTech = WORKSHOP && data.course.wing === "tech";
  const code = `${isTech ? "WS" : "DW"}-${data.certificate.id.slice(0, 8).toUpperCase()}`;

  return (
    <div>
      <style>{PRINT_CSS}</style>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/client/learning/${slug}`} className="max-md:!hidden eyebrow">← Back to the course</Link>
        <button type="button" onClick={() => window.print()} className="btn-gold btn-sm">
          <Printer size={14} /> Print or save as PDF
        </button>
      </div>

      <section
        aria-label="Certificate of completion"
        className="certificate arcane-card static relative overflow-hidden px-6 py-12 text-center sm:px-16 sm:py-16"
      >
        {isTech ? (
          <CircuitSigil className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(110%,620px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-15" />
        ) : (
          <Sigil className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(110%,620px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-15" />
        )}
        <div className="relative">
          <p className="eyebrow mb-4 justify-center">{isTech ? "DreamWell School of Artificial Intelligence" : "DreamWell School of Magick"}</p>
          <h1 className="font-display text-3xl font-semibold text-gilded sm:text-5xl">Certificate of Completion</h1>
          <p className="mt-8 text-muted">This certifies that</p>
          <p className="mt-3 break-words font-display text-4xl font-semibold text-foreground sm:text-6xl">{data.name}</p>
          <p className="mt-8 text-muted">has completed every lesson of</p>
          <p className="mt-3 break-words font-display text-2xl font-semibold text-gilded sm:text-4xl">{data.course.title}</p>
          <div className="divider-ornate my-10" />
          <div className="flex flex-col items-center justify-center gap-2 text-sm text-muted sm:flex-row sm:gap-10">
            <span>Awarded {formatDay(data.certificate.issued_at)}</span>
            <span className="tracking-widest">Certificate {code}</span>
          </div>
          <p className="mx-auto mt-8 max-w-md text-xs leading-relaxed text-faint">
            A record of study and reflection. It is not an accreditation or a professional qualification.
          </p>
        </div>
      </section>
    </div>
  );
}
