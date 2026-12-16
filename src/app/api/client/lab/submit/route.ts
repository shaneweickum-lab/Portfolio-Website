import { NextRequest, NextResponse, after } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { aiSchoolOff, MAX_PENDING_PROMPTS, PROMPT_SHARE_COLS } from "@/lib/ai-school";
import { getProfile } from "@/lib/community";
import { rateLimit } from "@/lib/rate-limit";
import { sendAdminPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

const COLS = "id, title, task, note, status, review_note, created_at, reviewed_at";

/** The student's own submissions, newest first, with the owner's note on any that were declined. */
export async function GET() {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { data, error: e } = await supabaseServer().from("prompt_submissions").select(COLS).eq("client_id", session.clientId).order("created_at", { ascending: false }).limit(100);
  if (e) return NextResponse.json({ error: "Could not load your submissions" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Sends a copy of one of the student's saved prompts to the owner for review. The private notes are never shared. */
export async function POST(request: NextRequest) {
  const off = aiSchoolOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "prompt-submit", 10, 60 * 60_000);
  if (limited) return limited;
  let body: { prompt_id?: unknown; note?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body.prompt_id !== "string" || !UUID_RE.test(body.prompt_id)) return NextResponse.json({ error: "Choose one of your prompts" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 500) return NextResponse.json({ error: "The note can be up to 500 characters" }, { status: 400 });

  const profile = await getProfile(session.clientId);
  if (profile?.suspended) return NextResponse.json({ error: "Your community access is paused. Please contact Shane." }, { status: 403 });

  const db = supabaseServer();
  const { data: p } = await db.from("lab_prompts").select(PROMPT_SHARE_COLS).eq("id", body.prompt_id).eq("client_id", session.clientId).maybeSingle();
  if (!p) return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
  if (p.task.length > 4000) return NextResponse.json({ error: "The task is too long to share (4,000 characters at most)" }, { status: 400 });

  const { data: pending } = await db.from("prompt_submissions").select("id, title").eq("client_id", session.clientId).eq("status", "pending");
  if ((pending?.length ?? 0) >= MAX_PENDING_PROMPTS) return NextResponse.json({ error: `You have ${MAX_PENDING_PROMPTS} prompts waiting for review. Please wait for a decision before sending more.` }, { status: 409 });
  if ((pending ?? []).some((x) => x.title.toLowerCase() === p.title.toLowerCase())) return NextResponse.json({ error: "A prompt with this name is already waiting for review" }, { status: 409 });

  const { data, error: e } = await db.from("prompt_submissions").insert({ client_id: session.clientId, ...p, title: p.title.slice(0, 120), note }).select(COLS).single();
  if (e || !data) return NextResponse.json({ error: "Could not send the prompt" }, { status: 500 });
  after(() => sendAdminPush("reports", { title: "A prompt is waiting for review", body: `"${data.title}" was submitted for the community.`, url: "/admin/prompts", tag: "prompt-submissions" }));
  return NextResponse.json(data, { status: 201 });
}
