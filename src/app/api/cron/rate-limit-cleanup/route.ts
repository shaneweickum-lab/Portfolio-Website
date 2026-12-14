import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { supabaseServer } from "@/lib/supabase/server";

/** Daily job (Vercel Cron): removes rate-limit windows that have expired. */
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseServer().from("rate_limits").delete().lt("reset_at", new Date().toISOString()).select("key");
  if (error) {
    console.error("Rate limit cleanup error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
  return NextResponse.json({ removed: data?.length ?? 0 });
}
