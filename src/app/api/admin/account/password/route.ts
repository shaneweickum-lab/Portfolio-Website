import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminSession, getAdminSession } from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

const MIN_ADMIN_PASSWORD = 12;

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await rateLimit(request, "admin-password", 5, 15 * 60_000);
  if (limited) return limited;

  let body: { current_password?: unknown; new_password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { current_password: current, new_password: next } = body;
  if (typeof current !== "string" || typeof next !== "string") {
    return NextResponse.json({ error: "Current and new password are required" }, { status: 400 });
  }
  if (next.length < MIN_ADMIN_PASSWORD || next.length > 72) {
    return NextResponse.json({ error: `New password must be ${MIN_ADMIN_PASSWORD}–72 characters` }, { status: 400 });
  }
  if (next === current) {
    return NextResponse.json({ error: "New password must be different from the current one" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data: admin } = await supabase
    .from("admin_users")
    .select("id, email, password_hash")
    .eq("id", session.sub)
    .maybeSingle();
  if (!admin || !(await bcrypt.compare(current, admin.password_hash))) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 403 });
  }

  const changedAt = new Date().toISOString();
  const { error } = await supabase
    .from("admin_users")
    .update({ password_hash: await bcrypt.hash(next, 12), password_changed_at: changedAt })
    .eq("id", admin.id);
  if (error) {
    console.error("Admin password update failed:", error);
    return NextResponse.json({ error: "Could not update password" }, { status: 500 });
  }

  // Other devices are signed out (their session carries the old version); keep this one.
  await createAdminSession({ id: admin.id, email: admin.email, password_changed_at: changedAt });
  return NextResponse.json({ ok: true });
}
