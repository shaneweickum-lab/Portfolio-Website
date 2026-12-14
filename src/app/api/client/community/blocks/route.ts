import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { friendshipBetween, normalizeHandle, requireMember } from "@/lib/community";

/** Block a member: they disappear from search, cannot ask you again, and any friendship ends. */
export async function POST(request: NextRequest) {
  const { session, error } = await requireMember();
  if (error) return error;
  let body: { handle?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const db = supabaseServer();
  const { data: target } = await db.from("member_profiles").select("client_id").eq("handle", normalizeHandle(body.handle)).maybeSingle();
  if (!target || target.client_id === session.clientId) return NextResponse.json({ error: "No member with that handle" }, { status: 404 });
  await db.from("member_blocks").upsert({ blocker_id: session.clientId, blocked_id: target.client_id });
  const f = await friendshipBetween(session.clientId, target.client_id);
  if (f) await db.from("friendships").delete().eq("id", f.id);
  return NextResponse.json({ ok: true });
}
