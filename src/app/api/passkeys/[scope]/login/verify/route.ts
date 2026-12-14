import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { createAdminSession } from "@/lib/admin-auth";
import { createSession, sessionConfigured, SESSION_MISCONFIGURED } from "@/lib/auth/client";
import { b64, isScope, relyingParty, takeChallenge, type PasskeyRow } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

const FAIL = { error: "That passkey wasn't recognised. Try again, or sign in with your password." };

export async function POST(request: NextRequest, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const limited = await rateLimit(request, `pk-loginv-${scope}`, scope === "admin" ? 10 : 20, 15 * 60_000);
  if (limited) return limited;

  const body = (await request.json().catch(() => null)) as { response?: AuthenticationResponseJSON } | null;
  const held = await takeChallenge(scope, "login");
  if (!body?.response || typeof body.response.id !== "string" || !held) {
    return NextResponse.json({ error: "That request expired. Please try again." }, { status: 400 });
  }
  if (scope === "client" && !sessionConfigured()) return NextResponse.json(SESSION_MISCONFIGURED, { status: 503 });

  const db = supabaseServer();
  const { data: row } = await db.from("passkeys").select("*")
    .eq("credential_id", body.response.id).eq("owner_kind", scope).maybeSingle<PasskeyRow>();
  if (!row) return NextResponse.json(FAIL, { status: 401 });

  const { rpID, origin } = relyingParty(request);
  try {
    const v = await verifyAuthenticationResponse({
      response: body.response, expectedChallenge: held.challenge, expectedOrigin: origin, expectedRPID: rpID,
      requireUserVerification: scope === "admin",
      credential: { id: row.credential_id, publicKey: b64.dec(row.public_key), counter: Number(row.counter), transports: row.transports as never },
    });
    if (!v.verified) return NextResponse.json(FAIL, { status: 401 });
    await db.from("passkeys").update({ counter: v.authenticationInfo.newCounter, last_used_at: new Date().toISOString() }).eq("id", row.id);
  } catch (err) {
    console.error("[passkeys] sign-in failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(FAIL, { status: 401 });
  }

  if (scope === "admin") {
    const { data: admin } = await db.from("admin_users").select("id, email, password_changed_at").eq("id", row.owner_id).maybeSingle();
    if (!admin) return NextResponse.json(FAIL, { status: 401 });
    await createAdminSession(admin);
    return NextResponse.json({ ok: true });
  }
  const { data: client } = await db.from("clients").select("id, email").eq("id", row.owner_id).maybeSingle();
  const { data: auth } = client ? await db.from("auth_users").select("id").eq("client_id", client.id).maybeSingle() : { data: null };
  if (!client || !auth) return NextResponse.json(FAIL, { status: 401 });
  await createSession(client.id, client.email);
  return NextResponse.json({ ok: true });
}
