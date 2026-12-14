import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { holdChallenge, isScope, relyingParty } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";

/** Usernameless: no email needed; the passkey itself says who is signing in. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const limited = await rateLimit(request, `pk-login-${scope}`, 30, 15 * 60_000);
  if (limited) return limited;
  const { rpID } = relyingParty(request);
  const options = await generateAuthenticationOptions({ rpID, userVerification: scope === "admin" ? "required" : "preferred" });
  await holdChallenge(scope, "login", options.challenge);
  return NextResponse.json(options);
}
