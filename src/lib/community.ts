import { hasCommunityAccess } from "@/lib/promo";
import { NextResponse } from "next/server";
import { requireClient, type ClientSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

export interface MemberProfile { client_id: string; handle: string; display_name: string; bio: string; suspended: boolean }

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
export const MAX_MESSAGE = 1000;
export const GUIDELINES = [
  "Be kind. Treat every member the way you would want to be treated in a reading.",
  "No harassment, hate, threats or sexual content. Nothing aimed at a person's body, faith, race, gender or health.",
  "Readings are for reflection and learning, not medical, legal, financial or crisis advice. If someone is in danger, point them to emergency services.",
  "Keep what a friend shares in a reading private. Do not post or forward their questions without asking.",
  "Use first names or nicknames for seekers. No full names, addresses or other private details.",
  "You must be 18 or older. Report anything that breaks these rules, and block anyone you do not want to hear from.",
];

export const normalizeHandle = (raw: unknown) => (typeof raw === "string" ? raw.trim().replace(/^@/, "").toLowerCase() : "");

export async function getProfile(clientId: string): Promise<MemberProfile | null> {
  const { data } = await supabaseServer().from("member_profiles").select("client_id, handle, display_name, bio, suspended").eq("client_id", clientId).maybeSingle();
  return (data as MemberProfile | null) ?? null;
}

/** A signed-in client who has made a member profile and has not been suspended. */
export async function requireMember(): Promise<{ session: ClientSession; profile: MemberProfile; error: null } | { session: null; profile: null; error: NextResponse }> {
  const { session, error } = await requireClient();
  if (error) return { session: null, profile: null, error };
  if (!(await hasCommunityAccess(session.clientId))) return { session: null, profile: null, error: NextResponse.json({ error: "Friends is unlocked with a paid course, a booked session, or an invitation code.", code: "locked" }, { status: 403 }) };
  const profile = await getProfile(session.clientId);
  if (!profile) return { session: null, profile: null, error: NextResponse.json({ error: "Create your friends profile first", code: "no_profile" }, { status: 403 }) };
  if (profile.suspended) return { session: null, profile: null, error: NextResponse.json({ error: "Your community access is paused. Please contact Shane." , code: "suspended" }, { status: 403 }) };
  return { session, profile, error: null };
}

export function cleanProfile(b: unknown): { ok: true; value: { handle: string; display_name: string; bio: string } } | { ok: false; error: string } {
  if (typeof b !== "object" || b === null) return { ok: false, error: "Invalid request" };
  const o = b as Record<string, unknown>;
  const handle = normalizeHandle(o.handle);
  if (!HANDLE_RE.test(handle)) return { ok: false, error: "A handle is 3 to 20 letters, numbers or underscores" };
  const display_name = typeof o.display_name === "string" ? o.display_name.trim() : "";
  if (!display_name || display_name.length > 40) return { ok: false, error: "Add a display name of up to 40 characters" };
  const bio = typeof o.bio === "string" ? o.bio.trim() : "";
  if (bio.length > 300) return { ok: false, error: "Your bio can be up to 300 characters" };
  return { ok: true, value: { handle, display_name, bio } };
}

export function cleanMessage(raw: unknown): { ok: true; body: string } | { ok: false; error: string } {
  const body = typeof raw === "string" ? raw.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "";
  if (!body) return { ok: false, error: "Write a message first" };
  if (body.length > MAX_MESSAGE) return { ok: false, error: `Messages can be up to ${MAX_MESSAGE} characters` };
  return { ok: true, body };
}

export async function isBlockedEitherWay(a: string, b: string): Promise<boolean> {
  const { data } = await supabaseServer().from("member_blocks").select("blocker_id")
    .or(`and(blocker_id.eq.${a},blocked_id.eq.${b}),and(blocker_id.eq.${b},blocked_id.eq.${a})`).limit(1);
  return (data?.length ?? 0) > 0;
}

export async function friendshipBetween(a: string, b: string) {
  const { data } = await supabaseServer().from("friendships").select("id, requester_id, addressee_id, status")
    .or(`and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`).maybeSingle();
  return data as { id: string; requester_id: string; addressee_id: string; status: "pending" | "accepted" } | null;
}

export type ThreadKind = "f" | "p";
/** Who may read and write a chat thread: the two friends, or the two people in a shared reading. */
export async function threadAccess(clientId: string, kind: string, id: string): Promise<{ ok: true; otherId: string; thread: string; column: "friendship_id" | "pair_id" } | { ok: false }> {
  if ((kind !== "f" && kind !== "p") || !UUID_RE.test(id)) return { ok: false };
  const db = supabaseServer();
  if (kind === "f") {
    const { data } = await db.from("friendships").select("requester_id, addressee_id, status").eq("id", id).maybeSingle();
    if (!data || data.status !== "accepted" || (data.requester_id !== clientId && data.addressee_id !== clientId)) return { ok: false };
    const otherId = data.requester_id === clientId ? data.addressee_id : data.requester_id;
    return { ok: true, otherId, thread: `f:${id}`, column: "friendship_id" };
  }
  const { data } = await db.from("studio_pairs").select("owner_id, partner_id, status").eq("id", id).maybeSingle();
  if (!data || data.status === "declined" || (data.owner_id !== clientId && data.partner_id !== clientId)) return { ok: false };
  return { ok: true, otherId: data.owner_id === clientId ? data.partner_id : data.owner_id, thread: `p:${id}`, column: "pair_id" };
}
