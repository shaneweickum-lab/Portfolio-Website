import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

const COLS = "id, client_id, title, pattern, role, task, context, format, constraints, note, status, review_note, created_at, reviewed_at";

/** ?count=pending returns just the number waiting. Otherwise ?status=pending|published|rejected (default pending). */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = supabaseServer();
  const q = request.nextUrl.searchParams;
  if (q.get("count") === "pending") {
    const { count } = await db.from("prompt_submissions").select("id", { count: "exact", head: true }).eq("status", "pending");
    return NextResponse.json({ pending: count ?? 0 });
  }
  const status = q.get("status") ?? "pending";
  if (!["pending", "published", "rejected"].includes(status)) return NextResponse.json({ error: "Unknown status" }, { status: 400 });
  const { data, error } = await db.from("prompt_submissions").select(COLS).eq("status", status).order("created_at", { ascending: status === "pending" }).limit(200);
  if (error) return NextResponse.json({ error: "Failed to load prompts" }, { status: 500 });
  const rows = data ?? [];
  const { data: profiles } = rows.length ? await db.from("member_profiles").select("client_id, handle, display_name").in("client_id", [...new Set(rows.map((r) => r.client_id))]) : { data: [] };
  const by = new Map((profiles ?? []).map((p) => [p.client_id, p]));
  return NextResponse.json(rows.map(({ client_id, ...r }) => ({ ...r, author: by.get(client_id) ?? null })));
}
