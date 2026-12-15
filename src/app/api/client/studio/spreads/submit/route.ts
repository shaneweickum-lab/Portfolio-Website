import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { getProfile } from "@/lib/community";
import { rateLimit } from "@/lib/rate-limit";
import { sendAdminPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSpreadDef, MAX_NOTE, MAX_PENDING_SUBMISSIONS } from "@/lib/spread-def";
import { UUID_RE } from "@/lib/validate";

const COLS = "id, name, blurb, positions, note, status, review_note, created_at, reviewed_at";

/** The member's own submissions, newest first, with the owner's note on any that were declined. */
export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: e } = await supabaseServer().from("spread_submissions").select(COLS).eq("client_id", session.clientId).order("created_at", { ascending: false }).limit(100);
  if (e) return NextResponse.json({ error: "Could not load your submissions" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Sends a copy of one of the member's spreads to the owner for review. Later edits do not change the copy. */
export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "spread-submit", 10, 60 * 60_000);
  if (limited) return limited;
  let body: { spread_id?: unknown; note?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body.spread_id !== "string" || !UUID_RE.test(body.spread_id)) return NextResponse.json({ error: "Choose one of your spreads" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > MAX_NOTE) return NextResponse.json({ error: `The note can be up to ${MAX_NOTE} characters` }, { status: 400 });

  const profile = await getProfile(session.clientId);
  if (profile?.suspended) return NextResponse.json({ error: "Your community access is paused. Please contact Shane." }, { status: 403 });

  const db = supabaseServer();
  const { data: spread } = await db.from("custom_spreads").select("name, blurb, positions").eq("id", body.spread_id).eq("client_id", session.clientId).maybeSingle();
  if (!spread) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  const c = cleanSpreadDef(spread);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const { data: pending } = await db.from("spread_submissions").select("id, name").eq("client_id", session.clientId).eq("status", "pending");
  if ((pending?.length ?? 0) >= MAX_PENDING_SUBMISSIONS) return NextResponse.json({ error: `You have ${MAX_PENDING_SUBMISSIONS} spreads waiting for review. Please wait for a decision before sending more.` }, { status: 409 });
  if ((pending ?? []).some((p) => p.name.toLowerCase() === c.value.name.toLowerCase())) return NextResponse.json({ error: "A spread with this name is already waiting for review" }, { status: 409 });

  const { data, error: e } = await db.from("spread_submissions").insert({ client_id: session.clientId, ...c.value, note }).select(COLS).single();
  if (e || !data) return NextResponse.json({ error: "Could not send the spread" }, { status: 500 });
  after(() => sendAdminPush("reports", { title: "A spread is waiting for review", body: `"${c.value.name}" was submitted for the community.`, url: "/admin/spreads", tag: "spread-submissions" }));
  return NextResponse.json(data, { status: 201 });
}
