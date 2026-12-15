import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { logError } from "@/lib/error-log";

/** The browser's error pages report here so a visitor's failure is not invisible. Open to anyone, so it is small and rate limited. */
export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "log-error", 10, 10 * 60_000);
  if (limited) return limited;
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { return NextResponse.json({ ok: true }); }
  await logError({ source: "browser", message: b.message, digest: b.digest, path: b.path });
  return NextResponse.json({ ok: true });
}
