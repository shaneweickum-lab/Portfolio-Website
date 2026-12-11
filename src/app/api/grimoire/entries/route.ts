import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Public list of published entries. The (large) article body is omitted;
// fetch it with GET /api/grimoire/entries/[slug].
export async function GET() {
  try {
    const { data, error } = await supabaseServer()
      .from("grimoire_entries")
      .select("id, title, slug, excerpt, category, tags, featured, published_at")
      .not("published_at", "is", null)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Grimoire entries fetch error:", error);
      return NextResponse.json({ error: "Failed to load entries" }, { status: 500 });
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("Grimoire entries fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
