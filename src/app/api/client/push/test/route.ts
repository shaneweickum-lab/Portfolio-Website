import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { isAllowedPushEndpoint, sendClientPush } from "@/lib/push";

/** Sends a test notification to the calling device only. */
export async function POST(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "client-push-test", 5, 10 * 60_000);
  if (limited) return limited;
  let body: { endpoint?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!isAllowedPushEndpoint(body.endpoint)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const delivered = await sendClientPush(
    session.clientId,
    "sessions",
    { title: "Notifications are on ✦", body: "We'll let you know about your sessions, readings and friends.", url: "/client/dashboard", tag: "test" },
    body.endpoint
  );
  if (!delivered) return NextResponse.json({ error: "Couldn't deliver. Try turning notifications off and on again." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
