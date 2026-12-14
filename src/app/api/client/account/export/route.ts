import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;

  const supabase = supabaseServer();
  const id = session.clientId;

  const [profile, auth, settings, entries, enrollments, codex, studio, member, sent, spreads] = await Promise.all([
    supabase.from("clients").select("id, name, email, timezone, preferred_contact, created_at").eq("id", id).single(),
    supabase.from("auth_users").select("verified, created_at").eq("client_id", id).single(),
    supabase.from("journal_settings").select("retention_days, is_encrypted, password_protected").eq("client_id", id).maybeSingle(),
    supabase
      .from("journal_entries")
      .select("id, title, content, mood, tags, appointment_id, is_archived, created_at, updated_at")
      .eq("client_id", id).order("created_at", { ascending: true }),
    supabase
      .from("enrollments")
      .select("id, enrolled_at, completed_at, progress_percent, course:courses(title, slug)")
      .eq("client_id", id),
    supabase.from("codex_profiles").select("label, birth_name, birth_date, hebrew_name, is_self, shared_at, created_at").eq("client_id", id).order("created_at"),
    supabase.from("studio_sessions").select("seeker_name, question, spread, spread_def, reversals, cards, quiz, journal, completed_at, created_at").eq("client_id", id).order("created_at"),
    supabase.from("member_profiles").select("handle, display_name, bio, agreed_at, created_at").eq("client_id", id).maybeSingle(),
    supabase.from("chat_messages").select("body, created_at").eq("sender_id", id).order("created_at"),
    supabase.from("custom_spreads").select("name, blurb, positions, created_at").eq("client_id", id).order("created_at"),
  ]);

  if (profile.error || !profile.data || auth.error || entries.error) {
    console.error("Export error:", profile.error, auth.error, entries.error);
    return NextResponse.json({ error: "Could not prepare your export" }, { status: 500 });
  }

  // Unverified accounts must not see bookings made under the same email by someone else.
  let appointments: unknown[] | null = null;
  if (auth.data?.verified) {
    const { data, error: apptError } = await supabase
      .from("appointments")
      .select("id, status, scheduled_at, duration_minutes, timezone, amount_usd, payment_received_at, client_notes, reading_summary, numerology, created_at, service:services(name)")
      .eq("client_id", id).order("scheduled_at", { ascending: true });
    if (apptError) return NextResponse.json({ error: "Could not prepare your export" }, { status: 500 });
    appointments = data ?? [];
  }

  // Lesson-by-lesson progress and certificates for the client's own enrolments.
  const enrollmentIds = (enrollments.data ?? []).map((e) => e.id as string);
  const [progress, certificates] = enrollmentIds.length
    ? await Promise.all([
        supabase.from("student_progress").select("enrollment_id, completed_at, lesson:lessons(title, slug)").in("enrollment_id", enrollmentIds).not("completed_at", "is", null),
        supabase.from("certificates").select("enrollment_id, id, issued_at").in("enrollment_id", enrollmentIds),
      ])
    : [{ data: [] }, { data: [] }];
  const certByEnrollment = new Map((certificates.data ?? []).map((c) => [c.enrollment_id, { id: c.id, issued_at: c.issued_at }]));
  const learning = (enrollments.data ?? []).map(({ id: enrollmentId, ...e }) => ({
    ...e,
    lessons_completed: (progress.data ?? [])
      .filter((p) => p.enrollment_id === enrollmentId)
      .map((p) => ({ lesson: p.lesson, completed_at: p.completed_at })),
    certificate: certByEnrollment.get(enrollmentId) ?? null,
  }));

  const payload = {
    exported_at: new Date().toISOString(),
    profile: profile.data,
    account: { email_verified: Boolean(auth.data?.verified), created_at: auth.data?.created_at },
    appointments,
    appointments_note: appointments === null ? "Hidden until your email is verified." : undefined,
    journal_settings: settings.data ?? null,
    journal_entries: entries.data ?? [],
    enrollments: learning,
    codex_profiles: codex.data ?? [],
    divination_studio_readings: studio.data ?? [],
    friends_profile: member.data ?? null,
    chat_messages_you_sent: sent.data ?? [],
    your_custom_spreads: spreads.data ?? [],
  };

  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-sanctuary-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
