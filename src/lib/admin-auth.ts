import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireSecret } from "@/lib/secrets";
import { supabaseServer } from "@/lib/supabase/server";

const COOKIE = "admin_session";
const MAX_AGE = 12 * 60 * 60; // 12 hours

export interface AdminSession {
  role: "admin";
  sub: string; // admin_users.id
  email: string;
  pv: number; // password_changed_at (ms): changing the password ends every older session
}

export interface AdminRecord {
  id: string;
  email: string;
  password_hash: string;
  password_changed_at: string;
}

export async function findAdminByEmail(email: string): Promise<AdminRecord | null> {
  const { data } = await supabaseServer()
    .from("admin_users")
    .select("id, email, password_hash, password_changed_at")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return data ?? null;
}

export async function createAdminSession(admin: Pick<AdminRecord, "id" | "email" | "password_changed_at">) {
  const token = jwt.sign(
    { role: "admin", sub: admin.id, email: admin.email, pv: new Date(admin.password_changed_at).getTime() },
    requireSecret("ADMIN_JWT_SECRET"),
    { expiresIn: MAX_AGE }
  );
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax (not Strict) so launching the installed phone app sends the cookie. Every state-changing
    // admin endpoint is POST/PATCH/DELETE, which Lax never sends cross-site.
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    const payload = jwt.verify(token, requireSecret("ADMIN_JWT_SECRET")) as AdminSession;
    if (payload.role !== "admin" || !payload.sub) return null;

    // The account must still exist and the password must not have changed since sign-in.
    const { data } = await supabaseServer()
      .from("admin_users")
      .select("email, password_changed_at")
      .eq("id", payload.sub)
      .maybeSingle();
    if (!data || new Date(data.password_changed_at).getTime() !== payload.pv) return null;
    return { ...payload, email: data.email };
  } catch {
    return null;
  }
}

/** Use at the top of every admin route handler:
 *    const denied = await requireAdmin(); if (denied) return denied; */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}
