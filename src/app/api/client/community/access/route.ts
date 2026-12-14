import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { checkCode, hasCommunityAccess } from "@/lib/promo";

/** Unlocks Friends with an invitation code. */
export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "access-code", 10, 10 * 60_000);
  if (limited) return limited;
  let b: { code?: unknown } = {};
  try { b = await request.json(); } catch { /* empty */ }
  if (await hasCommunityAccess(session.clientId)) return NextResponse.json({ ok: true, access: true });
  const check = await checkCode(b.code, { type: "access" }, session.clientId);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  const db = supabaseServer();
  const { error: redErr } = await db.from("promo_redemptions").insert({ code_id: check.promo.id, client_id: session.clientId, amount_before: 0, amount_after: 0 });
  if (redErr) return NextResponse.json({ error: "You have already used that code" }, { status: 409 });
  const { data: taken } = await db.rpc("promo_take_use", { p_id: check.promo.id });
  if (!taken) {
    await db.from("promo_redemptions").delete().eq("code_id", check.promo.id).eq("client_id", session.clientId);
    return NextResponse.json({ error: "That code has been fully used" }, { status: 409 });
  }
  await db.from("community_grants").upsert({ client_id: session.clientId, source: "promo", code_id: check.promo.id });
  return NextResponse.json({ ok: true, access: true });
}
