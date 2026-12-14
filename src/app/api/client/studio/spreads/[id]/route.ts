import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSpreadDef } from "@/lib/spread-def";
import { UUID_RE } from "@/lib/validate";

const COLS = "id, name, blurb, positions, created_at, updated_at";

export async function GET(_r: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  const { data } = await supabaseServer().from("custom_spreads").select(COLS).eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!data) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "spread-write", 40, 10 * 60_000);
  if (limited) return limited;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanSpreadDef(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  const { data } = await supabaseServer().from("custom_spreads").update({ ...c.value, updated_at: new Date().toISOString() }).eq("id", id).eq("client_id", session.clientId).select(COLS).maybeSingle();
  if (!data) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_r: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  const { data } = await supabaseServer().from("custom_spreads").delete().eq("id", id).eq("client_id", session.clientId).select("id").maybeSingle();
  if (!data) return NextResponse.json({ error: "Spread not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
