import { supabaseServer } from "@/lib/supabase/server";

const cut = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);
/** Path only: never a query string (it can hold tokens) and never a long dynamic id. */
export const cleanPath = (v: unknown) => cut(typeof v === "string" ? v.split(/[?#]/)[0].replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id") : null, 200);

/** Records an error. Never throws: logging must not turn one failure into two. Keeps no cookies, headers or user ids. */
export async function logError(e: { source: "server" | "browser"; message: unknown; digest?: unknown; path?: unknown; detail?: unknown }) {
  try {
    const db = supabaseServer();
    await db.from("error_log").insert({ source: e.source, message: cut(e.message, 500) ?? "Unknown error", digest: cut(e.digest, 80), path: cleanPath(e.path), detail: cut(e.detail, 300) });
    // Housekeeping: now and then, drop anything older than 30 days.
    if (Math.random() < 0.02) await db.from("error_log").delete().lt("created_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
  } catch (err) {
    console.error("Could not write to the error log:", err);
  }
}
