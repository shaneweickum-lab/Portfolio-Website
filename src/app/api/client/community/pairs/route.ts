import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { friendshipBetween, requireMember } from "@/lib/community";
import { SCENARIO_BY_ID } from "@/data/seeker-scenarios";
import { resolveSpreadFor } from "@/lib/spread-server";
import { cleanNew } from "@/lib/studio";
import { normalizeHandle } from "@/lib/community";

/** My shared readings, newest first, with where each one stands. */
export async function GET() {
  const { session, error } = await requireMember();
  if (error) return error;
  const me = session.clientId;
  const db = supabaseServer();
  const { data: pairs } = await db.from("studio_pairs").select("id, mode, owner_id, partner_id, status, seeker_name, question, spread, spread_def, created_at")
    .or(`owner_id.eq.${me},partner_id.eq.${me}`).neq("status", "declined").order("created_at", { ascending: false }).limit(50);
  const list = pairs ?? [];
  const otherIds = [...new Set(list.map((p) => (p.owner_id === me ? p.partner_id : p.owner_id)))];
  const [{ data: profiles }, { data: sessions }] = await Promise.all([
    otherIds.length ? db.from("member_profiles").select("client_id, handle, display_name").in("client_id", otherIds) : Promise.resolve({ data: [] }),
    list.length ? db.from("studio_sessions").select("id, pair_id, client_id, completed_at").in("pair_id", list.map((p) => p.id)) : Promise.resolve({ data: [] }),
  ]);
  const prof = new Map((profiles ?? []).map((p) => [p.client_id, p]));
  return NextResponse.json(list.map((p) => {
    const otherId = p.owner_id === me ? p.partner_id : p.owner_id;
    const mine = (sessions ?? []).find((s) => s.pair_id === p.id && s.client_id === me);
    const theirs = (sessions ?? []).find((s) => s.pair_id === p.id && s.client_id === otherId);
    return {
      id: p.id, mode: p.mode, role: p.owner_id === me ? "owner" : "partner", status: p.status, spread: p.spread, spread_def: p.spread_def ?? null, question: p.question, seeker_name: p.seeker_name, created_at: p.created_at,
      with: { handle: prof.get(otherId)?.handle ?? "", display_name: prof.get(otherId)?.display_name ?? "A member" },
      mine: mine ? (mine.completed_at ? "completed" : "started") : "none",
      theirs: theirs ? (theirs.completed_at ? "completed" : "started") : "none",
    };
  }));
}

/** Invite a friend to a shared reading. */
export async function POST(request: NextRequest) {
  const { session, profile, error } = await requireMember();
  if (error) return error;
  const limited = await rateLimit(request, "pair-create", 20, 60 * 60_000);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (body.mode !== "for_friend" && body.mode !== "same_scenario") return NextResponse.json({ error: "Choose how you want to read together" }, { status: 400 });

  const db = supabaseServer();
  const { data: target } = await db.from("member_profiles").select("client_id, display_name, suspended").eq("handle", normalizeHandle(body.handle)).maybeSingle();
  const f = target ? await friendshipBetween(session.clientId, target.client_id) : null;
  if (!target || target.suspended || !f || f.status !== "accepted") return NextResponse.json({ error: "You can only read with a friend" }, { status: 403 });

  let seeker = body.mode === "for_friend" ? target.display_name : body.seeker_name;
  let question = body.question;
  let scenarioId: number | null = null;
  if (body.scenario_id !== undefined && body.scenario_id !== null) {
    const sc = body.mode === "same_scenario" && typeof body.scenario_id === "number" ? SCENARIO_BY_ID[body.scenario_id] : undefined;
    if (!sc) return NextResponse.json({ error: "A random seeker is only for reading the same scenario" }, { status: 400 });
    seeker = sc.name; question = sc.question; scenarioId = sc.id;
  }
  const c = cleanNew({ seeker_name: seeker, question, spread: body.spread, reversals: body.reversals });
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  const r = await resolveSpreadFor(session.clientId, c.value.spread);
  if (!r) return NextResponse.json({ error: "Choose a spread" }, { status: 400 });
  const { data, error: e } = await db.from("studio_pairs").insert({ mode: body.mode, owner_id: session.clientId, partner_id: target.client_id, ...c.value, spread_def: r.def, scenario_id: scenarioId }).select("id").single();
  if (e || !data) return NextResponse.json({ error: "Could not send the invitation" }, { status: 500 });
  after(() => sendClientPush(target.client_id, "friends", { title: "An invitation to read together", body: `${profile.display_name} invited you to a shared reading.`, url: `/client/studio/together/${data.id}`, tag: `pair-${data.id}` }));
  return NextResponse.json({ id: data.id }, { status: 201 });
}
