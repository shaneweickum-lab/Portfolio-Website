import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { requireSecret } from "@/lib/secrets";

/**
 * Rate limiting shared across every server instance (counters live in the `rate_limits` table, updated by one
 * atomic SQL function). Callers are identified by a keyed hash of their address, so raw IPs are never stored.
 *
 * If the database cannot be reached it falls back to a per-instance in-memory counter instead of failing
 * open completely or locking everyone out; the failure is logged. Returns a 429 response when over the limit,
 * otherwise null. Always `await` it.
 */

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

function clientIp(request: NextRequest): string {
  // On Vercel the platform sets these itself, so a caller cannot choose their own.
  const fwd = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for");
  return fwd?.split(",")[0].trim() || "unknown";
}

const callerKey = (name: string, ip: string) =>
  `${name}:${crypto.createHmac("sha256", requireSecret("JWT_SECRET")).update(ip).digest("hex").slice(0, 32)}`;

function tooMany(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Too many attempts. Please wait a moment and try again." },
    { status: 429, headers: { "Retry-After": String(Math.max(1, retryAfterSeconds)) } }
  );
}

function memoryLimit(key: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return null;
  }
  bucket.count += 1;
  return bucket.count > limit ? tooMany(Math.ceil((bucket.reset - now) / 1000)) : null;
}

export async function rateLimit(request: NextRequest, name: string, limit: number, windowMs: number): Promise<NextResponse | null> {
  const key = callerKey(name, clientIp(request));
  try {
    const { data, error } = await supabaseServer().rpc("rate_limit_hit", { p_key: key, p_limit: limit, p_window_ms: windowMs });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== "boolean") throw new Error("Unexpected rate limit response");
    return row.allowed ? null : tooMany(Number(row.retry_after_s) || Math.ceil(windowMs / 1000));
  } catch (err) {
    console.error("Shared rate limit unavailable, using the in-memory fallback:", err);
    return memoryLimit(key, limit, windowMs);
  }
}
