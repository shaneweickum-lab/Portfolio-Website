import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { isAllowedPushEndpoint, pushConfigured } from "@/lib/push";

const B64URL = /^[A-Za-z0-9_-]{8,200}$/;
type Prefs = { sessions: boolean; friends: boolean };

function cleanPrefs(raw: unknown): Prefs | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.sessions !== "boolean" || typeof r.friends !== "boolean") return null;
  return { sessions: r.sessions, friends: r.friends };
}

async function readJson<T>(request: NextRequest): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

/** Is push set up on the server, and (given ?endpoint=) is this device subscribed for this client? */
export async function GET(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const configured = pushConfigured();
  const endpoint = request.nextUrl.searchParams.get("endpoint");
  let prefs: Prefs | null = null;
  if (endpoint && isAllowedPushEndpoint(endpoint)) {
    const { data } = await supabaseServer()
      .from("client_push_subscriptions").select("prefs").eq("endpoint", endpoint).eq("client_id", session.clientId).maybeSingle();
    if (data) prefs = cleanPrefs(data.prefs) ?? { sessions: true, friends: true };
  }
  return NextResponse.json({
    configured,
    publicKey: configured ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : null,
    subscribed: prefs !== null,
    prefs,
  });
}

/** Save this device's subscription for the signed-in client (moves it over if another account had it). */
export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "client-push", 30, 60 * 60_000);
  if (limited) return limited;
  if (!pushConfigured()) return NextResponse.json({ error: "Notifications aren't available yet" }, { status: 503 });

  const body = await readJson<{ subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; prefs?: unknown }>(request);
  const sub = body?.subscription;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (!sub || !isAllowedPushEndpoint(sub.endpoint) || typeof p256dh !== "string" || typeof auth !== "string"
    || !B64URL.test(p256dh) || !B64URL.test(auth)) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }
  const prefs = cleanPrefs(body?.prefs) ?? { sessions: true, friends: true };
  const { error: e } = await supabaseServer().from("client_push_subscriptions").upsert(
    { client_id: session.clientId, endpoint: sub.endpoint, p256dh, auth, prefs, user_agent: (request.headers.get("user-agent") ?? "").slice(0, 300) },
    { onConflict: "endpoint" }
  );
  if (e) {
    console.error("Client push subscribe error:", e);
    return NextResponse.json({ error: "Could not save notification settings" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, prefs });
}

/** Change which notifications this device receives. */
export async function PATCH(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const body = await readJson<{ endpoint?: unknown; prefs?: unknown }>(request);
  const prefs = cleanPrefs(body?.prefs);
  if (!body || !isAllowedPushEndpoint(body.endpoint) || !prefs) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { data, error: e } = await supabaseServer()
    .from("client_push_subscriptions").update({ prefs }).eq("endpoint", body.endpoint).eq("client_id", session.clientId).select("id");
  if (e) return NextResponse.json({ error: "Could not update settings" }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "This device isn't subscribed" }, { status: 404 });
  return NextResponse.json({ ok: true, prefs });
}

/** Turn notifications off for this device (also called on log out). */
export async function DELETE(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const body = await readJson<{ endpoint?: unknown }>(request);
  if (!body || !isAllowedPushEndpoint(body.endpoint)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await supabaseServer().from("client_push_subscriptions").delete().eq("endpoint", body.endpoint).eq("client_id", session.clientId);
  return NextResponse.json({ ok: true });
}
