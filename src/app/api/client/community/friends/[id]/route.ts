import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { requireMember } from "@/lib/community";
import { UUID_RE } from "@/lib/validate";

/** accept: take a request someone sent you. decline / remove: end a request or a friendship (and its chat). */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, profile, error } = await requireMember();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: { action?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const db = supabaseServer();
  const { data: f } = await db.from("friendships").select("id, requester_id, addressee_id, status").eq("id", id).maybeSingle();
  if (!f || (f.requester_id !== session.clientId && f.addressee_id !== session.clientId)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "accept") {
    if (f.addressee_id !== session.clientId || f.status !== "pending") return NextResponse.json({ error: "Nothing to accept" }, { status: 409 });
    await db.from("friendships").update({ status: "accepted" }).eq("id", id);
    after(() => sendClientPush(f.requester_id, "friends", { title: "You're now friends ✦", body: `${profile.display_name} accepted your friend request.`, url: "/client/friends", tag: `friend-${id}` }));
    return NextResponse.json({ ok: true, status: "accepted" });
  }
  if (body.action === "decline" || body.action === "remove") {
    await db.from("friendships").delete().eq("id", id);
    return NextResponse.json({ ok: true, status: "removed" });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
