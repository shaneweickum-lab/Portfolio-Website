import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { getProfile, requireMember } from "@/lib/community";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

/** One shared reading, with my reading and (when the rules allow) the other person's. */
export async function GET(_r: NextRequest, { params }: Ctx) {
  const { session, error } = await requireMember();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const me = session.clientId;
  const db = supabaseServer();
  const { data: pair } = await db.from("studio_pairs").select("*").eq("id", id).maybeSingle();
  if (!pair || pair.status === "declined" || (pair.owner_id !== me && pair.partner_id !== me)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const otherId = pair.owner_id === me ? pair.partner_id : pair.owner_id;
  const other = await getProfile(otherId);
  const { data: sessions } = await db.from("studio_sessions").select("id, client_id, cards, quiz, journal, completed_at").eq("pair_id", id);
  const mine = (sessions ?? []).find((s) => s.client_id === me) ?? null;
  const theirs = (sessions ?? []).find((s) => s.client_id === otherId) ?? null;

  // for_friend: the seeker sees the cards once the reader has turned them over and studied them (so nothing is spoiled
  // mid-reveal), and the notes once the reading is finished.
  // same_scenario: nobody sees the other's reading until both have finished, so nobody copies.
  let theirView: { cards: unknown; completed_at: string | null; score: number | null; total: number | null; journal: unknown } | null = null;
  if (theirs) {
    const bothDone = Boolean(mine?.completed_at && theirs.completed_at);
    const allowed = pair.mode === "for_friend" ? pair.partner_id === me && Boolean(theirs.quiz) : bothDone;
    if (allowed) {
      theirView = {
        cards: theirs.cards, completed_at: theirs.completed_at, score: theirs.quiz?.score ?? null, total: theirs.quiz?.total ?? null,
        journal: pair.mode === "for_friend" ? (theirs.completed_at ? theirs.journal : null) : theirs.journal,
      };
    }
  }
  return NextResponse.json({
    pair: { id: pair.id, mode: pair.mode, status: pair.status, role: pair.owner_id === me ? "owner" : "partner", seeker_name: pair.seeker_name, question: pair.question, scenario_id: pair.scenario_id ?? null, spread: pair.spread, spread_def: pair.spread_def ?? null, reversals: pair.reversals },
    with: other && !other.suspended ? { handle: other.handle, display_name: other.display_name } : { handle: "", display_name: "A member" },
    mine_session_id: mine?.id ?? null,
    mine_completed: Boolean(mine?.completed_at),
    theirs_started: Boolean(theirs),
    theirs: theirView,
  });
}

/** The invited friend accepts or declines; the person who invited can cancel. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { session, profile, error } = await requireMember();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: { action?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const db = supabaseServer();
  const { data: pair } = await db.from("studio_pairs").select("id, owner_id, partner_id, status").eq("id", id).maybeSingle();
  if (!pair || (pair.owner_id !== session.clientId && pair.partner_id !== session.clientId)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "accept" || body.action === "decline") {
    if (pair.partner_id !== session.clientId || pair.status !== "invited") return NextResponse.json({ error: "Nothing to answer" }, { status: 409 });
    await db.from("studio_pairs").update({ status: body.action === "accept" ? "active" : "declined" }).eq("id", id);
    if (body.action === "accept") after(() => sendClientPush(pair.owner_id, "friends", { title: "Your shared reading is on ✦", body: `${profile.display_name} joined your reading.`, url: `/client/studio/together/${id}`, tag: `pair-${id}` }));
    return NextResponse.json({ ok: true, status: body.action === "accept" ? "active" : "declined" });
  }
  if (body.action === "cancel") {
    if (pair.owner_id !== session.clientId) return NextResponse.json({ error: "Only the person who invited can cancel" }, { status: 403 });
    await db.from("studio_pairs").delete().eq("id", id);
    return NextResponse.json({ ok: true, status: "removed" });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
