import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { cleanProfile } from "@/lib/codex/profiles";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

const COLS = "id, label, birth_name, birth_date, hebrew_name, is_self, shared_at, created_at";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanProfile(body, true);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  if (!Object.keys(c.value).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  const { data, error: e } = await supabaseServer().from("codex_profiles")
    .update({ ...c.value, updated_at: new Date().toISOString() }).eq("id", id).eq("client_id", session.clientId).select(COLS).maybeSingle();
  if (e?.code === "23505") return NextResponse.json({ error: "You already have a profile marked as you" }, { status: 409 });
  if (e) return NextResponse.json({ error: "Failed to update the profile" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { error: e } = await supabaseServer().from("codex_profiles").delete().eq("id", id).eq("client_id", session.clientId);
  if (e) return NextResponse.json({ error: "Failed to delete the profile" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
