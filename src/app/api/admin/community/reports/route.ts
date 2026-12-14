import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** Open reports of chat messages, newest first, with the message and who wrote and reported it. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = supabaseServer();
  const { data: reports, error } = await db.from("chat_reports").select("id, message_id, reporter_id, reason, created_at")
    .is("resolved_at", null).order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Failed to load reports" }, { status: 500 });
  const list = reports ?? [];
  if (list.length === 0) return NextResponse.json([]);
  const { data: msgs } = await db.from("chat_messages").select("id, sender_id, body, hidden, created_at").in("id", list.map((r) => r.message_id));
  const ids = [...new Set([...(msgs ?? []).map((m) => m.sender_id), ...list.map((r) => r.reporter_id)])];
  const { data: profiles } = await db.from("member_profiles").select("client_id, handle, display_name, suspended").in("client_id", ids);
  const prof = new Map((profiles ?? []).map((p) => [p.client_id, p]));
  const msg = new Map((msgs ?? []).map((m) => [m.id, m]));
  return NextResponse.json(list.map((r) => {
    const m = msg.get(r.message_id);
    const s = m ? prof.get(m.sender_id) : undefined;
    return {
      id: r.id, reason: r.reason, created_at: r.created_at,
      message: m ? { body: m.body, hidden: m.hidden, created_at: m.created_at } : null,
      sender: s ? { client_id: s.client_id, handle: s.handle, display_name: s.display_name, suspended: s.suspended } : null,
      reporter: prof.get(r.reporter_id)?.handle ?? "",
    };
  }));
}
