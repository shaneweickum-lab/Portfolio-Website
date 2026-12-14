import * as webpush from "web-push";
import { supabaseServer } from "@/lib/supabase/server";

/** Notification kinds an admin device can opt in or out of. */
export type PushKind = "bookings" | "agenda" | "reports";
export interface PushPayload {
  title: string;
  body: string;
  /** In-app path opened on tap. Must start with /admin. */
  url: string;
  tag?: string;
  /** App-icon badge: number awaiting payment. */
  badge?: number;
}

// Push services we accept subscription endpoints from. Subscriptions are only created by the signed-in
// admin, but the server makes the outbound request, so keep it to the real browser push services.
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
export function isAllowedPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export const pushConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

let ready = false;
function configure(): boolean {
  if (!pushConfigured()) return false;
  if (!ready) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:admin@example.com",
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    );
    ready = true;
  }
  return true;
}

/** How many booking requests and course purchases are waiting on payment (the app-icon badge). */
export async function pendingCount(): Promise<number> {
  const db = supabaseServer();
  const [a, e] = await Promise.all([
    db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "pending_payment"),
    db.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "pending_payment"),
  ]);
  return (a.count ?? 0) + (e.count ?? 0);
}

/**
 * Sends to every admin device that opted into `kind`. Never throws: a notification problem must not break a
 * booking. Dead subscriptions (404/410) are removed. Returns how many were delivered.
 */
export async function sendAdminPush(kind: PushKind, payload: PushPayload, onlyEndpoint?: string): Promise<number> {
  try {
    if (!configure()) return 0;
    const supabase = supabaseServer();
    let query = supabase.from("admin_push_subscriptions").select("id, endpoint, p256dh, auth, prefs");
    if (onlyEndpoint) query = query.eq("endpoint", onlyEndpoint);
    const { data: subs } = await query;
    const wanted = (subs ?? []).filter((s) => onlyEndpoint || (s.prefs as Record<string, boolean> | null)?.[kind] !== false);
    if (!wanted.length) return 0;

    const body = JSON.stringify(payload);
    let delivered = 0;
    const dead: string[] = [];
    await Promise.all(
      wanted.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
            TTL: 60 * 60 * 12,
            urgency: "normal",
          });
          delivered++;
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) dead.push(s.id);
          else console.error("Push send failed:", code ?? err);
        }
      })
    );
    if (dead.length) await supabase.from("admin_push_subscriptions").delete().in("id", dead);
    if (delivered) {
      await supabase.from("admin_push_subscriptions").update({ last_sent_at: new Date().toISOString() })
        .in("id", wanted.map((s) => s.id));
    }
    return delivered;
  } catch (err) {
    console.error("Push error:", err);
    return 0;
  }
}
