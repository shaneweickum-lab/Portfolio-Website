"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/client/page-header";
import { JournalForm } from "@/components/client/journal-form";
import { api } from "@/components/client/api";
import { sparkleBurst } from "@/lib/magic-events";

export default function NewJournalEntryPage() {
  const router = useRouter();

  return (
    <div>
      <Link href="/client/journal" className="mb-6 inline-block text-sm text-ember hover:text-bright max-md:!hidden">
        &larr; Back to journal
      </Link>
      <PageHeader eyebrow="Reflect" title="New entry" subtitle="Record your thoughts, dreams and insights." />
      <JournalForm
        initial={{ title: "", content: "", mood: "", tags: "" }}
        submitLabel="Save entry"
        busyLabel="Saving…"
        onCancel={() => router.push("/client/journal")}
        onSubmit={async (v) => {
          await api("/api/client/journal", { method: "POST", body: JSON.stringify(v) });
          sparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 44);
          router.push("/client/journal");
          router.refresh();
        }}
      />
    </div>
  );
}
