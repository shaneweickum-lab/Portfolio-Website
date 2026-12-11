import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { WORKSHOP_ENABLED } from "@/lib/features";

const CATEGORIES = WORKSHOP_ENABLED ? (["spiritual", "tech"] as const) : (["spiritual"] as const);

export async function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get("category");
    if (category !== null && !(CATEGORIES as readonly string[]).includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    const supabase = supabaseServer();

    let query = supabase.from("services").select("*").or("active.eq.true,coming_soon.eq.true");
    if (category) query = query.eq("category", category);
    const { data: services, error } = await query.order("created_at", { ascending: true });

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to fetch services" },
        { status: 500 }
      );
    }

    return NextResponse.json({ services }, { status: 200 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
