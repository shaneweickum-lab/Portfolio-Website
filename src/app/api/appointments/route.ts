import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { isValidTimezone, normalizeEmail, UUID_RE } from "@/lib/validate";

interface BookingRequest {
  service_id?: unknown;
  scheduled_at?: unknown;
  timezone?: unknown;
  client_name?: unknown;
  client_email?: unknown;
  client_notes?: unknown;
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "booking", 10, 10 * 60_000);
  if (limited) return limited;

  let body: BookingRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = normalizeEmail(body.client_email);
  const name = typeof body.client_name === "string" ? body.client_name.trim() : "";
  const notes = typeof body.client_notes === "string" ? body.client_notes.trim().slice(0, 2000) : null;
  const when = typeof body.scheduled_at === "string" ? new Date(body.scheduled_at) : null;

  if (typeof body.service_id !== "string" || !UUID_RE.test(body.service_id)) {
    return NextResponse.json({ error: "Please choose a service" }, { status: 400 });
  }
  if (!when || Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60 * 60_000) {
    return NextResponse.json({ error: "Please choose a time at least an hour from now" }, { status: 400 });
  }
  if (!isValidTimezone(body.timezone)) return NextResponse.json({ error: "Invalid timezone" }, { status: 400 });
  if (!name || name.length > 120) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  if (!email) return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });

  const supabase = supabaseServer();

  const { data: service } = await supabase
    .from("services").select("*").eq("id", body.service_id).eq("active", true).single();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });

  let { data: client } = await supabase.from("clients").select("id").eq("email", email).maybeSingle();
  if (!client) {
    const { data: created, error } = await supabase
      .from("clients").insert({ name, email, timezone: body.timezone }).select("id").single();
    if (error || !created) {
      console.error("Client creation error:", error);
      return NextResponse.json({ error: "Failed to create client record" }, { status: 500 });
    }
    client = created;
  }

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .insert({
      client_id: client.id,
      service_id: service.id,
      scheduled_at: when.toISOString(),
      duration_minutes: service.duration_minutes,
      timezone: body.timezone,
      amount_usd: service.price_usd,
      client_notes: notes,
      status: "pending_payment",
      cash_app_qr_sent_at: new Date().toISOString(),
    })
    .select("id, scheduled_at, status, amount_usd")
    .single();

  if (appointmentError) {
    // 23505 = unique_violation from the double-booking index
    if (appointmentError.code === "23505") {
      return NextResponse.json({ error: "This time slot was just taken. Please pick another." }, { status: 409 });
    }
    console.error("Appointment creation error:", appointmentError);
    return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
  }

  const cashAppTag = process.env.NEXT_PUBLIC_CASH_APP_TAG || "$shane0423";
  return NextResponse.json(
    {
      appointment,
      payment_url: `https://cash.app/${cashAppTag}/${service.price_usd}`,
      message: "Appointment requested. Complete payment to confirm it.",
    },
    { status: 201 }
  );
}
