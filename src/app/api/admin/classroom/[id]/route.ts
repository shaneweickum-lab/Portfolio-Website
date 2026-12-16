import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { cleanPost } from "@/lib/classroom";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };
const COLS = "id, school, kind, title, body, url, pinned, published, created_at";

export async function PUT(request: NextRequest, ctx: Ctx) {
  const denied = await requireAdmin(); if (denied) return denied;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanPost(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  const { data } = await supabaseServer().from("classroom_posts").update({ ...c.value, updated_at: new Date().toISOString() }).eq("id", id).select(COLS).maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_r: NextRequest, ctx: Ctx) {
  const denied = await requireAdmin(); if (denied) return denied;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data } = await supabaseServer().from("classroom_posts").delete().eq("id", id).select("id").maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
