import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { checkCode, describe, normalizeCode } from "@/lib/promo";
import { normalizeEmail, UUID_RE } from "@/lib/validate";

/** Previews a code on a session price. Nothing is used up until the booking is made. */
export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "promo-check", 15, 10 * 60_000);
  if (limited) return limited;
  let b: { code?: unknown; service_id?: unknown; client_email?: unknown } = {};
  try { b = await request.json(); } catch { /* empty */ }
  if (typeof b.service_id !== "string" || !UUID_RE.test(b.service_id)) return NextResponse.json({ error: "Please choose a service" }, { status: 400 });
  const db = supabaseServer();
  const { data: service } = await db.from("services").select("id, price_usd").eq("id", b.service_id).eq("active", true).maybeSingle();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });
  // If this email already has an account, also catch "already used"; otherwise a fresh id (nothing used yet).
  const email = normalizeEmail(b.client_email);
  const { data: client } = email ? await db.from("clients").select("id").eq("email", email).maybeSingle() : { data: null };
  if (!normalizeCode(b.code)) return NextResponse.json({ error: "Enter a code" }, { status: 400 });
  const check = await checkCode(b.code, { type: "appointment", service }, client?.id ?? "00000000-0000-0000-0000-000000000000");
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  return NextResponse.json({ label: describe(check.promo), price: Number(service.price_usd), final: check.final });
}
