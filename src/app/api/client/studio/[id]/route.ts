import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { buildQuiz, cleanJournal, gradeQuiz, type DrawnCard } from "@/lib/studio";

async function load(id: string, clientId: string) {
  if (!UUID_RE.test(id)) return null;
  const { data } = await supabaseServer().from("studio_sessions").select("*").eq("id", id).eq("client_id", clientId).maybeSingle();
  return data;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const row = await load((await params).id, session.clientId);
  return row ? NextResponse.json(row) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

/**
 * Saves the student's work on a reading. `quiz` takes only the chosen answers: the score is worked out here from
 * the stored cards. `journal` saves the notes for the seeker; with `complete: true` the reading is marked finished.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "studio-write", 30, 10 * 60_000);
  if (limited) return limited;
  const row = await load((await params).id, session.clientId);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body !== "object" || body === null) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const cards = row.cards as DrawnCard[];
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.quiz !== undefined) {
    const answers = (body.quiz as { answers?: unknown } | null)?.answers;
    if (!Array.isArray(answers) || answers.length !== cards.length || !answers.every((a) => Number.isInteger(a) && a >= 0 && a <= 3)) {
      return NextResponse.json({ error: "Invalid quiz answers" }, { status: 400 });
    }
    const { score, total } = gradeQuiz(buildQuiz(row.id, row.spread_def ?? row.spread, cards), answers as number[]);
    patch.quiz = { answers, score, total };
  }
  if (body.journal !== undefined) {
    const j = cleanJournal(body.journal, cards.length);
    if (!j.ok) return NextResponse.json({ error: j.error }, { status: 400 });
    patch.journal = j.value;
  }
  if (body.complete === true) {
    if (!(patch.quiz ?? row.quiz)) return NextResponse.json({ error: "Finish the quiz before completing the reading" }, { status: 409 });
    if (!(patch.journal ?? row.journal)) return NextResponse.json({ error: "Write your journal before completing the reading" }, { status: 409 });
    patch.completed_at = row.completed_at ?? new Date().toISOString();
  }
  if (Object.keys(patch).length === 1) return NextResponse.json({ error: "Nothing to save" }, { status: 400 });

  const { data, error: e } = await supabaseServer().from("studio_sessions").update(patch).eq("id", row.id).select("*").single();
  if (e || !data) return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const row = await load((await params).id, session.clientId);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { error: e } = await supabaseServer().from("studio_sessions").delete().eq("id", row.id);
  if (e) return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
