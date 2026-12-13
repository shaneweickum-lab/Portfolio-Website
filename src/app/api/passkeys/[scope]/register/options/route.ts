import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { currentOwner, holdChallenge, isScope, MAX_PASSKEYS, RP_NAME, relyingParty } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(request: NextRequest, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const limited = rateLimit(request, `pk-reg-${scope}`, 20, 15 * 60_000);
  if (limited) return limited;
  const who = await currentOwner(scope);
  if (who.error) return who.error;

  const { data: existing } = await supabaseServer().from("passkeys").select("credential_id, transports")
    .eq("owner_kind", scope).eq("owner_id", who.owner.id);
  if ((existing?.length ?? 0) >= MAX_PASSKEYS) {
    return NextResponse.json({ error: `You can keep up to ${MAX_PASSKEYS} passkeys. Remove one to add another.` }, { status: 400 });
  }

  const { rpID } = relyingParty(request);
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: who.owner.label,
    userID: new TextEncoder().encode(who.owner.id),
    attestationType: "none",
    // Discoverable, so signing in needs no email; no platform restriction, so a phone can be used via QR code.
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
    excludeCredentials: (existing ?? []).map((c) => ({ id: c.credential_id, transports: c.transports as never })),
  });
  await holdChallenge(scope, "register", options.challenge, who.owner.id);
  return NextResponse.json(options);
}
