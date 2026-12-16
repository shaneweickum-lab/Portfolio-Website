import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { aiSchoolOff } from "@/lib/ai-school";
import { supabaseServer } from "@/lib/supabase/server";

/** Prompts the owner has approved for everyone, with the author's display name. */
export async function GET() {
  const off = aiSchoolOff(); if (off) return off;
  const { error } = await requireClient();
  if (error) return error;
  const db = supabaseServer();
  const { data, error: e } = await db.from("prompt_submissions").select("id, client_id, title, pattern, role, task, context, format, constraints, reviewed_at").eq("status", "published").order("reviewed_at", { ascending: false }).limit(200);
  if (e) return NextResponse.json({ error: "Could not load community prompts" }, { status: 500 });
  const rows = data ?? [];
  const { data: profiles } = rows.length ? await db.from("member_profiles").select("client_id, display_name").in("client_id", [...new Set(rows.map((r) => r.client_id))]) : { data: [] };
  const by = new Map((profiles ?? []).map((p) => [p.client_id, p.display_name as string]));
  return NextResponse.json(rows.map(({ client_id, ...r }) => ({ ...r, author: by.get(client_id) ?? "A DreamWell student" })));
}
