import { NextRequest, NextResponse } from "next/server";
import { currentOwner, isScope } from "@/lib/passkeys";
import { supabaseServer } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ scope: string; id: string }> }) {
  const { scope, id } = await params;
  if (!isScope(scope) || !UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const who = await currentOwner(scope);
  if (who.error) return who.error;
  const { data } = await supabaseServer().from("passkeys").delete()
    .eq("id", id).eq("owner_kind", scope).eq("owner_id", who.owner.id).select("id");
  if (!data?.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ scope: string; id: string }> }) {
  const { scope, id } = await params;
  if (!isScope(scope) || !UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const who = await currentOwner(scope);
  if (who.error) return who.error;
  const body = (await request.json().catch(() => ({}))) as { name?: unknown };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 60) return NextResponse.json({ error: "Give the passkey a name of up to 60 characters." }, { status: 400 });
  const { data } = await supabaseServer().from("passkeys").update({ name })
    .eq("id", id).eq("owner_kind", scope).eq("owner_id", who.owner.id).select("id");
  if (!data?.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
