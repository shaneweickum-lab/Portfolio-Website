import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { b64, currentOwner, isScope, relyingParty, takeChallenge } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(request: NextRequest, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const limited = await rateLimit(request, `pk-regv-${scope}`, 20, 15 * 60_000);
  if (limited) return limited;
  const who = await currentOwner(scope);
  if (who.error) return who.error;

  const body = (await request.json().catch(() => null)) as { response?: RegistrationResponseJSON; name?: unknown } | null;
  const held = await takeChallenge(scope, "register");
  if (!body?.response || !held || held.owner !== who.owner.id) {
    return NextResponse.json({ error: "That request expired. Please try again." }, { status: 400 });
  }
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 60) : "Passkey";

  const { rpID, origin } = relyingParty(request);
  try {
    const v = await verifyRegistrationResponse({
      response: body.response, expectedChallenge: held.challenge, expectedOrigin: origin, expectedRPID: rpID,
    });
    if (!v.verified || !v.registrationInfo) return NextResponse.json({ error: "The passkey could not be verified." }, { status: 400 });
    const c = v.registrationInfo.credential;
    const { error } = await supabaseServer().from("passkeys").insert({
      owner_kind: scope, owner_id: who.owner.id, credential_id: c.id, public_key: b64.enc(c.publicKey),
      counter: c.counter, transports: c.transports ?? [], backed_up: v.registrationInfo.credentialBackedUp, name,
    });
    if (error) {
      const dup = error.code === "23505";
      return NextResponse.json({ error: dup ? "That passkey is already saved." : "The passkey could not be saved." }, { status: dup ? 409 : 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[passkeys] registration failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "The passkey could not be verified." }, { status: 400 });
  }
}
