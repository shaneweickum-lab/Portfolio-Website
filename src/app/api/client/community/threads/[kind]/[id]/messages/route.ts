import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanMessage, getProfile, isBlockedEitherWay, requireMember, threadAccess } from "@/lib/community";

type Ctx = { params: Promise<{ kind: string; id: string }> };

/** The latest messages in a thread (or only the newer ones, with ?after=). Opening a thread marks it read. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { session, error } = await requireMember();
  if (error) return error;
  const { kind, id } = await params;
  const access = await threadAccess(session.clientId, kind, id);
  if (!access.ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = supabaseServer();

  const after = new URL(request.url).searchParams.get("after");
  let q = db.from("chat_messages").select("id, sender_id, body, created_at").eq(access.column, id).eq("hidden", false);
  if (after && !Number.isNaN(Date.parse(after))) q = q.gt("created_at", after).order("created_at", { ascending: true }).limit(100);
  else q = q.order("created_at", { ascending: false }).limit(100);
  const { data, error: e } = await q;
  if (e) return NextResponse.json({ error: "Could not load messages" }, { status: 500 });
  const rows = after ? data ?? [] : (data ?? []).reverse();

  await db.from("chat_reads").upsert({ client_id: session.clientId, thread: access.thread, last_read_at: new Date().toISOString() });
  const other = await getProfile(access.otherId);
  return NextResponse.json({
    with: other && !other.suspended ? { handle: other.handle, display_name: other.display_name } : { handle: "", display_name: "A member" },
    messages: rows.map((m) => ({ id: m.id, mine: m.sender_id === session.clientId, body: m.body, created_at: m.created_at })),
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const { session, profile, error } = await requireMember();
  if (error) return error;
  const limited = await rateLimit(request, "chat-send", 30, 60_000);
  if (limited) return limited;
  const { kind, id } = await params;
  const access = await threadAccess(session.clientId, kind, id);
  if (!access.ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (await isBlockedEitherWay(session.clientId, access.otherId)) return NextResponse.json({ error: "You can't message this member" }, { status: 403 });
  const other = await getProfile(access.otherId);
  if (!other || other.suspended) return NextResponse.json({ error: "You can't message this member" }, { status: 403 });

  let body: { body?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const m = cleanMessage(body.body);
  if (!m.ok) return NextResponse.json({ error: m.error }, { status: 400 });

  const { data, error: e } = await supabaseServer().from("chat_messages")
    .insert({ [access.column]: id, sender_id: session.clientId, body: m.body }).select("id, body, created_at").single();
  if (e || !data) return NextResponse.json({ error: "Could not send" }, { status: 500 });
  after(async () => {
    // Skip it when they have the chat open right now (an open, visible chat marks itself read every 4s).
    const { data: read } = await supabaseServer().from("chat_reads").select("last_read_at")
      .eq("client_id", access.otherId).eq("thread", access.thread).maybeSingle();
    if (read?.last_read_at && Date.now() - Date.parse(read.last_read_at) < 20_000) return;
    const url = kind === "f" ? `/client/friends/chat/${id}` : `/client/studio/together/${id}`;
    // The message itself stays off the lock screen.
    await sendClientPush(access.otherId, "friends", { title: profile.display_name, body: "Sent you a message.", url, tag: `chat-${access.thread}` });
  });
  return NextResponse.json({ id: data.id, mine: true, body: data.body, created_at: data.created_at }, { status: 201 });
}
