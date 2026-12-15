"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { StudioSession, type PairScenario } from "@/components/studio/studio-session";

function NewReading() {
  const pairId = useSearchParams().get("pair");
  const [pair, setPair] = useState<PairScenario | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pairId) return;
    let cancelled = false;
    api<{ pair: PairScenario & { status: string } }>(`/api/client/community/pairs/${pairId}`)
      .then((r) => { if (cancelled) return; if (r.pair.status !== "active") setError("This shared reading is not open yet."); else setPair(r.pair); })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not open the shared reading"));
    return () => { cancelled = true; };
  }, [pairId]);

  if (error) return <ErrorNote message={error} />;
  if (pairId && !pair) return <PageSkeleton />;
  return <StudioSession pair={pair ?? undefined} />;
}

export default function NewStudioReadingPage() {
  return (
    <div>
      <Link href="/client/studio" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; All readings</Link>
      <PageHeader eyebrow="Divination Studio" title="A new reading" subtitle="Read for a seeker: choose a spread, draw the cards, study them, and journal what you would tell them." />
      <Suspense fallback={<PageSkeleton />}><NewReading /></Suspense>
    </div>
  );
}
