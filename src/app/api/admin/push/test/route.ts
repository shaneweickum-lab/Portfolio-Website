import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";
import { isAllowedPushEndpoint, pendingCount, sendAdminPush } from "@/lib/push";

/** Sends a test notification to the calling device only. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await rateLimit(request, "admin-push-test", 10, 10 * 60_000);
  if (limited) return limited;

  let body: { endpoint?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!isAllowedPushEndpoint(body.endpoint)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const delivered = await sendAdminPush(
    "bookings",
    {
      title: "Observatory notifications are on ✦",
      body: "You'll hear from us when a new booking request arrives.",
      url: "/admin/dashboard",
      tag: "test",
      badge: await pendingCount(),
    },
    body.endpoint
  );
  if (!delivered) return NextResponse.json({ error: "Couldn't deliver. Try turning notifications off and on again." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
