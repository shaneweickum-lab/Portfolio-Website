import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireSecret } from "@/lib/secrets";

const COOKIE = "client_session";
const MAX_AGE = 7 * 24 * 60 * 60;

export interface ClientSession {
  clientId: string;
  email: string;
  iat: number;
  exp: number;
}

export async function createSession(clientId: string, email: string): Promise<void> {
  const token = jwt.sign({ clientId, email }, requireSecret("JWT_SECRET"), { expiresIn: MAX_AGE });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getSession(): Promise<ClientSession | null> {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    return jwt.verify(token, requireSecret("JWT_SECRET")) as ClientSession;
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function requireClient(): Promise<
  { session: ClientSession; error: null } | { session: null; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { session: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null };
}
