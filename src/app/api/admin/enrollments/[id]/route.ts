import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

// confirm: pending_payment -> active (payment received); decline: remove a pending request;
// revoke: remove an active paid enrolment (e.g. after a refund). Removal also deletes that client's progress in it.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: { action?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const action = body.action;
  if (action !== "confirm" && action !== "decline" && action !== "revoke") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data: current } = await supabase.from("enrollments").select("id, status, amount_usd").eq("id", id).maybeSingle();
  if (!current || !(Number(current.amount_usd) > 0)) return NextResponse.json({ error: "Enrolment not found" }, { status: 404 });

  if (action === "confirm") {
    if (current.status !== "pending_payment") return NextResponse.json({ error: "This enrolment is already confirmed" }, { status: 409 });
    const { error } = await supabase.from("enrollments")
      .update({ status: "active", paid_at: new Date().toISOString() }).eq("id", id).eq("status", "pending_payment");
    if (error) {
      console.error("Enrolment confirm error:", error);
      return NextResponse.json({ error: "Could not confirm the payment" }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status: "active" });
  }

  if (action === "decline" && current.status !== "pending_payment") {
    return NextResponse.json({ error: "Only unpaid requests can be declined" }, { status: 409 });
  }
  if (action === "revoke" && current.status !== "active") {
    return NextResponse.json({ error: "Only confirmed enrolments can be revoked" }, { status: 409 });
  }
  const { error } = await supabase.from("enrollments").delete().eq("id", id);
  if (error) {
    console.error("Enrolment removal error:", error);
    return NextResponse.json({ error: "Could not update the enrolment" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status: "removed" });
}
