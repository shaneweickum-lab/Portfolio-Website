import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { isValidTimezone, UUID_RE } from "@/lib/validate";
import { expireStaleHolds, parseDate, queryWindow, slotsForClientDate } from "@/lib/slots";

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "availability", 60, 60_000);
  if (limited) return limited;

  let body: { service_id?: unknown; date?: unknown; timezone?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const date = parseDate(body.date);
  if (typeof body.service_id !== "string" || !UUID_RE.test(body.service_id) || !date || !isValidTimezone(body.timezone)) {
    return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
  }
  const timezone = body.timezone;

  const supabase = supabaseServer();

  const { data: service } = await supabase
    .from("services")
    .select("duration_minutes, coming_soon")
    .eq("id", body.service_id)
    .eq("active", true)
    .single();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });
  if (service.coming_soon) return NextResponse.json({ error: "This service isn't open for booking yet" }, { status: 409 });

  await expireStaleHolds(supabase);

  // One practitioner: ANY non-cancelled appointment blocks time, whatever the service.
  const window = queryWindow(date);
  const { data: busy, error } = await supabase
    .from("appointments")
    .select("scheduled_at, duration_minutes")
    .gte("scheduled_at", window.from)
    .lt("scheduled_at", window.to)
    .neq("status", "cancelled");
  if (error) {
    console.error("Availability query error:", error);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }

  const slots = slotsForClientDate(date, timezone, service.duration_minutes, busy ?? []).map((ms) => ({
    time: new Date(ms).toISOString(),
    display: new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone }),
  }));

  return NextResponse.json({ slots }, { status: 200 });
}
