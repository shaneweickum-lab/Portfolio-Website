"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { api } from "@/components/client/api";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { PageSkeleton } from "@/components/client/skeleton";
import { SpreadEditor, type EditableSpread } from "@/components/studio/spread-editor";

export default function EditSpreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<EditableSpread | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    api<EditableSpread>(`/api/client/studio/spreads/${id}`).then((r) => !off && setRow(r)).catch((e) => !off && setError(e instanceof Error ? e.message : "Could not load this spread"));
    return () => { off = true; };
  }, [id]);
  return (
    <div>
      <Link href="/client/studio/spreads" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; Your spreads</Link>
      <PageHeader eyebrow="Spread editor" title="Edit spread" />
      {error ? <ErrorNote message={error} /> : !row ? <PageSkeleton /> : <SpreadEditor initial={{ ...row, id }} />}
    </div>
  );
}
