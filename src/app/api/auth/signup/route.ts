import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseServer } from "@/lib/supabase/server";
import { createSession, sessionConfigured, SESSION_MISCONFIGURED } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { isValidTimezone, normalizeEmail } from "@/lib/validate";

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "signup", 5, 60 * 60_000);
  if (limited) return limited;

  let body: { email?: unknown; password?: unknown; name?: unknown; timezone?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const timezone = isValidTimezone(body.timezone) ? body.timezone : null;

  if (!email) return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });
  if (!name || name.length > 120) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  if (password.length < 8 || password.length > 72) {
    return NextResponse.json({ error: "Password must be 8-72 characters" }, { status: 400 });
  }

  if (!sessionConfigured()) return NextResponse.json(SESSION_MISCONFIGURED, { status: 503 });

  const supabase = supabaseServer();

  const { data: existingAuth } = await supabase.from("auth_users").select("id").eq("email", email).maybeSingle();
  if (existingAuth) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  // A guest booking may already have created a client row for this email.
  const { data: existingClient } = await supabase
    .from("clients").select("id, name, email").eq("email", email).maybeSingle();

  let client = existingClient;
  let verified = true;

  if (client) {
    // Anyone can type any email. If bookings already exist under it, the new
    // account must NOT see them until email ownership is proven.
    const { count } = await supabase
      .from("appointments").select("id", { count: "exact", head: true }).eq("client_id", client.id);
    verified = (count ?? 0) === 0;
  } else {
    const { data: created, error } = await supabase
      .from("clients").insert({ name, email, timezone }).select("id, name, email").single();
    if (error || !created) {
      console.error("Client creation error:", error);
      return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
    }
    client = created;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const { error: authError } = await supabase
    .from("auth_users").insert({ client_id: client.id, email, password_hash: passwordHash, verified });
  if (authError) {
    console.error("Auth creation error:", authError);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }

  await supabase.from("journal_settings").insert({ client_id: client.id, retention_days: 365 });
  await createSession(client.id, email);

  return NextResponse.json(
    { client: { id: client.id, name: client.name, email: client.email }, verified },
    { status: 201 }
  );
}
