import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { getProfile } from "@/lib/community";

/** What the nav badge shows: friend requests waiting, new messages, and shared-reading invitations. */
export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const me = session.clientId;
  const profile = await getProfile(me);
  if (!profile || profile.suspended) return NextResponse.json({ member: false, total: 0 });
  const db = supabaseServer();
  const [{ count: requests }, { count: invites }, { data: fr }, { data: pr }, { data: reads }] = await Promise.all([
    db.from("friendships").select("id", { count: "exact", head: true }).eq("addressee_id", me).eq("status", "pending"),
    db.from("studio_pairs").select("id", { count: "exact", head: true }).eq("partner_id", me).eq("status", "invited"),
    db.from("friendships").select("id").eq("status", "accepted").or(`requester_id.eq.${me},addressee_id.eq.${me}`),
    db.from("studio_pairs").select("id").neq("status", "declined").or(`owner_id.eq.${me},partner_id.eq.${me}`),
    db.from("chat_reads").select("thread, last_read_at").eq("client_id", me),
  ]);
  const readAt = new Map((reads ?? []).map((r) => [r.thread, r.last_read_at as string]));
  let unread = 0;
  const count = async (col: "friendship_id" | "pair_id", id: string, thread: string) => {
    const { count: n } = await db.from("chat_messages").select("id", { count: "exact", head: true })
      .eq(col, id).neq("sender_id", me).eq("hidden", false).gt("created_at", readAt.get(thread) ?? "1970-01-01T00:00:00Z");
    unread += n ?? 0;
  };
  await Promise.all([...(fr ?? []).map((f) => count("friendship_id", f.id, `f:${f.id}`)), ...(pr ?? []).map((p) => count("pair_id", p.id, `p:${p.id}`))]);
  return NextResponse.json({ member: true, requests: requests ?? 0, invites: invites ?? 0, unread, total: (requests ?? 0) + (invites ?? 0) + unread });
}
