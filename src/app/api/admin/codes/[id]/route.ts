import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

/** Who has used this code. */
export async function GET(_r: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { data, error } = await supabaseServer().from("promo_redemptions")
    .select("id, created_at, amount_before, amount_after, client:clients(name, email)").eq("code_id", id).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Turn a code on or off, change how many times it can be used, its expiry or its note. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const patch: Record<string, unknown> = {};
  if (typeof b.active === "boolean") patch.active = b.active;
  if ("max_uses" in b) {
    if (b.max_uses === null || b.max_uses === "") patch.max_uses = null;
    else {
      const n = Number(b.max_uses);
      if (!Number.isInteger(n) || n < 1 || n > 1_000_000) return NextResponse.json({ error: "Uses must be a whole number of 1 or more" }, { status: 400 });
      patch.max_uses = n;
    }
  }
  if ("expires_at" in b) {
    if (!b.expires_at) patch.expires_at = null;
    else { const d = new Date(String(b.expires_at)); if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 }); patch.expires_at = d.toISOString(); }
  }
  if (typeof b.description === "string") patch.description = b.description.trim().slice(0, 200) || null;
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  const { data, error } = await supabaseServer().from("promo_codes").update(patch).eq("id", id).select("id, uses, max_uses, active, expires_at, description").maybeSingle();
  if (error) return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  return data ? NextResponse.json(data) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** Only a code nobody has used can be removed; otherwise switch it off, so the history stays. */
export async function DELETE(_r: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const db = supabaseServer();
  const { data: row } = await db.from("promo_codes").select("uses").eq("id", id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.uses > 0) return NextResponse.json({ error: "This code has been used. Switch it off instead." }, { status: 409 });
  const { error } = await db.from("promo_codes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Failed to remove" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
