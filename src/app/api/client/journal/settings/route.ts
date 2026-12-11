import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

const ALLOWED = [30, 90, 180, 365, null];

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const { data } = await supabaseServer().from("journal_settings")
    .select("retention_days, is_encrypted, password_protected").eq("client_id", session.clientId).maybeSingle();
  return NextResponse.json(data ?? { retention_days: 365, is_encrypted: false, password_protected: false });
}

export async function PUT(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;

  let body: { retention_days?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const days = body.retention_days === null ? null : Number(body.retention_days);
  if (!ALLOWED.includes(days as number | null)) {
    return NextResponse.json({ error: "Invalid retention period" }, { status: 400 });
  }

  const { data, error: dbError } = await supabaseServer().from("journal_settings")
    .upsert({ client_id: session.clientId, retention_days: days, updated_at: new Date().toISOString() }, { onConflict: "client_id" })
    .select("retention_days").single();
  if (dbError) return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  return NextResponse.json(data);
}
