"use client";

import Link from "next/link";
import { PageHeader } from "@/components/client/page-header";
import { SpreadEditor } from "@/components/studio/spread-editor";

export default function NewSpreadPage() {
  return (
    <div>
      <Link href="/client/studio/spreads" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; Your spreads</Link>
      <PageHeader eyebrow="Spread editor" title="Design a spread" />
      <SpreadEditor />
    </div>
  );
}
