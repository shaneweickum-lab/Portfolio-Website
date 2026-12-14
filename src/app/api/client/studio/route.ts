import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { SCENARIO_BY_ID } from "@/data/seeker-scenarios";
import { resolveSpreadFor } from "@/lib/spread-server";
import { SPREAD_BY_ID, type Spread } from "@/data/spreads";
import { UUID_RE } from "@/lib/validate";
import { cleanNew, MAX_SESSIONS } from "@/lib/studio";
import { drawCards } from "@/lib/studio-draw";

const LIST_COLS = "id, seeker_name, question, spread, reversals, quiz, completed_at, created_at, spread_def";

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
  const db = supabaseServer();

  // A reading that belongs to a shared one takes its seeker, question and spread from the invitation.
  let pairId: string | null = null;
  let pairDef: Spread | null = null;
  let scenarioId: number | null = null;
  let input = body;
  const rawPair = (body as { pair_id?: unknown } | null)?.pair_id;
  if (rawPair) {
    if (typeof rawPair !== "string" || !UUID_RE.test(rawPair)) return NextResponse.json({ error: "Invalid shared reading" }, { status: 400 });
    const { data: pair } = await db.from("studio_pairs").select("*").eq("id", rawPair).maybeSingle();
    const mine = pair && (pair.owner_id === session.clientId || pair.partner_id === session.clientId);
    if (!pair || !mine || pair.status !== "active") return NextResponse.json({ error: "That shared reading is not open yet" }, { status: 409 });
    if (pair.mode === "for_friend" && pair.owner_id !== session.clientId) return NextResponse.json({ error: "In this reading your friend reads for you" }, { status: 403 });
    pairId = pair.id;
    pairDef = pair.spread_def ?? null;
    scenarioId = pair.scenario_id ?? null;
    input = { seeker_name: pair.seeker_name, question: pair.question, spread: pair.spread, reversals: pair.reversals };
  }
  // A random practice seeker: the name and question come from our list, whatever was sent.
  const rawScenario = (body as { scenario_id?: unknown } | null)?.scenario_id;
  if (!pairId && rawScenario !== undefined && rawScenario !== null) {
    const sc = typeof rawScenario === "number" ? SCENARIO_BY_ID[rawScenario] : undefined;
    if (!sc) return NextResponse.json({ error: "Unknown practice seeker" }, { status: 400 });
    scenarioId = sc.id;
    input = { ...(input as object), seeker_name: sc.name, question: sc.question };
  }
  const c = cleanNew(input);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const { count } = await db.from("studio_sessions").select("id", { count: "exact", head: true }).eq("client_id", session.clientId);
  if ((count ?? 0) >= MAX_SESSIONS) return NextResponse.json({ error: `You can keep up to ${MAX_SESSIONS} readings. Delete an old one first.` }, { status: 409 });

  // A custom spread is copied into the reading, so editing or deleting it later never changes this reading.
  let def: Spread | null = pairDef;
  if (!pairDef) {
    const r = await resolveSpreadFor(session.clientId, c.value.spread);
    if (!r) return NextResponse.json({ error: "Choose a spread" }, { status: 400 });
    def = r.def;
  }
  const count2 = def ? def.positions.length : SPREAD_BY_ID[c.value.spread].positions.length;
  const cards = drawCards(count2, c.value.reversals);
  const { data, error: e } = await db.from("studio_sessions").insert({ client_id: session.clientId, ...c.value, spread_def: def, scenario_id: scenarioId, cards, pair_id: pairId }).select("*").single();
  if (e?.code === "23505") return NextResponse.json({ error: "You have already started your reading for this one", code: "already_started" }, { status: 409 });
  if (e || !data) return NextResponse.json({ error: "Failed to start the reading" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
