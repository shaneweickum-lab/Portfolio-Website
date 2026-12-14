import { supabaseServer } from "@/lib/supabase/server";

export interface PromoRow {
  id: string; code: string; description: string | null; kind: "free" | "percent" | "amount"; value: number | string;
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

/** Looks a code up for one client and course. The messages are what the student sees. */
export async function checkPromo(rawCode: unknown, course: { id: string; price_usd: number | string | null }, clientId: string): Promise<PromoCheck> {
  const code = normalizeCode(rawCode);
  if (!CODE_RE.test(code)) return { ok: false, error: "That code is not valid" };
  const db = supabaseServer();
  const { data: promo } = await db.from("promo_codes").select("*").eq("code", code).maybeSingle();
  if (!promo || !promo.active) return { ok: false, error: "That code is not valid" };
  if (promo.expires_at && new Date(promo.expires_at) <= new Date()) return { ok: false, error: "That code has expired" };
  if (promo.max_uses !== null && promo.uses >= promo.max_uses) return { ok: false, error: "That code has been fully used" };
  if (promo.course_id && promo.course_id !== course.id) return { ok: false, error: "That code is for a different course" };
  const { data: used } = await db.from("promo_redemptions").select("id").eq("code_id", promo.id).eq("client_id", clientId).maybeSingle();
  if (used) return { ok: false, error: "You have already used that code" };
  const price = Number(course.price_usd ?? 0);
  if (price <= 0) return { ok: false, error: "This course is already free" };
  return { ok: true, promo: promo as PromoRow, final: priceWith(promo.kind, Number(promo.value), price) };
}

export function describe(p: Pick<PromoRow, "kind" | "value">): string {
  return p.kind === "free" ? "Free access" : p.kind === "percent" ? `${Number(p.value)}% off` : `$${Number(p.value).toFixed(2)} off`;
}
