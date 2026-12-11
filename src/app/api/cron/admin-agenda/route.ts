import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { businessDayBounds, formatBusinessTime } from "@/lib/agenda";
import { pendingCount, sendAdminPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";

/** Morning job (Vercel Cron): pushes today's confirmed sessions and any requests still awaiting payment. */
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { start, end } = businessDayBounds();
  const { data, error } = await supabaseServer()
    .from("appointments")
    .select("scheduled_at, service:services(name)")
    .eq("status", "confirmed")
    .gte("scheduled_at", new Date(start).toISOString())
    .lt("scheduled_at", new Date(end).toISOString())
    .order("scheduled_at", { ascending: true });
  if (error) {
    console.error("Agenda query error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }

  const sessions = data ?? [];
  const waiting = await pendingCount();
  if (!sessions.length && !waiting) return NextResponse.json({ sent: 0, reason: "nothing to report" });

  const first = sessions[0];
  const service = first && (Array.isArray(first.service) ? first.service[0] : first.service);
  const lines = [
    sessions.length
      ? `${sessions.length} session${sessions.length === 1 ? "" : "s"} today, first at ${formatBusinessTime(first.scheduled_at)}${service?.name ? ` (${service.name})` : ""}`
      : "No sessions today",
    waiting ? `${waiting} request${waiting === 1 ? "" : "s"} awaiting payment` : null,
  ].filter(Boolean);

  const sent = await sendAdminPush("agenda", {
    title: "Today at the Observatory",
    body: lines.join(" · "),
    url: sessions.length ? "/admin/appointments?status=confirmed" : "/admin/appointments?status=pending_payment",
    tag: "agenda",
    badge: waiting,
  });
  return NextResponse.json({ sent });
}
