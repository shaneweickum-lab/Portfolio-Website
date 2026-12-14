import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireClient, createSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;

  const limited = await rateLimit(request, "change-password", 5, 15 * 60_000);
  if (limited) return limited;

  let body: { current_password?: unknown; new_password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const current = typeof body.current_password === "string" ? body.current_password : "";
  const next = typeof body.new_password === "string" ? body.new_password : "";

  if (!current) return NextResponse.json({ error: "Please enter your current password" }, { status: 400 });
  if (next.length < 8 || next.length > 72) {
    return NextResponse.json({ error: "New password must be 8-72 characters" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data: auth } = await supabase
    .from("auth_users").select("password_hash, email").eq("client_id", session.clientId).single();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(await bcrypt.compare(current, auth.password_hash))) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 403 });
  }
  if (current === next || (await bcrypt.compare(next, auth.password_hash))) {
    return NextResponse.json({ error: "Choose a password you haven't used here before" }, { status: 400 });
  }

  const { error: dbError } = await supabase
    .from("auth_users")
    .update({ password_hash: await bcrypt.hash(next, 12), updated_at: new Date().toISOString() })
    .eq("client_id", session.clientId);
  if (dbError) {
    console.error("Password update error:", dbError);
    return NextResponse.json({ error: "Could not update password" }, { status: 500 });
  }

  await createSession(session.clientId, auth.email);
  return NextResponse.json({ ok: true });
}
