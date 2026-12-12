import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { revalidateTestimonialPages } from "@/lib/testimonials";
import { validateTestimonial as validate } from "@/lib/testimonial-validate";

const SELECT = "id, name, detail, quote, rating, status, featured, source, consent, created_at, approved_at, client:clients(id, name, email)";

/** Approve / hide / feature / edit. Body: any of { status, featured, name, detail, quote, rating }. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const v = validate(b, false);
  if ("error" in v) return NextResponse.json({ error: v.error }, { status: 400 });
  const update = v.fields;
  if (b.status !== undefined) {
    if (!["pending", "approved", "hidden"].includes(b.status as string)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    update.status = b.status;
    if (b.status === "approved") update.approved_at = new Date().toISOString();
  }
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  const { data, error } = await supabaseServer().from("testimonials").update(update).eq("id", id).select(SELECT).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  revalidateTestimonialPages();
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { error } = await supabaseServer().from("testimonials").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Could not delete" }, { status: 500 });
  revalidateTestimonialPages();
  return NextResponse.json({ ok: true });
}
