import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { ensureNotes, NOTE_COLS } from "@/lib/codex/notes";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  await ensureNotes();
  const { data, error } = await supabaseServer().from("codex_notes").select(NOTE_COLS).order("sort");
  if (error) return NextResponse.json({ error: "Failed to load notes" }, { status: 500 });
  return NextResponse.json(data ?? []);
}
