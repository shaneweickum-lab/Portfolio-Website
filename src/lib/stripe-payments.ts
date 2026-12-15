import type Stripe from "stripe";
import { clientWhen, pendingCount, sendAdminPush, sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { stripe, toCents } from "@/lib/stripe";
import { UUID_RE } from "@/lib/validate";

type Db = ReturnType<typeof supabaseServer>;
export type Outcome = "confirmed" | "restored" | "already-paid" | "refunded" | "mismatch" | "ignored" | "duplicate";

async function refund(paymentIntent: string | null, key: string) {
  if (!paymentIntent) return false;
  try { await stripe().refunds.create({ payment_intent: paymentIntent, reason: "duplicate" }, { idempotencyKey: key }); return true; }
  catch (e) { console.error("Stripe refund failed:", e); return false; }
}

const alert = async (title: string, body: string, id: string) =>
  sendAdminPush("bookings", { title, body, url: `/admin/appointments`, tag: `stripe-${id}`, badge: await pendingCount() });

/** A paid Checkout Session becomes a confirmed booking. Safe to run twice. */
export async function applyPaidSession(session: Stripe.Checkout.Session, db: Db = supabaseServer()): Promise<Outcome> {
  const id = session.metadata?.appointment_id ?? session.client_reference_id ?? "";
  if (!UUID_RE.test(id) || session.payment_status !== "paid") return "ignored";
  const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;

  const { data: a } = await db.from("appointments")
    .select("id, status, amount_usd, payment_method, stripe_payment_intent_id, client_id, scheduled_at, timezone, service:services(name)").eq("id", id).single();
  if (!a) return "ignored";
  // The amount that was paid must be exactly what the booking costs. Anything else is held for a human to look at.
  if (session.currency !== "usd" || session.amount_total !== toCents(a.amount_usd)) {
    await alert("Card payment needs review", `Payment amount did not match booking ${id.slice(0, 8)}.`, id);
    return "mismatch";
  }
  if (a.payment_method === "stripe" && a.stripe_payment_intent_id === pi && a.status !== "cancelled") return "already-paid";

  const service = (Array.isArray(a.service) ? a.service[0] : a.service) as { name: string } | null;
  const tellClient = () => sendClientPush(a.client_id, "sessions", {
    title: "Your session is confirmed ✦",
    body: `${service?.name ?? "Your session"} · ${clientWhen(a.scheduled_at, a.timezone)}`,
    url: "/client/appointments",
    tag: `appt-${id}`,
  });

  const now = new Date().toISOString();
  const paid = { payment_method: "stripe", stripe_checkout_session_id: session.id, stripe_payment_intent_id: pi, payment_received_at: now, updated_at: now };

  if (a.status === "pending_payment") {
    const { data } = await db.from("appointments").update({ ...paid, status: "confirmed" }).eq("id", id).eq("status", "pending_payment").select("id");
    if (data?.length) { await alert("Card payment received ✦", `Booking ${id.slice(0, 8)} is confirmed.`, id); await tellClient(); return "confirmed"; }
  }
  if (a.status === "cancelled") {
    // The hold ran out before payment arrived. Take the slot back if it is still free; otherwise refund in full.
    const { error } = await db.from("appointments")
      .update({ ...paid, status: "confirmed", cancelled_at: null, cancelled_by: null, cancel_reason: null }).eq("id", id).eq("status", "cancelled");
    if (!error) { await alert("Card payment received ✦", `Booking ${id.slice(0, 8)} was restored and confirmed.`, id); await tellClient(); return "restored"; }
    const ok = await refund(pi, `refund-late-${session.id}`);
    await alert("Card payment refunded", `Booking ${id.slice(0, 8)} expired and its time was taken${ok ? "; refunded in full" : "; REFUND FAILED, please refund in Stripe"}.`, id);
    return "refunded";
  }
  if (a.status === "confirmed" || a.status === "completed") {
    // Already paid another way (for example Cash App). Do not keep both payments.
    const ok = await refund(pi, `refund-dup-${session.id}`);
    await alert("Duplicate payment", `Booking ${id.slice(0, 8)} was already paid${ok ? "; card payment refunded" : "; REFUND FAILED, please refund in Stripe"}.`, id);
    return "refunded";
  }
  return "ignored";
}

/** Verified event in, outcome out. Each event id is applied once. */
export async function handleStripeEvent(event: Stripe.Event, db: Db = supabaseServer()): Promise<Outcome> {
  const { error } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (error?.code === "23505") return "duplicate";
  if (error) throw error;
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        return await applyPaidSession(event.data.object as Stripe.Checkout.Session, db);
      case "charge.refunded":
      case "charge.dispute.created": {
        const o = event.data.object as { payment_intent?: string | { id: string } | null; id?: string };
        const pi = typeof o.payment_intent === "string" ? o.payment_intent : o.payment_intent?.id;
        if (pi) {
          const { data: a } = await db.from("appointments").select("id").eq("stripe_payment_intent_id", pi).maybeSingle();
          if (a) await alert(event.type === "charge.refunded" ? "Card payment refunded" : "Card payment disputed", `Booking ${a.id.slice(0, 8)}: check Stripe.`, a.id);
        }
        return "ignored";
      }
      default:
        return "ignored";
    }
  } catch (e) {
    await db.from("stripe_events").delete().eq("id", event.id); // let Stripe retry
    throw e;
  }
}
