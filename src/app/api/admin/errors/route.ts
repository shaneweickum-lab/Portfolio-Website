import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = supabaseServer();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [rows, last24] = await Promise.all([
    db.from("error_log").select("id, source, message, digest, path, detail, created_at").order("created_at", { ascending: false }).limit(50),
    db.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (rows.error) return NextResponse.json({ error: "Failed to load the error log" }, { status: 500 });
  return NextResponse.json({ last24h: last24.count ?? 0, errors: rows.data ?? [] });
}

export async function DELETE() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { error } = await supabaseServer().from("error_log").delete().gte("created_at", "1970-01-01");
  if (error) return NextResponse.json({ error: "Could not clear the log" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
