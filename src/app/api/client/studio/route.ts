import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { SPREAD_BY_ID } from "@/data/spreads";
import { cleanNew, MAX_SESSIONS } from "@/lib/studio";
import { drawCards } from "@/lib/studio-draw";

const LIST_COLS = "id, seeker_name, question, spread, reversals, quiz, completed_at, created_at";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: e } = await supabaseServer()
    .from("studio_sessions").select(LIST_COLS).eq("client_id", session.clientId).order("created_at", { ascending: false }).limit(MAX_SESSIONS);
  if (e) return NextResponse.json({ error: "Failed to load your readings" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Starts a reading. The cards are drawn here, on the server, and stored: refreshing the page cannot re-roll them. */
export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "studio-write", 30, 10 * 60_000);
  if (limited) return limited;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanNew(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const db = supabaseServer();
  const { count } = await db.from("studio_sessions").select("id", { count: "exact", head: true }).eq("client_id", session.clientId);
  if ((count ?? 0) >= MAX_SESSIONS) return NextResponse.json({ error: `You can keep up to ${MAX_SESSIONS} readings. Delete an old one first.` }, { status: 409 });

  const cards = drawCards(SPREAD_BY_ID[c.value.spread].positions.length, c.value.reversals);
  const { data, error: e } = await db.from("studio_sessions").insert({ client_id: session.clientId, ...c.value, cards }).select("*").single();
  if (e || !data) return NextResponse.json({ error: "Failed to start the reading" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
