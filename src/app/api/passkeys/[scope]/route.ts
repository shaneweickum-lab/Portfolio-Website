import { NextRequest, NextResponse } from "next/server";
import { currentOwner, isScope, PUBLIC_FIELDS } from "@/lib/passkeys";
import { supabaseServer } from "@/lib/supabase/server";

/** The signed-in owner's passkeys. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!isScope(scope)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const who = await currentOwner(scope);
  if (who.error) return who.error;
  const { data } = await supabaseServer().from("passkeys").select(PUBLIC_FIELDS)
    .eq("owner_kind", scope).eq("owner_id", who.owner.id).order("created_at");
  return NextResponse.json({ passkeys: data ?? [] });
}
