import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireSecret } from "@/lib/secrets";

const COOKIE = "admin_session";
const MAX_AGE = 12 * 60 * 60; // 12 hours

export interface AdminSession {
  role: "admin";
  email: string;
}

export async function createAdminSession(email: string) {
  const token = jwt.sign({ role: "admin", email }, requireSecret("ADMIN_JWT_SECRET"), {
    expiresIn: MAX_AGE,
  });
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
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
    return payload.role === "admin" ? payload : null;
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
