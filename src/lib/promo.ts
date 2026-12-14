import { supabaseServer } from "@/lib/supabase/server";

export interface PromoRow {
  id: string; code: string; description: string | null; kind: "free" | "percent" | "amount"; value: number | string;
  applies_to: "course" | "appointment" | "access"; service_id: string | null;
  course_id: string | null; max_uses: number | null; uses: number; expires_at: string | null; active: boolean; created_at: string;
}

export const CODE_RE = /^[A-Z0-9_-]{3,32}$/;
export const normalizeCode = (raw: unknown) => (typeof raw === "string" ? raw.trim().toUpperCase().replace(/\s+/g, "") : "");

const cents = (n: number) => Math.round(n * 100) / 100;

/** The price after a code. Never below zero; a percent or amount that covers the whole price makes the course free. */
export function priceWith(kind: PromoRow["kind"], value: number, price: number): number {
  if (kind === "free") return 0;
  if (kind === "percent") return Math.max(0, cents(price * (1 - Math.min(value, 100) / 100)));
  return Math.max(0, cents(price - value));
}

export type PromoCheck = { ok: true; promo: PromoRow; final: number } | { ok: false; error: string };

export type PromoTarget =
  | { type: "course"; course: { id: string; price_usd: number | string | null } }
  | { type: "appointment"; service: { id: string; price_usd: number | string | null } }
  | { type: "access" };

/** Looks a code up for one client and what it is being used on. The messages are what the person sees. */
export async function checkCode(rawCode: unknown, target: PromoTarget, clientId: string): Promise<PromoCheck> {
  const code = normalizeCode(rawCode);
  if (!CODE_RE.test(code)) return { ok: false, error: "That code is not valid" };
  const db = supabaseServer();
  const { data: promo } = await db.from("promo_codes").select("*").eq("code", code).maybeSingle();
  if (!promo || !promo.active) return { ok: false, error: "That code is not valid" };
  if (promo.applies_to !== target.type) {
    return { ok: false, error: `That code is for ${promo.applies_to === "course" ? "a course" : promo.applies_to === "appointment" ? "a session booking" : "Friends access"}, not here` };
  }
  if (promo.expires_at && new Date(promo.expires_at) <= new Date()) return { ok: false, error: "That code has expired" };
  if (promo.max_uses !== null && promo.uses >= promo.max_uses) return { ok: false, error: "That code has been fully used" };
  let price = 0;
  if (target.type === "course") {
    if (promo.course_id && promo.course_id !== target.course.id) return { ok: false, error: "That code is for a different course" };
    price = Number(target.course.price_usd ?? 0);
    if (price <= 0) return { ok: false, error: "This course is already free" };
  } else if (target.type === "appointment") {
    if (promo.service_id && promo.service_id !== target.service.id) return { ok: false, error: "That code is for a different service" };
    price = Number(target.service.price_usd ?? 0);
    if (price <= 0) return { ok: false, error: "This session is already free" };
  }
  const { data: used } = await db.from("promo_redemptions").select("id").eq("code_id", promo.id).eq("client_id", clientId).maybeSingle();
  if (used) return { ok: false, error: "You have already used that code" };
  return { ok: true, promo: promo as PromoRow, final: target.type === "access" ? 0 : priceWith(promo.kind, Number(promo.value), price) };
}

export const checkPromo = (rawCode: unknown, course: { id: string; price_usd: number | string | null }, clientId: string) =>
  checkCode(rawCode, { type: "course", course }, clientId);

/** Gives back the use of any code whose booking was cancelled (by the client, Shane, or the unpaid-hold timeout). */
export async function releaseCancelledAppointmentCodes() {
  const db = supabaseServer();
  const { data } = await db.from("promo_redemptions")
    .select("id, code_id, appointment:appointments!inner(status)").not("appointment_id", "is", null).eq("appointment.status", "cancelled");
  for (const r of data ?? []) {
    const { error } = await db.from("promo_redemptions").delete().eq("id", r.id);
    if (!error) await db.rpc("promo_give_back_use", { p_id: r.code_id });
  }
}

/** Friends access: a grant, a paid course, or a confirmed session. */
export async function hasCommunityAccess(clientId: string): Promise<boolean> {
  const db = supabaseServer();
  const [g, e, a] = await Promise.all([
    db.from("community_grants").select("client_id").eq("client_id", clientId).maybeSingle(),
    db.from("enrollments").select("id").eq("client_id", clientId).eq("status", "active").gt("amount_usd", 0).limit(1),
    db.from("appointments").select("id").eq("client_id", clientId).in("status", ["confirmed", "completed"]).gt("amount_usd", 0).limit(1),
  ]);
  return !!g.data || !!e.data?.length || !!a.data?.length;
}

export function describe(p: Pick<PromoRow, "kind" | "value">): string {
  return p.kind === "free" ? "Free access" : p.kind === "percent" ? `${Number(p.value)}% off` : `$${Number(p.value).toFixed(2)} off`;
}
