"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard } from "lucide-react";

/**
 * "Pay by card" for a reserved course or session (`endpoint` starts the checkout). Shown only once card payments are switched on for the site. For a course, coming back from
 * Stripe (?paid=<returnId>) the course unlocks as soon as the payment is confirmed, so this checks every few seconds.
 */
export function PayByCard({ endpoint, amount, returnId }: { endpoint: string; amount: number; returnId?: string }) {
  const slug = returnId ?? "";
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [returned, setReturned] = useState<"paid" | "canceled" | null>(null);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    fetch("/api/payments/config").then((r) => (r.ok ? r.json() : null)).then((d) => setOn(Boolean(d?.card))).catch(() => {});
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address after load
    if (slug && q.get("paid") === slug) setReturned("paid"); else if (slug && q.get("canceled") === slug) setReturned("canceled");
  }, [slug]);

  useEffect(() => {
    if (returned !== "paid") return;
    let n = 0;
    const t = window.setInterval(() => {
      router.refresh();
      if (++n >= 20) { window.clearInterval(t); setWaited(true); }
    }, 3000);
    return () => window.clearInterval(t);
  }, [returned, router]);

  async function pay() {
    setBusy(true); setError("");
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.url) { window.location.assign(d.url); return; }
      setError(d.error || "Card payment is unavailable right now. You can pay with Cash App instead.");
    } catch { setError("Card payment is unavailable right now. You can pay with Cash App instead."); }
    setBusy(false);
  }

  if (returned === "paid") {
    return (
      <p role="status" className="mt-4 rounded-lg border border-signal/30 bg-signal/10 p-3 text-sm text-foreground">
        {waited
          ? "Your payment is being confirmed. The course will appear here shortly. If it has not within a few minutes, contact Shane."
          : "Thank you. Your card payment was received and your course is unlocking…"}
      </p>
    );
  }
  if (!on) return null;
  return (
    <div className="mt-4">
      {returned === "canceled" ? <p className="mb-2 text-sm text-muted">No payment was taken. You can try again whenever you like.</p> : null}
      <button type="button" className="btn-gold" onClick={pay} disabled={busy}>
        <CreditCard size={16} aria-hidden /> {busy ? "Opening secure checkout…" : `Pay by card · $${amount.toFixed(2)}`}
      </button>
      {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
      <p className="mt-2 text-xs text-faint">Secure checkout by Stripe. Or pay with Cash App below.</p>
    </div>
  );
}
