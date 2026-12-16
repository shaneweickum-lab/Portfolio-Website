import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** Paid course enrolments: those awaiting payment, and the most recent confirmed ones. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const db = supabaseServer();
  // Enrolments that cost something, plus free ones that came through a promo code (so they can be seen and revoked).
  const { data: redeemed } = await db.from("promo_redemptions").select("enrollment_id").not("enrollment_id", "is", null);
  const freeIds = (redeemed ?? []).map((r) => r.enrollment_id as string);
  const { data, error } = await db
    .from("enrollments")
    .select("id, status, amount_usd, requested_at, paid_at, payment_method, progress_percent, client:clients(id, name, email), course:courses(id, title, slug)")
    .or(freeIds.length ? `amount_usd.gt.0,id.in.(${freeIds.join(",")})` : "amount_usd.gt.0")
    .order("requested_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("Admin enrollments error:", error);
    return NextResponse.json({ error: "Failed to load course enrolments" }, { status: 500 });
  }
  return NextResponse.json(data);
}
