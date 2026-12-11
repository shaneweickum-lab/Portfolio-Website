"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/client/api";

export function EnrollButton({ slug, className = "btn-gold" }: { slug: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enroll() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/client/courses/${slug}/enroll`, { method: "POST" });
      router.push(`/client/learning/${slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not enrol you right now");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={enroll} disabled={busy} className={className}>
        {busy ? "Opening the doors…" : "Enrol for free"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
