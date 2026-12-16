import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { aiSchoolOff, cleanBuildEntry } from "@/lib/ai-school";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: dbError } = await supabaseServer().from("build_log_entries").select("*")
    .eq("client_id", session.clientId).order("created_at", { ascending: false }).limit(500);
  if (dbError) return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const item = cleanBuildEntry(body);
  if (!item) return NextResponse.json({ error: "Please write something (up to 50,000 characters)" }, { status: 400 });
  const db = supabaseServer();
  const { count } = await db.from("build_log_entries").select("id", { count: "exact", head: true }).eq("client_id", session.clientId);
  if ((count ?? 0) >= 500) return NextResponse.json({ error: "You have reached the limit of 500 saved items" }, { status: 400 });
  const { data, error: dbError } = await db.from("build_log_entries").insert({ client_id: session.clientId, ...item }).select().single();
  if (dbError) return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
