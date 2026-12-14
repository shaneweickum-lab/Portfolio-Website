import { after, NextRequest, NextResponse } from "next/server";
import { sendAdminPush } from "@/lib/push";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { requireMember, threadAccess } from "@/lib/community";
import { UUID_RE } from "@/lib/validate";

/** Report a message someone else sent you. Shane sees it in the admin. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireMember();
  if (error) return error;
  const limited = await rateLimit(request, "chat-report", 20, 60 * 60_000);
  if (limited) return limited;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = supabaseServer();
  const { data: msg } = await db.from("chat_messages").select("id, sender_id, friendship_id, pair_id").eq("id", id).maybeSingle();
  if (!msg || msg.sender_id === session.clientId) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const access = await threadAccess(session.clientId, msg.friendship_id ? "f" : "p", (msg.friendship_id ?? msg.pair_id) as string);
  if (!access.ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: { reason?: unknown } = {};
  try { body = await request.json(); } catch { /* reason is optional */ }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";
  const { error: e } = await db.from("chat_reports").upsert({ message_id: id, reporter_id: session.clientId, reason }, { onConflict: "message_id,reporter_id" });
  if (e) return NextResponse.json({ error: "Could not send the report" }, { status: 500 });
  // The text of the message and the people's names stay out of the notification: it can show on a lock screen.
  after(async () => { await sendAdminPush("reports", { title: "Chat message reported", body: "A member reported a message. Open Community to review it.", url: "/admin/community", tag: "chat-report" }); });
  return NextResponse.json({ ok: true });
}
