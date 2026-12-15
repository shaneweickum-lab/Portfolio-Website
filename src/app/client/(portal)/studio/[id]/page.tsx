"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { StudioSession, type StudioRow } from "@/components/studio/studio-session";

export default function StudioReadingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<StudioRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<StudioRow>(`/api/client/studio/${id}`)
      .then((d) => !cancelled && setRow(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load this reading"));
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div>
      <Link href="/client/studio" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; All readings</Link>
      <PageHeader eyebrow="Divination Studio" title="Your reading" />
      {error ? <ErrorNote message={error} /> : !row ? <PageSkeleton /> : <StudioSession initial={row} />}
    </div>
  );
}
