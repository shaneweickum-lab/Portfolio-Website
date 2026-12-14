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
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ label: string; final: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState<string | null>(null);
  const shown = applied ? applied.final : price;
  const paid = shown > 0;

  async function applyCode() {
    setCodeMsg(null);
    setApplied(null);
    try {
      const r = await api<{ label: string; final: number }>(`/api/client/courses/${slug}/promo`, { method: "POST", body: JSON.stringify({ code }) });
      setApplied(r);
    } catch (e) {
      setCodeMsg(e instanceof Error ? e.message : "That code could not be checked");
    }
  }

  async function enroll() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<EnrollResult>(`/api/client/courses/${slug}/enroll`, { method: "POST", body: JSON.stringify({ code: applied ? code : undefined }) });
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
    return <PaymentPanel courseTitle={title ?? pending.course.title} amount={pending.amount_usd ?? shown} paymentUrl={pending.payment_url} email={email} />;
  }

  return (
    <div>
      <button type="button" onClick={enroll} disabled={busy} className={className}>
        {busy ? "Opening the doors…" : paid ? `Buy this course · $${shown.toFixed(2)}` : "Enrol for free"}
      </button>
      {price > 0 ? (
        <div className="mt-3">
          {!codeOpen ? (
            <button type="button" className="text-xs text-ember underline-offset-2 hover:text-bright hover:underline" onClick={() => setCodeOpen(true)}>Have a code?</button>
          ) : (
            <div>
              <div className="flex gap-2">
                <input aria-label="Promo code" className="field !py-2 text-sm uppercase" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setApplied(null); }} maxLength={32} placeholder="Enter your code" autoComplete="off" />
                <button type="button" className="btn-ghost btn-sm shrink-0" disabled={!code.trim()} onClick={applyCode}>Apply</button>
              </div>
              {applied ? <p className="mt-2 text-sm text-bright" role="status">{applied.label}: {applied.final > 0 ? `now $${applied.final.toFixed(2)}` : "this course is free for you"}</p> : null}
              {codeMsg ? <p className="mt-2 text-sm text-danger" role="alert">{codeMsg}</p> : null}
            </div>
          )}
        </div>
      ) : null}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
