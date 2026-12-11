import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid active" }, { status: 400 });
    update.active = body.active;
  }
  if (body.coming_soon !== undefined) {
    if (typeof body.coming_soon !== "boolean") return NextResponse.json({ error: "Invalid coming_soon" }, { status: 400 });
    update.coming_soon = body.coming_soon;
  }
  if (body.price_usd !== undefined) {
    const p = Number(body.price_usd);
    if (!Number.isFinite(p) || p < 0 || p > 10000) return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    update.price_usd = Math.round(p * 100) / 100;
  }
  if (body.duration_minutes !== undefined) {
    const d = Number(body.duration_minutes);
    if (!Number.isInteger(d) || d < 15 || d > 480) return NextResponse.json({ error: "Invalid duration" }, { status: 400 });
    update.duration_minutes = d;
  }
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 255) return NextResponse.json({ error: "Invalid name" }, { status: 400 });
    update.name = body.name.trim();
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 2000) return NextResponse.json({ error: "Invalid description" }, { status: 400 });
    update.description = body.description;
  }
  if (body.category !== undefined) {
    if (body.category !== "spiritual" && body.category !== "tech") return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    update.category = body.category;
  }
  if (Object.keys(update).length === 1) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const { data, error } = await supabaseServer()
    .from("services").update(update).eq("id", id)
    .select("id, name, description, duration_minutes, price_usd, active, coming_soon, category").single();
  if (error || !data) return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  return NextResponse.json(data);
}
