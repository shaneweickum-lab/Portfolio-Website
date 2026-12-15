import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { friendshipBetween, isBlockedEitherWay, normalizeHandle, requireMember } from "@/lib/community";

/** Friends, plus requests in both directions, with an unread count for each friend. */
export async function GET() {
  const { session, error } = await requireMember();
  if (error) return error;
  const db = supabaseServer();
  const me = session.clientId;
  const { data: rows } = await db.from("friendships").select("id, requester_id, addressee_id, status, created_at")
    .or(`requester_id.eq.${me},addressee_id.eq.${me}`).order("created_at", { ascending: false });
  const otherOf = (r: { requester_id: string; addressee_id: string }) => (r.requester_id === me ? r.addressee_id : r.requester_id);
  const ids = [...new Set((rows ?? []).map(otherOf))];
  const [{ data: profiles }, { data: blocks }, { data: reads }] = await Promise.all([
    ids.length ? db.from("member_profiles").select("client_id, handle, display_name, bio, suspended").in("client_id", ids) : Promise.resolve({ data: [] }),
    db.from("member_blocks").select("blocked_id").eq("blocker_id", me),
    db.from("chat_reads").select("thread, last_read_at").eq("client_id", me).like("thread", "f:%"),
  ]);
  const byId = new Map((profiles ?? []).map((p) => [p.client_id, p]));
  const readAt = new Map((reads ?? []).map((r) => [r.thread, r.last_read_at as string]));
  const blocked = new Set((blocks ?? []).map((b) => b.blocked_id));

  const accepted = (rows ?? []).filter((r) => r.status === "accepted");
  const unread = new Map<string, number>();
  for (const f of accepted) {
    const since = readAt.get(`f:${f.id}`) ?? "1970-01-01T00:00:00Z";
    const { count } = await db.from("chat_messages").select("id", { count: "exact", head: true })
      .eq("friendship_id", f.id).neq("sender_id", me).eq("hidden", false).gt("created_at", since);
    unread.set(f.id, count ?? 0);
  }
  const shape = (r: (typeof accepted)[number]) => {
    const p = byId.get(otherOf(r));
    return { id: r.id, handle: p?.handle ?? "member", display_name: p?.display_name ?? "A member", bio: p?.bio ?? "", unread: unread.get(r.id) ?? 0 };
  };
  const visible = (rows ?? []).filter((r) => { const p = byId.get(otherOf(r)); return p && !p.suspended && !blocked.has(otherOf(r)); });
  return NextResponse.json({
    friends: visible.filter((r) => r.status === "accepted").map(shape),
    incoming: visible.filter((r) => r.status === "pending" && r.addressee_id === me).map(shape),
    outgoing: visible.filter((r) => r.status === "pending" && r.requester_id === me).map(shape),
    blocked: [...blocked].length,
  });
}

/** Ask someone to be friends, by handle. */
export async function POST(request: NextRequest) {
  const { session, profile, error } = await requireMember();
  if (error) return error;
  const limited = await rateLimit(request, "friend-request", 20, 60 * 60_000);
  if (limited) return limited;
  let body: { handle?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const handle = normalizeHandle(body.handle);
  const db = supabaseServer();
  const { data: target } = await db.from("member_profiles").select("client_id, suspended").eq("handle", handle).maybeSingle();
  if (!target || target.suspended) return NextResponse.json({ error: "No member with that handle" }, { status: 404 });
  if (target.client_id === session.clientId) return NextResponse.json({ error: "That is you" }, { status: 400 });
  if (await isBlockedEitherWay(session.clientId, target.client_id)) return NextResponse.json({ error: "No member with that handle" }, { status: 404 });

  const existing = await friendshipBetween(session.clientId, target.client_id);
  if (existing) {
    if (existing.status === "accepted") return NextResponse.json({ error: "You are already friends" }, { status: 409 });
    if (existing.requester_id === target.client_id) {
      // They had already asked you: asking back is the same as accepting.
      await db.from("friendships").update({ status: "accepted" }).eq("id", existing.id);
      after(() => sendClientPush(target.client_id, "friends", { title: "You're now friends ✦", body: `${profile.display_name} accepted your friend request.`, url: "/client/friends", tag: `friend-${existing.id}` }));
      return NextResponse.json({ id: existing.id, status: "accepted" });
    }
    return NextResponse.json({ error: "You have already asked them" }, { status: 409 });
  }
  const { data, error: e } = await db.from("friendships").insert({ requester_id: session.clientId, addressee_id: target.client_id }).select("id, status").single();
  if (e || !data) return NextResponse.json({ error: "Could not send the request" }, { status: 500 });
  after(() => sendClientPush(target.client_id, "friends", { title: "New friend request", body: `${profile.display_name} would like to be friends.`, url: "/client/friends", tag: `friend-${data.id}` }));
  return NextResponse.json(data, { status: 201 });
}
