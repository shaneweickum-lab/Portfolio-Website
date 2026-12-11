import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

const MOODS = ["grateful", "peaceful", "energized", "reflective", "anxious", "joyful"];

type Ctx = { params: Promise<{ id: string }> };

async function ownedId(ctx: Ctx) {
  const { id } = await ctx.params;
  return UUID_RE.test(id) ? id : null;
}

export async function GET(_r: NextRequest, ctx: Ctx) {
  const { session, error } = await requireClient();
  if (error) return error;
  const id = await ownedId(ctx);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data } = await supabaseServer().from("journal_entries").select("*")
    .eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const { session, error } = await requireClient();
  if (error) return error;
  const id = await ownedId(ctx);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content || content.length > 50000) return NextResponse.json({ error: "Invalid content" }, { status: 400 });
  const update = {
    title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 255) : null,
    content,
    mood: typeof body.mood === "string" && MOODS.includes(body.mood) ? body.mood : null,
    tags: Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
      : [],
    updated_at: new Date().toISOString(),
  };

  const { data } = await supabaseServer().from("journal_entries").update(update)
    .eq("id", id).eq("client_id", session.clientId).select().maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_r: NextRequest, ctx: Ctx) {
  const { session, error } = await requireClient();
  if (error) return error;
  const id = await ownedId(ctx);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data } = await supabaseServer().from("journal_entries").delete()
    .eq("id", id).eq("client_id", session.clientId).select("id").maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
