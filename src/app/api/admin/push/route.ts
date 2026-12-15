import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { isAllowedPushEndpoint, pushConfigured } from "@/lib/push";

const B64URL = /^[A-Za-z0-9_-]{8,200}$/;

function cleanPrefs(raw: unknown): { bookings: boolean; agenda: boolean; reports: boolean } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.bookings !== "boolean" || typeof r.agenda !== "boolean") return null;
  return { bookings: r.bookings, agenda: r.agenda, reports: r.reports !== false };
}

/** Is push set up on the server, and (given ?endpoint=) is this device subscribed? */
export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const configured = pushConfigured();
  const endpoint = request.nextUrl.searchParams.get("endpoint");
  let prefs: { bookings: boolean; agenda: boolean; reports: boolean } | null = null;
  if (endpoint && isAllowedPushEndpoint(endpoint)) {
    const { data } = await supabaseServer()
      .from("admin_push_subscriptions").select("prefs").eq("endpoint", endpoint).eq("admin_id", session.sub).maybeSingle();
    if (data) prefs = cleanPrefs(data.prefs) ?? { bookings: true, agenda: true, reports: true };
  }
  return NextResponse.json({
    configured,
    publicKey: configured ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : null,
    subscribed: prefs !== null,
    prefs,
  });
}

/** Save (or update) this device's subscription. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!pushConfigured()) return NextResponse.json({ error: "Notifications aren't set up on the server yet" }, { status: 503 });

  let body: { subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; prefs?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const sub = body.subscription;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (!sub || !isAllowedPushEndpoint(sub.endpoint) || typeof p256dh !== "string" || typeof auth !== "string"
    || !B64URL.test(p256dh) || !B64URL.test(auth)) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }
  const prefs = cleanPrefs(body.prefs) ?? { bookings: true, agenda: true, reports: true };

  const { error } = await supabaseServer().from("admin_push_subscriptions").upsert(
    {
      admin_id: session.sub,
      endpoint: sub.endpoint,
      p256dh,
      auth,
      prefs,
      user_agent: (request.headers.get("user-agent") ?? "").slice(0, 300),
    },
    { onConflict: "endpoint" }
  );
  if (error) {
    console.error("Push subscribe error:", error);
    return NextResponse.json({ error: "Could not save notification settings" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, prefs });
}

/** Change which notifications this device receives. */
export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { endpoint?: unknown; prefs?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const prefs = cleanPrefs(body.prefs);
  if (!isAllowedPushEndpoint(body.endpoint) || !prefs) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { data, error } = await supabaseServer()
    .from("admin_push_subscriptions").update({ prefs }).eq("endpoint", body.endpoint).eq("admin_id", session.sub).select("id");
  if (error) return NextResponse.json({ error: "Could not update settings" }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "This device isn't subscribed" }, { status: 404 });
  return NextResponse.json({ ok: true, prefs });
}

/** Turn notifications off for this device. */
export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: { endpoint?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!isAllowedPushEndpoint(body.endpoint)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  await supabaseServer().from("admin_push_subscriptions").delete().eq("endpoint", body.endpoint).eq("admin_id", session.sub);
  return NextResponse.json({ ok: true });
}
