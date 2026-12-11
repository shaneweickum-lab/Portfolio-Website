import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SELECT = `id, status, scheduled_at, duration_minutes, timezone, amount_usd,
  payment_received_at, reading_summary, client_notes, created_at, updated_at,
  client:clients(id, name, email, timezone),
  service:services(id, name, description)`;

// action -> [allowed current statuses, new status]
const TRANSITIONS: Record<string, [string[], string]> = {
  confirm: [["pending_payment"], "confirmed"],
  complete: [["confirmed"], "completed"],
  cancel: [["pending_payment", "confirmed"], "cancelled"],
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const { data, error } = await supabaseServer().from("appointments").select(SELECT).eq("id", id).single();
  if (error || !data) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: { action?: string; reading_summary?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.action !== undefined) {
    const rule = TRANSITIONS[body.action];
    if (!rule) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    const { data: current } = await supabase.from("appointments").select("status").eq("id", id).single();
    if (!current) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    if (!rule[0].includes(current.status)) {
      return NextResponse.json(
        { error: `Cannot ${body.action} an appointment that is ${current.status.replace("_", " ")}` },
        { status: 409 }
      );
    }
    update.status = rule[1];
    if (body.action === "confirm") update.payment_received_at = new Date().toISOString();
  }

  if (body.reading_summary !== undefined) {
    if (typeof body.reading_summary !== "string" || body.reading_summary.length > 20000) {
      return NextResponse.json({ error: "Invalid reading summary" }, { status: 400 });
    }
    update.reading_summary = body.reading_summary;
  }

  if (Object.keys(update).length === 1) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { data, error } = await supabase.from("appointments").update(update).eq("id", id).select(SELECT).single();
  if (error || !data) {
    console.error("Admin appointment update error:", error);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
  return NextResponse.json(data);
}
