import { NextRequest, NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { MAX_REVIEW_NOTE } from "@/lib/ai-school";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

/** action: publish (optionally with a corrected title/task), reject (with a note for the author), or unpublish. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { action?: unknown; review_note?: unknown; title?: unknown; task?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const action = body.action;
  if (action !== "publish" && action !== "reject" && action !== "unpublish") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  const reviewNote = typeof body.review_note === "string" ? body.review_note.trim() : "";
  if (reviewNote.length > MAX_REVIEW_NOTE) return NextResponse.json({ error: `The note can be up to ${MAX_REVIEW_NOTE} characters` }, { status: 400 });

  const db = supabaseServer();
  const { data: row } = await db.from("prompt_submissions").select("id, client_id, title, task, status").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const patch: Record<string, unknown> = { reviewed_at: new Date().toISOString(), review_note: reviewNote };
  if (action === "publish") {
    if (row.status === "published") return NextResponse.json({ error: "Already published" }, { status: 409 });
    const title = (typeof body.title === "string" ? body.title : row.title).trim().slice(0, 120);
    const task = (typeof body.task === "string" ? body.task : row.task).trim();
    if (!title || !task || task.length > 4000) return NextResponse.json({ error: "A title and a task (up to 4,000 characters) are needed" }, { status: 400 });
    Object.assign(patch, { status: "published", title, task });
  } else if (action === "reject") {
    if (row.status !== "pending") return NextResponse.json({ error: "Only waiting prompts can be declined" }, { status: 409 });
    if (!reviewNote) return NextResponse.json({ error: "Add a short note so the author knows why" }, { status: 400 });
    patch.status = "rejected";
  } else {
    if (row.status !== "published") return NextResponse.json({ error: "Not published" }, { status: 409 });
    patch.status = "rejected";
    if (!reviewNote) patch.review_note = "Taken down from the community list.";
  }
  const { data, error } = await db.from("prompt_submissions").update(patch).eq("id", id).select("id, title, status").single();
  if (error || !data) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  if (action !== "unpublish") {
    after(() => sendClientPush(row.client_id, "friends", action === "publish"
      ? { title: "Your prompt is live", body: `"${data.title}" is now in the community prompts.`, url: "/client/lab", tag: `prompt-${id}` }
      : { title: "A note on your prompt", body: `Shane left feedback on "${data.title}".`, url: "/client/lab", tag: `prompt-${id}` }));
  }
  return NextResponse.json(data);
}
