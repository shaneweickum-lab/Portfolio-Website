import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { cleanProfile, MAX_PROFILES } from "@/lib/codex/profiles";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

const COLS = "id, label, birth_name, birth_date, hebrew_name, is_self, shared_at, created_at";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: e } = await supabaseServer().from("codex_profiles").select(COLS).eq("client_id", session.clientId).order("is_self", { ascending: false }).order("created_at");
  if (e) return NextResponse.json({ error: "Failed to load your profiles" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "codex-write", 30, 10 * 60_000);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanProfile(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  const db = supabaseServer();
  const { count } = await db.from("codex_profiles").select("id", { count: "exact", head: true }).eq("client_id", session.clientId);
  if ((count ?? 0) >= MAX_PROFILES) return NextResponse.json({ error: `You can save up to ${MAX_PROFILES} profiles` }, { status: 409 });
  const { data, error: e } = await db.from("codex_profiles").insert({ client_id: session.clientId, ...c.value }).select(COLS).single();
  if (e?.code === "23505") return NextResponse.json({ error: "You already have a profile marked as you" }, { status: 409 });
  if (e || !data) return NextResponse.json({ error: "Failed to save the profile" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
