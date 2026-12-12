import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { adminSlotCheck } from "@/lib/admin-schedule";
import { normalizeEmail, UUID_RE } from "@/lib/validate";

const LIST = `id, status, scheduled_at, duration_minutes, timezone, amount_usd,
  payment_received_at, created_at, source, reschedule_count,
  client:clients(id, name, email),
  service:services(id, name)`;

/**
 * Sessions. Without parameters: the latest 500 (for the list). With ?from=&to= (ISO instants, at most
 * 62 days apart): every session and blocked time in that window (for the calendar).
 */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = supabaseServer();
  const sp = request.nextUrl.searchParams;
  const from = sp.get("from"), to = sp.get("to");
  if (from || to) {
    const f = Date.parse(from ?? ""), t = Date.parse(to ?? "");
    if (!Number.isFinite(f) || !Number.isFinite(t) || t <= f || t - f > 62 * 86_400_000) {
      return NextResponse.json({ error: "Invalid range" }, { status: 400 });
    }
    const [appts, blocks] = await Promise.all([
      db.from("appointments").select(LIST).gte("scheduled_at", new Date(f - 86_400_000).toISOString()).lt("scheduled_at", new Date(t).toISOString()).order("scheduled_at"),
      db.from("busy_blocks").select("id, starts_at, ends_at, note").lt("starts_at", new Date(t).toISOString()).gt("ends_at", new Date(f).toISOString()),
    ]);
    if (appts.error || blocks.error) return NextResponse.json({ error: "Failed to load the calendar" }, { status: 500 });
    return NextResponse.json({ appointments: appts.data ?? [], blocks: blocks.data ?? [] });
  }

  const { data, error } = await db.from("appointments").select(LIST).order("scheduled_at", { ascending: false }).limit(500);
  if (error) {
    console.error("Admin appointments error:", error);
    return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  }
  return NextResponse.json(data);
}

/**
 * Books a session on a client's behalf (phone, in person, a returning client).
 * Body: { service_id, scheduled_at, client_id? | client_name + client_email, status?: "pending_payment" | "confirmed",
 *         amount_usd?, duration_minutes?, admin_notes?, client_notes?, timezone?, force? }
 * "confirmed" records the payment as received now. Outside your hours needs force: true.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const db = supabaseServer();
  if (typeof b.service_id !== "string" || !UUID_RE.test(b.service_id)) return NextResponse.json({ error: "Choose a service" }, { status: 400 });
  const { data: service } = await db.from("services").select("id, name, duration_minutes, price_usd").eq("id", b.service_id).maybeSingle();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });

  const when = typeof b.scheduled_at === "string" ? Date.parse(b.scheduled_at) : NaN;
  if (!Number.isFinite(when)) return NextResponse.json({ error: "Choose a date and time" }, { status: 400 });
  const duration = b.duration_minutes === undefined ? service.duration_minutes : Number(b.duration_minutes);
  if (!Number.isInteger(duration) || duration < 5 || duration > 600) return NextResponse.json({ error: "Duration must be 5 to 600 minutes" }, { status: 400 });
  const amount = b.amount_usd === undefined || b.amount_usd === "" ? Number(service.price_usd) : Number(b.amount_usd);
  if (!Number.isFinite(amount) || amount < 0 || amount > 100000) return NextResponse.json({ error: "Enter a valid amount" }, { status: 400 });
  const status = b.status === "confirmed" ? "confirmed" : "pending_payment";
  const tz = typeof b.timezone === "string" && b.timezone.length <= 64 ? b.timezone : process.env.BUSINESS_TIMEZONE || "America/New_York";
  const str = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) || null : null);

  let clientId: string | null = null;
  if (typeof b.client_id === "string") {
    if (!UUID_RE.test(b.client_id)) return NextResponse.json({ error: "Invalid client" }, { status: 400 });
    const { data: c } = await db.from("clients").select("id").eq("id", b.client_id).maybeSingle();
    if (!c) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    clientId = c.id;
  } else {
    const email = normalizeEmail(b.client_email);
    const name = str("client_name", 120);
    if (!name || !email) return NextResponse.json({ error: "Enter the client's name and a valid email" }, { status: 400 });
    const { data: existing } = await db.from("clients").select("id").eq("email", email).maybeSingle();
    if (existing) clientId = existing.id;
    else {
      const { data: created, error } = await db.from("clients").insert({ name, email, timezone: tz }).select("id").single();
      if (error || !created) return NextResponse.json({ error: "Could not create the client" }, { status: 500 });
      clientId = created.id;
    }
  }

  const check = await adminSlotCheck(when, duration, b.force === true);
  if (check.problem) {
    return NextResponse.json({ error: check.message, code: check.problem === "overlap" ? "overlap" : "outside_rules" }, { status: 409 });
  }

  const now = new Date().toISOString();
  const { data, error } = await db.from("appointments").insert({
    client_id: clientId, service_id: service.id, scheduled_at: new Date(when).toISOString(), duration_minutes: duration,
    timezone: tz, amount_usd: amount, status, source: "admin",
    payment_received_at: status === "confirmed" ? now : null,
    admin_notes: str("admin_notes", 5000), client_notes: str("client_notes", 2000),
  }).select("id").single();
  if (error || !data) {
    if (error?.code === "23P01" || error?.code === "23505") return NextResponse.json({ error: "Another session is already booked at that time.", code: "overlap" }, { status: 409 });
    console.error("Admin booking error:", error);
    return NextResponse.json({ error: "Could not book the session" }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
