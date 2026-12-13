import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Thanks({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  let status: string | null = null;
  if (ref && UUID_RE.test(ref)) {
    const { data } = await supabaseServer().from("appointments").select("status").eq("id", ref).maybeSingle();
    status = data?.status ?? null;
  }
  const confirmed = status === "confirmed" || status === "completed";
  return (
    <div className="px-6 pb-20 pt-24 text-center">
      <div className="mx-auto max-w-xl">
        <p className="eyebrow mb-4 justify-center">Payment</p>
        <h1 className="text-gilded text-4xl font-semibold md:text-5xl">{confirmed ? "Your session is confirmed" : "Thank you"}</h1>
        <p className="mt-5 text-lg text-muted">
          {confirmed
            ? "Your payment has been received and your time is reserved. A calendar link is available from your Sanctuary."
            : "Your payment is being confirmed. This usually takes a few moments, and your time stays reserved. You can close this page."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/client/appointments" className="btn-gold">Open my Sanctuary</Link>
          <Link href="/" className="btn-ghost">Return home</Link>
        </div>
      </div>
    </div>
  );
}
