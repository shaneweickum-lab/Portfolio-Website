import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { normalizeHandle, requireMember } from "@/lib/community";

/** Find members by the start of their handle or display name. Only people who made a profile appear. */
export async function GET(request: NextRequest) {
  const { session, error } = await requireMember();
  if (error) return error;
  const limited = await rateLimit(request, "community-search", 40, 10 * 60_000);
  if (limited) return limited;
  const raw = (new URL(request.url).searchParams.get("q") ?? "").trim();
  const q = normalizeHandle(raw).replace(/[^a-z0-9_]/g, "");
  if (q.length < 2) return NextResponse.json([]);

  const db = supabaseServer();
  const { data: found } = await db.from("member_profiles").select("client_id, handle, display_name, bio")
    .eq("suspended", false).neq("client_id", session.clientId).ilike("handle", `${q}%`).order("handle").limit(20);
  const ids = (found ?? []).map((p) => p.client_id as string);
  if (ids.length === 0) return NextResponse.json([]);

  const [{ data: blocks }, { data: fr }] = await Promise.all([
    db.from("member_blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${session.clientId},blocked_id.eq.${session.clientId}`),
    db.from("friendships").select("id, requester_id, addressee_id, status").or(`requester_id.eq.${session.clientId},addressee_id.eq.${session.clientId}`),
  ]);
  const hidden = new Set((blocks ?? []).flatMap((b) => [b.blocker_id, b.blocked_id]));
  const rel = new Map((fr ?? []).map((f) => [f.requester_id === session.clientId ? f.addressee_id : f.requester_id, f]));
  return NextResponse.json(
    (found ?? []).filter((p) => !hidden.has(p.client_id)).map((p) => {
      const f = rel.get(p.client_id);
      const relation = !f ? "none" : f.status === "accepted" ? "friends" : f.requester_id === session.clientId ? "requested" : "incoming";
      return { handle: p.handle, display_name: p.display_name, bio: p.bio, relation };
    })
  );
}
