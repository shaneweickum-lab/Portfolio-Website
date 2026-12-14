import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { requireClient, clearSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

export async function DELETE(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;

  const limited = await rateLimit(request, "delete-account", 5, 15 * 60_000);
  if (limited) return limited;

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (!password) return NextResponse.json({ error: "Please enter your password to confirm" }, { status: 400 });

  const supabase = supabaseServer();
  const id = session.clientId;

  const { data: auth } = await supabase.from("auth_users").select("password_hash").eq("client_id", id).single();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await bcrypt.compare(password, auth.password_hash))) {
    return NextResponse.json({ error: "Password is incorrect" }, { status: 403 });
  }

  const fail = (what: string, e: unknown) => {
    console.error(`Account deletion failed at ${what}:`, e);
    return NextResponse.json({ error: "Could not delete your account. Please try again." }, { status: 500 });
  };

  // Personal content goes first; every step is safe to repeat if one fails.
  const entries = await supabase.from("journal_entries").delete().eq("client_id", id);
  if (entries.error) return fail("journal_entries", entries.error);
  const settings = await supabase.from("journal_settings").delete().eq("client_id", id);
  if (settings.error) return fail("journal_settings", settings.error);
  const codex = await supabase.from("codex_profiles").delete().eq("client_id", id);
  if (codex.error) return fail("codex_profiles", codex.error);
  const studio = await supabase.from("studio_sessions").delete().eq("client_id", id);
  if (studio.error) return fail("studio_sessions", studio.error);
  // Friends, chat and shared readings: what the person wrote, their friendships and their profile all go.
  for (const [what, op] of [
    ["chat_messages", supabase.from("chat_messages").delete().eq("sender_id", id)],
    ["chat_reads", supabase.from("chat_reads").delete().eq("client_id", id)],
    ["chat_reports", supabase.from("chat_reports").delete().eq("reporter_id", id)],
    ["studio_pairs", supabase.from("studio_pairs").delete().or(`owner_id.eq.${id},partner_id.eq.${id}`)],
    ["friendships", supabase.from("friendships").delete().or(`requester_id.eq.${id},addressee_id.eq.${id}`)],
    ["member_blocks", supabase.from("member_blocks").delete().or(`blocker_id.eq.${id},blocked_id.eq.${id}`)],
    ["custom_spreads", supabase.from("custom_spreads").delete().eq("client_id", id)],
    ["community_grants", supabase.from("community_grants").delete().eq("client_id", id)],
    ["member_profiles", supabase.from("member_profiles").delete().eq("client_id", id)],
  ] as const) {
    const r = await op;
    if (r.error) return fail(what, r.error);
  }
  const enrollments = await supabase.from("enrollments").delete().eq("client_id", id);
  if (enrollments.error) return fail("enrollments", enrollments.error);
  const passkeys = await supabase.from("passkeys").delete().eq("owner_kind", "client").eq("owner_id", id);
  if (passkeys.error) return fail("passkeys", passkeys.error);

  // Appointment history is kept for business records and refund review, so the
  // client row is anonymised rather than deleted when bookings exist.
  const { count, error: countError } = await supabase
    .from("appointments").select("id", { count: "exact", head: true }).eq("client_id", id);
  if (countError) return fail("appointment count", countError);

  if ((count ?? 0) > 0) {
    // What the client wrote or shared (their notes, birth details, their reading summary) goes; the dates, service,
    // amount and payment references stay as an anonymous business record.
    const scrub = await supabase.from("appointments")
      .update({ client_notes: null, numerology: null, reading_summary: null }).eq("client_id", id);
    if (scrub.error) return fail("scrub appointments", scrub.error);
    const anon = await supabase.from("clients").update({
      name: "Deleted account",
      email: `deleted+${randomUUID()}@invalid`,
      timezone: null,
      preferred_contact: null,
      notes: null,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (anon.error) return fail("anonymise client", anon.error);
    const authDel = await supabase.from("auth_users").delete().eq("client_id", id);
    if (authDel.error) return fail("auth_users", authDel.error);
  } else {
    // Cascades to auth_users.
    const del = await supabase.from("clients").delete().eq("id", id);
    if (del.error) return fail("client", del.error);
  }

  await clearSession();
  return NextResponse.json({ ok: true });
}
