import { after, NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { UUID_RE } from "@/lib/validate";
import { publicName } from "@/lib/testimonials";
import { sendAdminPush } from "@/lib/push";

/** The signed-in client's testimonials, keyed by session. */
export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data } = await supabaseServer()
    .from("testimonials").select("id, appointment_id, quote, rating, status, created_at")
    .eq("client_id", session.clientId);
  return NextResponse.json({ testimonials: data ?? [] });
}

/**
 * Share an experience of a completed session. Body: { appointment_id, quote, rating?, display_name?, consent: true }.
 * It waits for Shane's approval before appearing anywhere.
 */
export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "testimonial", 5, 10 * 60_000);
  if (limited) return limited;
  const { session, error } = await requireClient();
  if (error) return error;
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (typeof b.appointment_id !== "string" || !UUID_RE.test(b.appointment_id)) return NextResponse.json({ error: "Choose a session" }, { status: 400 });
  const quote = typeof b.quote === "string" ? b.quote.trim() : "";
  if (quote.length < 10 || quote.length > 1200) return NextResponse.json({ error: "Please write between 10 and 1,200 characters" }, { status: 400 });
  const rating = b.rating === undefined || b.rating === null ? null : Number(b.rating);
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return NextResponse.json({ error: "Rating must be 1 to 5" }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ error: "Please confirm Shane may share your words" }, { status: 400 });

  const db = supabaseServer();
  const { data: appt } = await db
    .from("appointments").select("id, status, service:services(name), client:clients(name)")
    .eq("id", b.appointment_id).eq("client_id", session.clientId).maybeSingle();
  if (!appt) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  if (appt.status !== "completed") return NextResponse.json({ error: "You can share your experience once the session is complete" }, { status: 409 });

  const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
  const fullName = one(appt.client as { name: string } | { name: string }[] | null)?.name ?? "";
  const display = typeof b.display_name === "string" && b.display_name.trim() ? b.display_name.trim().slice(0, 80) : publicName(fullName);
  const service = one(appt.service as { name: string } | { name: string }[] | null)?.name ?? null;

  const { data, error: dbError } = await db.from("testimonials").insert({
    name: display, detail: service?.slice(0, 80) ?? null, quote, rating, status: "pending", source: "client",
    client_id: session.clientId, appointment_id: appt.id, consent: true,
  }).select("id").single();
  if (dbError?.code === "23505") return NextResponse.json({ error: "You've already shared your experience of this session. Thank you!" }, { status: 409 });
  if (dbError || !data) {
    console.error("Testimonial insert failed:", dbError);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
  after(() => sendAdminPush("bookings", {
    title: "New testimonial ✦", body: `${display}${rating ? ` · ${"★".repeat(rating)}` : ""}: “${quote.slice(0, 90)}${quote.length > 90 ? "…" : ""}”`,
    url: "/admin/testimonials", tag: "testimonial",
  }));
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
