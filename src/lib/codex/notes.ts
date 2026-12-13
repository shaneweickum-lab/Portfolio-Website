import { RUNE_HISTORY } from "./runic/history";
import { supabaseServer } from "@/lib/supabase/server";
import { CLASS_LABEL, type HistoricalClass } from "./types";

export interface NoteRow { id: string; title: string; body: string; classification: HistoricalClass; sources: string[]; verified: boolean; published: boolean; sort: number; updated_at: string }
export const NOTE_COLS = "id, title, body, classification, sources, verified, published, sort, updated_at";
export const isClass = (v: unknown): v is HistoricalClass => typeof v === "string" && v in CLASS_LABEL;

/** Adds any built-in note that is not in the table yet (never overwrites an edit). */
export async function ensureNotes(): Promise<void> {
  const db = supabaseServer();
  const rows = RUNE_HISTORY.map((n, i) => ({ id: n.id, title: n.title, body: n.text, classification: n.classification, sources: n.sources, verified: false, published: true, sort: i }));
  await db.from("codex_notes").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
}
