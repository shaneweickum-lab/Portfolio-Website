import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { CODE_RE, normalizeCode } from "@/lib/promo";
import { UUID_RE } from "@/lib/validate";

const COLS = "id, code, description, kind, value, applies_to, service_id, course_id, max_uses, uses, expires_at, active, created_at, course:courses(title), service:services(name)";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseServer().from("promo_codes").select(COLS).order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "Failed to load codes" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }

  const code = normalizeCode(b.code);
  if (!CODE_RE.test(code)) return NextResponse.json({ error: "Codes are 3 to 32 letters, numbers, dashes or underscores" }, { status: 400 });
  const kind = b.kind;
  if (kind !== "free" && kind !== "percent" && kind !== "amount") return NextResponse.json({ error: "Choose free access, a percentage or a dollar amount" }, { status: 400 });
  let value = 0;
  if (b.applies_to === "access" && kind !== "free") return NextResponse.json({ error: "Friends access codes are free access" }, { status: 400 });
  if (kind !== "free") {
    value = Number(b.value);
    if (!Number.isFinite(value) || value <= 0) return NextResponse.json({ error: "Enter how much the code takes off" }, { status: 400 });
    if (kind === "percent" && value > 100) return NextResponse.json({ error: "A percentage can be at most 100" }, { status: 400 });
    if (kind === "amount" && value > 100000) return NextResponse.json({ error: "That amount is too large" }, { status: 400 });
  }
  const applies_to = b.applies_to === "appointment" || b.applies_to === "access" ? b.applies_to : "course";
  let max_uses: number | null = null;
  if (b.max_uses !== null && b.max_uses !== undefined && b.max_uses !== "") {
    max_uses = Number(b.max_uses);
    if (!Number.isInteger(max_uses) || max_uses < 1 || max_uses > 1_000_000) return NextResponse.json({ error: "Uses must be a whole number of 1 or more, or left empty for unlimited" }, { status: 400 });
  }
  let service_id: string | null = null;
  if (applies_to === "appointment" && b.service_id) {
    if (typeof b.service_id !== "string" || !UUID_RE.test(b.service_id)) return NextResponse.json({ error: "Invalid service" }, { status: 400 });
    service_id = b.service_id;
  }
  let course_id: string | null = null;
  if (applies_to === "course" && b.course_id) {
    if (typeof b.course_id !== "string" || !UUID_RE.test(b.course_id)) return NextResponse.json({ error: "Invalid course" }, { status: 400 });
    course_id = b.course_id;
  }
  let expires_at: string | null = null;
  if (b.expires_at) {
    const d = new Date(String(b.expires_at));
    if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 });
    expires_at = d.toISOString();
  }
  const description = typeof b.description === "string" && b.description.trim() ? b.description.trim().slice(0, 200) : null;

  const { data, error } = await supabaseServer().from("promo_codes")
    .insert({ code, description, kind, value, applies_to, service_id, course_id, max_uses, expires_at }).select(COLS).single();
  if (error?.code === "23505") return NextResponse.json({ error: "That code already exists" }, { status: 409 });
  if (error || !data) return NextResponse.json({ error: "Failed to create the code" }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
