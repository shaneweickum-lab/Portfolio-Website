import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSession } from "@/lib/auth/client";
import { requireSecret } from "@/lib/secrets";
import { supabaseServer } from "@/lib/supabase/server";

/**
 * Passkeys (WebAuthn) for both sign-ins. On a computer, the browser offers "Use a phone or tablet" and shows a
 * QR code: scanning it with a phone signs in with the passkey stored there. Nothing about that flow is custom;
 * the browser provides it as long as the passkey ceremony is started without forcing a platform authenticator.
 */

export type Scope = "client" | "admin";
export const isScope = (s: string): s is Scope => s === "client" || s === "admin";

export interface PasskeyRow {
  id: string;
  owner_kind: Scope;
  owner_id: string;
  credential_id: string;
  public_key: string;
  counter: number;
  transports: string[];
  backed_up: boolean;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

/** Where the person wants the new passkey to live. */
export type Place = "device" | "phone" | "key";
export const isPlace = (v: unknown): v is Place => v === "device" || v === "phone" || v === "key";

/** The library turns the choice into the right authenticator attachment and browser hint
 *  (for "phone", the hint makes the browser open the QR-code sheet first). */
export const PREFERRED = { device: "localDevice", phone: "remoteDevice", key: "securityKey" } as const;

export const RP_NAME = "Shane Weickum";
export const MAX_PASSKEYS = 10;

/** The relying party is the host the browser is on; the origin must be the same host. */
export function relyingParty(request: NextRequest): { rpID: string; origin: string } {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return { rpID: host.split(":")[0], origin: `${proto}://${host}` };
}

const COOKIE = "pk_challenge";
const secretFor = (scope: Scope) => requireSecret(scope === "admin" ? "ADMIN_JWT_SECRET" : "JWT_SECRET");

/** The challenge travels in a short-lived signed cookie, so no server-side state is needed. */
export async function holdChallenge(scope: Scope, purpose: "register" | "login", challenge: string, owner?: string) {
  const token = jwt.sign({ scope, purpose, challenge, owner }, secretFor(scope), { expiresIn: 300 });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/passkeys", maxAge: 300,
  });
}

export async function takeChallenge(scope: Scope, purpose: "register" | "login"): Promise<{ challenge: string; owner?: string } | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  store.delete(COOKIE); // single use
  if (!token) return null;
  try {
    const p = jwt.verify(token, secretFor(scope)) as { scope: Scope; purpose: string; challenge: string; owner?: string };
    return p.scope === scope && p.purpose === purpose ? { challenge: p.challenge, owner: p.owner } : null;
  } catch {
    return null;
  }
}

export interface Owner { id: string; label: string }

/** The signed-in owner for this scope, or a 401. */
export async function currentOwner(scope: Scope): Promise<{ owner: Owner; error: null } | { owner: null; error: NextResponse }> {
  const unauthorized = { owner: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  if (scope === "admin") {
    const s = await getAdminSession();
    return s ? { owner: { id: s.sub, label: s.email }, error: null } : unauthorized;
  }
  const s = await getSession();
  if (!s) return unauthorized;
  const { data } = await supabaseServer().from("auth_users").select("id").eq("client_id", s.clientId).maybeSingle();
  return data ? { owner: { id: s.clientId, label: s.email }, error: null } : unauthorized;
}

export const b64 = {
  enc: (u: Uint8Array) => Buffer.from(u).toString("base64url"),
  dec: (s: string) => new Uint8Array(Buffer.from(s, "base64url")),
};

export const PUBLIC_FIELDS = "id, name, created_at, last_used_at, backed_up";
