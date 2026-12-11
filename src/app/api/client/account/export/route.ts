import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;

  const supabase = supabaseServer();
  const id = session.clientId;

  const [profile, auth, settings, entries, enrollments] = await Promise.all([
    supabase.from("clients").select("id, name, email, timezone, preferred_contact, created_at").eq("id", id).single(),
    supabase.from("auth_users").select("verified, created_at").eq("client_id", id).single(),
    supabase.from("journal_settings").select("retention_days, is_encrypted, password_protected").eq("client_id", id).maybeSingle(),
    supabase
      .from("journal_entries")
      .select("id, title, content, mood, tags, appointment_id, is_archived, created_at, updated_at")
      .eq("client_id", id).order("created_at", { ascending: true }),
    supabase.from("enrollments").select("course_id, enrolled_at, completed_at, progress_percent").eq("client_id", id),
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
      .select("id, status, scheduled_at, duration_minutes, timezone, amount_usd, payment_received_at, client_notes, reading_summary, created_at, service:services(name)")
      .eq("client_id", id).order("scheduled_at", { ascending: true });
    if (apptError) return NextResponse.json({ error: "Could not prepare your export" }, { status: 500 });
    appointments = data ?? [];
  }

  const payload = {
    exported_at: new Date().toISOString(),
    profile: profile.data,
    account: { email_verified: Boolean(auth.data?.verified), created_at: auth.data?.created_at },
    appointments,
    appointments_note: appointments === null ? "Hidden until your email is verified." : undefined,
    journal_settings: settings.data ?? null,
    journal_entries: entries.data ?? [],
    enrollments: enrollments.data ?? [],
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
