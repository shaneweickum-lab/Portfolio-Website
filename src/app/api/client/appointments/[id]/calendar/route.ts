import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** A calendar file (.ics) for one of the signed-in client's own live appointments. Contains no private notes. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const { data } = await supabaseServer()
    .from("appointments")
    .select("id, status, scheduled_at, duration_minutes, service:services(name)")
    .eq("id", id)
    .eq("client_id", session.clientId)
    .maybeSingle();
  if (!data || data.status === "cancelled") return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  const service = Array.isArray(data.service) ? data.service[0] : data.service;
  const start = new Date(data.scheduled_at).getTime();
  const end = start + data.duration_minutes * 60_000;
  const awaiting = data.status === "pending_payment";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Shane Weickum//Sessions//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${data.id}@shaneweickum.com`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`${service?.name ?? "Session"} with Shane Weickum${awaiting ? " (awaiting payment)" : ""}`)}`,
    awaiting ? `DESCRIPTION:${esc("Your time is held once your Cash App payment is received and confirmed.")}` : null,
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Your session starts in an hour",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((l): l is string => l !== null);

  return new NextResponse(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="session.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
