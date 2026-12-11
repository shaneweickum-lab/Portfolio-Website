"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/client/api";
import { PaymentPanel } from "@/components/learning/payment-panel";

interface EnrollResult {
  enrolled: boolean;
  pending?: boolean;
  course: { slug: string; title: string };
  amount_usd?: number;
  payment_url?: string;
}

/** Free courses enrol immediately; paid courses reserve a place and show how to pay. */
export function EnrollButton({
  slug,
  price = 0,
  title,
  email,
  className = "btn-gold",
}: {
  slug: string;
  price?: number;
  title?: string;
  email?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<EnrollResult | null>(null);
  const paid = price > 0;

  async function enroll() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<EnrollResult>(`/api/client/courses/${slug}/enroll`, { method: "POST" });
      if (r.pending && r.payment_url) {
        setPending(r);
        setBusy(false);
        router.refresh();
        return;
      }
      router.push(`/client/learning/${slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not enrol you right now");
      setBusy(false);
    }
  }

  if (pending?.payment_url) {
    return <PaymentPanel courseTitle={title ?? pending.course.title} amount={pending.amount_usd ?? price} paymentUrl={pending.payment_url} email={email} />;
  }

  return (
    <div>
      <button type="button" onClick={enroll} disabled={busy} className={className}>
        {busy ? "Opening the doors…" : paid ? `Buy this course · $${price.toFixed(2)}` : "Enrol for free"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
