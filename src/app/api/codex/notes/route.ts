import { NextResponse } from "next/server";
import { ensureNotes, NOTE_COLS } from "@/lib/codex/notes";
import { supabaseServer } from "@/lib/supabase/server";

/** The published notes shown beside the Codex (the author edits these in the Observatory). */
export async function GET() {
  await ensureNotes();
  const { data, error } = await supabaseServer().from("codex_notes").select(NOTE_COLS).eq("published", true).order("sort");
  if (error) return NextResponse.json({ error: "Failed to load notes" }, { status: 500 });
  return NextResponse.json(data ?? [], { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
