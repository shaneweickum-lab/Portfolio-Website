import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

/** Pause or restore a member's community access. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { suspended?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body.suspended !== "boolean") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { data, error } = await supabaseServer().from("member_profiles").update({ suspended: body.suspended }).eq("client_id", id).select("client_id, suspended").maybeSingle();
  if (error) return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
