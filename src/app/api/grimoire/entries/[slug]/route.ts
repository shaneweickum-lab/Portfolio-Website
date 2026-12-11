import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const { data, error } = await supabaseServer()
      .from("grimoire_entries")
      .select("id, title, slug, content, excerpt, category, tags, featured, published_at")
      .eq("slug", slug)
      .not("published_at", "is", null)
      .lte("published_at", new Date().toISOString())
      .maybeSingle();

    if (error) {
      console.error("Grimoire entry fetch error:", error);
      return NextResponse.json({ error: "Failed to load entry" }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Grimoire entry fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
