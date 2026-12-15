import { NextRequest, NextResponse, after } from "next/server";
import { sendClientPush } from "@/lib/push";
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
  const { data: current } = await supabase.from("enrollments").select("id, status, amount_usd, client_id, course:courses(title, slug)").eq("id", id).maybeSingle();
  const { data: viaCode } = current ? await supabase.from("promo_redemptions").select("id").eq("enrollment_id", id).maybeSingle() : { data: null };
  if (!current || !(Number(current.amount_usd) > 0 || viaCode)) return NextResponse.json({ error: "Enrolment not found" }, { status: 404 });

  if (action === "confirm") {
    if (current.status !== "pending_payment") return NextResponse.json({ error: "This enrolment is already confirmed" }, { status: 409 });
    const { error } = await supabase.from("enrollments")
      .update({ status: "active", paid_at: new Date().toISOString() }).eq("id", id).eq("status", "pending_payment");
    if (error) {
      console.error("Enrolment confirm error:", error);
      return NextResponse.json({ error: "Could not confirm the payment" }, { status: 500 });
    }
    const course = (Array.isArray(current.course) ? current.course[0] : current.course) as { title: string; slug: string } | null;
    after(() => sendClientPush(current.client_id, "sessions", {
      title: "Your course is open ✦",
      body: `${course?.title ?? "Your course"} is ready. Begin whenever you like.`,
      url: course?.slug ? `/client/learning/${course.slug}` : "/client/learning",
      tag: `course-${id}`,
    }));
    return NextResponse.json({ ok: true, status: "active" });
  }

  if (action === "decline" && current.status !== "pending_payment") {
    return NextResponse.json({ error: "Only unpaid requests can be declined" }, { status: 409 });
  }
  if (action === "revoke" && current.status !== "active") {
    return NextResponse.json({ error: "Only confirmed enrolments can be revoked" }, { status: 409 });
  }
  // A declined request never became a sale, so a promo code it used gets its use back (and the student may try again).
  if (action === "decline") {
    const { data: red } = await supabase.from("promo_redemptions").select("id, code_id").eq("enrollment_id", id).maybeSingle();
    if (red) {
      await supabase.from("promo_redemptions").delete().eq("id", red.id);
      await supabase.rpc("promo_give_back_use", { p_id: red.code_id });
    }
  }
  const { error } = await supabase.from("enrollments").delete().eq("id", id);
  if (error) {
    console.error("Enrolment removal error:", error);
    return NextResponse.json({ error: "Could not update the enrolment" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status: "removed" });
}
