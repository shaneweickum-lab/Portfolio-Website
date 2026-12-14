"use client";

import Link from "next/link";
import { PageHeader } from "@/components/client/page-header";
import { StudioSession } from "@/components/studio/studio-session";

export default function NewStudioReadingPage() {
  return (
    <div>
      <Link href="/client/studio" className="mb-6 inline-block text-sm text-ember hover:text-bright">&larr; All readings</Link>
      <PageHeader eyebrow="Divination Studio" title="A new reading" subtitle="Read for a seeker: choose a spread, draw the cards, study them, and journal what you would tell them." />
      <StudioSession />
    </div>
  );
}
