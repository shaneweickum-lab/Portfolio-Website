import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

/** dismiss: no problem found. hide: hide the message. suspend: hide it and pause the sender's community access. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { action?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (body.action !== "dismiss" && body.action !== "hide" && body.action !== "suspend") return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  const db = supabaseServer();
  const { data: report } = await db.from("chat_reports").select("id, message_id").eq("id", id).maybeSingle();
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (body.action !== "dismiss") {
    const { data: msg } = await db.from("chat_messages").update({ hidden: true }).eq("id", report.message_id).select("sender_id").maybeSingle();
    if (body.action === "suspend" && msg) await db.from("member_profiles").update({ suspended: true }).eq("client_id", msg.sender_id);
  }
  await db.from("chat_reports").update({ resolved_at: new Date().toISOString() }).eq("message_id", report.message_id);
  return NextResponse.json({ ok: true });
}
