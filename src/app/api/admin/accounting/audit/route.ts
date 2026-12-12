import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** The latest 300 changes to the books. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseServer()
    .from("accounting_audit").select("id, at, admin_email, action, summary").order("at", { ascending: false }).limit(300);
  if (error) {
    console.error("Accounting audit load error:", error);
    return NextResponse.json({ error: "Failed to load the activity log" }, { status: 500 });
  }
  return NextResponse.json({ items: data ?? [] });
}
