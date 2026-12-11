import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { supabaseServer } from "@/lib/supabase/server";

const PERIODS = [30, 90, 180, 365];

/** Daily job (Vercel Cron): deletes journal entries older than each client's chosen retention. */
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = supabaseServer();
  let removed = 0;

  for (const days of PERIODS) {
    const { data: settings, error } = await supabase
      .from("journal_settings").select("client_id").eq("retention_days", days);
    if (error) {
      console.error("Retention settings error:", error);
      return NextResponse.json({ error: "Failed" }, { status: 500 });
    }
    const ids = (settings ?? []).map((s) => s.client_id);
    if (!ids.length) continue;

    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
    const { data: deleted, error: delError } = await supabase
      .from("journal_entries").delete().in("client_id", ids).lt("created_at", cutoff).select("id");
    if (delError) {
      console.error("Retention delete error:", delError);
      return NextResponse.json({ error: "Failed" }, { status: 500 });
    }
    removed += deleted?.length ?? 0;
  }

  return NextResponse.json({ removed });
}
