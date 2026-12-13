import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { isClass, NOTE_COLS } from "@/lib/codex/notes";
import { supabaseServer } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!/^[a-z0-9-]{1,60}$/.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const u: Record<string, unknown> = {};
  if (b.title !== undefined) { if (typeof b.title !== "string" || !b.title.trim() || b.title.length > 160) return NextResponse.json({ error: "Enter a title (up to 160 characters)" }, { status: 400 }); u.title = b.title.trim(); }
  if (b.body !== undefined) { if (typeof b.body !== "string" || !b.body.trim() || b.body.length > 5000) return NextResponse.json({ error: "Enter text (up to 5,000 characters)" }, { status: 400 }); u.body = b.body.trim(); }
  if (b.classification !== undefined) { if (!isClass(b.classification)) return NextResponse.json({ error: "Choose a classification" }, { status: 400 }); u.classification = b.classification; }
  if (b.sources !== undefined) {
    if (!Array.isArray(b.sources) || b.sources.length > 20 || !b.sources.every((s) => typeof s === "string" && /^[a-z0-9-]{1,40}$/i.test(s))) return NextResponse.json({ error: "Sources must be short reference ids" }, { status: 400 });
    u.sources = b.sources;
  }
  if (b.verified !== undefined) u.verified = b.verified === true;
  if (b.published !== undefined) u.published = b.published === true;
  if (!Object.keys(u).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  u.updated_at = new Date().toISOString();
  const { data, error } = await supabaseServer().from("codex_notes").update(u).eq("id", id).select(NOTE_COLS).maybeSingle();
  if (error) return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  return NextResponse.json(data);
}
