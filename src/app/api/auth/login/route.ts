import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseServer } from "@/lib/supabase/server";
import { createSession, sessionConfigured, SESSION_MISCONFIGURED } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/validate";

const DUMMY_HASH = bcrypt.hashSync("timing-equalizer", 10);

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "login", 10, 15 * 60_000);
  if (limited) return limited;

  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  if (!sessionConfigured()) return NextResponse.json(SESSION_MISCONFIGURED, { status: 503 });

  const { data: auth } = await supabaseServer()
    .from("auth_users")
    .select("password_hash, verified, client:clients(id, name, email)")
    .eq("email", email)
    .maybeSingle();

  const ok = await bcrypt.compare(password, auth?.password_hash ?? DUMMY_HASH);
  const client = (Array.isArray(auth?.client) ? auth?.client[0] : auth?.client) as
    | { id: string; name: string; email: string } | null | undefined;
  if (!auth || !ok || !client) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await createSession(client.id, email);
  return NextResponse.json({ client, verified: auth.verified });
}
