import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const supabase = supabaseServer();
  const [{ data: client }, { data: auth }] = await Promise.all([
    supabase.from("clients").select("id, name, email, timezone").eq("id", session.clientId).single(),
    supabase.from("auth_users").select("verified").eq("client_id", session.clientId).single(),
  ]);
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  return NextResponse.json({ client, verified: auth?.verified ?? false });
}
