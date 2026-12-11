import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** Paid course enrolments: those awaiting payment, and the most recent confirmed ones. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await supabaseServer()
    .from("enrollments")
    .select("id, status, amount_usd, requested_at, paid_at, progress_percent, client:clients(id, name, email), course:courses(id, title, slug)")
    .gt("amount_usd", 0)
    .order("requested_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("Admin enrollments error:", error);
    return NextResponse.json({ error: "Failed to load course enrolments" }, { status: 500 });
  }
  return NextResponse.json(data);
}
