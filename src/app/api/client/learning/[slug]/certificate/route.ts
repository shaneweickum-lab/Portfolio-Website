import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { requireEnrollment } from "@/lib/learning";

// Enrolled + finished only: the data for the printable certificate.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { slug } = await ctx.params;
  const check = await requireEnrollment(session.clientId, slug);
  if (!check.ok) return check.response;

  const supabase = supabaseServer();
  const [{ data: cert }, { data: client }] = await Promise.all([
    supabase.from("certificates").select("id, issued_at").eq("enrollment_id", check.enrollmentId).maybeSingle(),
    supabase.from("clients").select("name").eq("id", session.clientId).single(),
  ]);
  if (!cert) return NextResponse.json({ error: "Finish every lesson to earn your certificate" }, { status: 404 });
  return NextResponse.json({
    certificate: { id: cert.id, issued_at: cert.issued_at },
    course: { title: check.course.title, slug: check.course.slug, wing: check.course.wing },
    name: client?.name ?? "Student",
  });
}
