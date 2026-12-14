import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { cleanSpreadDef, MAX_CUSTOM_SPREADS } from "@/lib/spread-def";

const COLS = "id, name, blurb, positions, created_at, updated_at";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: e } = await supabaseServer().from("custom_spreads").select(COLS).eq("client_id", session.clientId).order("updated_at", { ascending: false }).limit(MAX_CUSTOM_SPREADS);
  if (e) return NextResponse.json({ error: "Could not load your spreads" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "spread-write", 40, 10 * 60_000);
  if (limited) return limited;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanSpreadDef(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  const db = supabaseServer();
  const { count } = await db.from("custom_spreads").select("id", { count: "exact", head: true }).eq("client_id", session.clientId);
  if ((count ?? 0) >= MAX_CUSTOM_SPREADS) return NextResponse.json({ error: `You can keep up to ${MAX_CUSTOM_SPREADS} spreads. Delete one first.` }, { status: 409 });
  const { data, error: e } = await db.from("custom_spreads").insert({ client_id: session.clientId, ...c.value }).select(COLS).single();
  if (e || !data) return NextResponse.json({ error: "Could not save the spread" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
