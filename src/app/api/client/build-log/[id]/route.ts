import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { aiSchoolOff, cleanBuildEntry } from "@/lib/ai-school";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_r: NextRequest, ctx: Ctx) {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data } = await supabaseServer().from("build_log_entries").select("*").eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const item = cleanBuildEntry(body);
  if (!item) return NextResponse.json({ error: "Please write something (up to 50,000 characters)" }, { status: 400 });
  const { data } = await supabaseServer().from("build_log_entries").update({ ...item, updated_at: new Date().toISOString() })
    .eq("id", id).eq("client_id", session.clientId).select().maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_r: NextRequest, ctx: Ctx) {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data } = await supabaseServer().from("build_log_entries").delete().eq("id", id).eq("client_id", session.clientId).select("id").maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
