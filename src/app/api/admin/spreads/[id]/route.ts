import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSpreadDef, MAX_NOTE } from "@/lib/spread-def";
import { UUID_RE } from "@/lib/validate";

/**
 * action: publish (optionally with a corrected name/description), reject (with a note for the designer), or
 * unpublish (takes it off the community list; readings already made with it keep their own copy).
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { action?: unknown; review_note?: unknown; name?: unknown; blurb?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const action = body.action;
  if (action !== "publish" && action !== "reject" && action !== "unpublish") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  const reviewNote = typeof body.review_note === "string" ? body.review_note.trim() : "";
  if (reviewNote.length > MAX_NOTE) return NextResponse.json({ error: `The note can be up to ${MAX_NOTE} characters` }, { status: 400 });

  const db = supabaseServer();
  const { data: row } = await db.from("spread_submissions").select("id, client_id, name, blurb, positions, status").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const patch: Record<string, unknown> = { reviewed_at: new Date().toISOString(), review_note: reviewNote };
  if (action === "publish") {
    if (row.status === "published") return NextResponse.json({ error: "Already published" }, { status: 409 });
    const c = cleanSpreadDef({ name: body.name ?? row.name, blurb: body.blurb ?? row.blurb, positions: row.positions });
    if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
    Object.assign(patch, { status: "published", name: c.value.name, blurb: c.value.blurb });
  } else if (action === "reject") {
    if (row.status !== "pending") return NextResponse.json({ error: "Only waiting spreads can be declined" }, { status: 409 });
    if (!reviewNote) return NextResponse.json({ error: "Add a short note so the designer knows why" }, { status: 400 });
    patch.status = "rejected";
  } else {
    if (row.status !== "published") return NextResponse.json({ error: "Not published" }, { status: 409 });
    patch.status = "rejected";
    if (!reviewNote) patch.review_note = "Taken down from the community list.";
  }
  const { data, error } = await db.from("spread_submissions").update(patch).eq("id", id).select("id, name, status").single();
  if (error || !data) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  if (action !== "unpublish") {
    after(() => sendClientPush(row.client_id, "friends", action === "publish"
      ? { title: "Your spread is live", body: `"${data.name}" is now in the community spreads.`, url: "/client/studio/spreads", tag: `spread-${id}` }
      : { title: "A note on your spread", body: `Shane left feedback on "${data.name}".`, url: "/client/studio/spreads", tag: `spread-${id}` }));
  }
  return NextResponse.json(data);
}
