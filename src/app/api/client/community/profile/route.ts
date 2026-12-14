import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { hasCommunityAccess } from "@/lib/promo";
import { cleanProfile, getProfile, GUIDELINES } from "@/lib/community";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const profile = await getProfile(session.clientId);
  return NextResponse.json({ profile, guidelines: GUIDELINES, access: await hasCommunityAccess(session.clientId) });
}

/** Creates or updates the member profile. Making one is the opt-in: it needs the guidelines to be accepted. */
export async function PUT(request: NextRequest) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "community-profile", 20, 10 * 60_000);
  if (limited) return limited;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanProfile(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });

  if (!(await hasCommunityAccess(session.clientId))) return NextResponse.json({ error: "Friends is unlocked with a paid course, a booked session, or an invitation code.", code: "locked" }, { status: 403 });
  const existing = await getProfile(session.clientId);
  if (existing?.suspended) return NextResponse.json({ error: "Your community access is paused" }, { status: 403 });
  if (!existing && body.agree !== true) return NextResponse.json({ error: "Please agree to the community guidelines, and confirm you are 18 or older" }, { status: 400 });

  const db = supabaseServer();
  const q = existing
    ? db.from("member_profiles").update(c.value).eq("client_id", session.clientId)
    : db.from("member_profiles").insert({ client_id: session.clientId, ...c.value });
  const { data, error: e } = await q.select("client_id, handle, display_name, bio, suspended").single();
  if (e?.code === "23505") return NextResponse.json({ error: "That handle is taken. Try another." }, { status: 409 });
  if (e || !data) return NextResponse.json({ error: "Could not save your profile" }, { status: 500 });
  return NextResponse.json(data, { status: existing ? 200 : 201 });
}
