import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { revalidateTestimonialPages } from "@/lib/testimonials";
import { validateTestimonial as validate } from "@/lib/testimonial-validate";

const SELECT = "id, name, detail, quote, rating, status, featured, source, consent, created_at, approved_at, client:clients(id, name, email)";

export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  // Lightweight count for badges (dashboard, Clients tab).
  if (request.nextUrl.searchParams.get("count") === "pending") {
    const { count, error } = await supabaseServer().from("testimonials").select("id", { count: "exact", head: true }).eq("status", "pending");
    if (error) return NextResponse.json({ error: "Failed to count" }, { status: 500 });
    return NextResponse.json({ pending: count ?? 0 });
  }
  const { data, error } = await supabaseServer().from("testimonials").select(SELECT).order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "Failed to load testimonials" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Add one received elsewhere (a message, a review site). Body: { name, detail?, quote, rating?, status?, featured? } */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const v = validate(b, true);
  if ("error" in v) return NextResponse.json({ error: v.error }, { status: 400 });
  const status = b.status === "hidden" || b.status === "pending" ? b.status : "approved";
  const { data, error } = await supabaseServer().from("testimonials").insert({
    ...v.fields, status, source: "admin", consent: true, approved_at: status === "approved" ? new Date().toISOString() : null,
  }).select(SELECT).single();
  if (error || !data) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  revalidateTestimonialPages();
  return NextResponse.json(data, { status: 201 });
}
