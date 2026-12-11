import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

const MOODS = ["grateful", "peaceful", "energized", "reflective", "anxious", "joyful"];

function cleanEntry(body: Record<string, unknown>) {
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 255) : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const mood = typeof body.mood === "string" && MOODS.includes(body.mood) ? body.mood : null;
  const tags = Array.isArray(body.tags)
    ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
    : [];
  if (!content || content.length > 50000) return null;
  return { title: title || null, content, mood, tags };
}

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;

  const { data, error: dbError } = await supabaseServer()
    .from("journal_entries").select("*")
    .eq("client_id", session.clientId).eq("is_archived", false)
    .order("created_at", { ascending: false }).limit(500);
  if (dbError) return NextResponse.json({ error: "Failed to load entries" }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const entry = cleanEntry(body);
  if (!entry) return NextResponse.json({ error: "Please write something (up to 50,000 characters)" }, { status: 400 });

  const { data, error: dbError } = await supabaseServer()
    .from("journal_entries").insert({ client_id: session.clientId, ...entry }).select().single();
  if (dbError) return NextResponse.json({ error: "Failed to save entry" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
