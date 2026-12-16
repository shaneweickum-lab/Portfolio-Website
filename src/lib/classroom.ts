import { NextResponse } from "next/server";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const SCHOOL_KEYS = ["magick", "technology"] as const;
export type SchoolKey = (typeof SCHOOL_KEYS)[number];
export const isSchool = (v: unknown): v is SchoolKey => typeof v === "string" && (SCHOOL_KEYS as readonly string[]).includes(v);
export const POST_KINDS = ["announcement", "resource", "note"] as const;
export type PostKind = (typeof POST_KINDS)[number];

/** Classrooms (and the teacher's board) exist only while more than one school is open. */
export const classroomsOff = () => (WORKSHOP_ENABLED ? null : NextResponse.json({ error: "Not found" }, { status: 404 }));

/** Checks a post's fields. Links must be http(s). */
export function cleanPost(b: Record<string, unknown>) {
  const title = typeof b.title === "string" ? b.title.trim().slice(0, 120) : "";
  const body = typeof b.body === "string" ? b.body.trim().slice(0, 4000) : "";
  const urlRaw = typeof b.url === "string" ? b.url.trim() : "";
  if (!title) return { ok: false as const, error: "A title is needed" };
  if (!isSchool(b.school)) return { ok: false as const, error: "Choose a school" };
  if (!(POST_KINDS as readonly string[]).includes(b.kind as string)) return { ok: false as const, error: "Choose a kind of post" };
  if (urlRaw && !/^https?:\/\/\S+$/i.test(urlRaw)) return { ok: false as const, error: "The link must start with http:// or https://" };
  if (b.kind === "resource" && !urlRaw && !body) return { ok: false as const, error: "A resource needs a link or a few words" };
  if (b.kind !== "resource" && !body) return { ok: false as const, error: "Write something in the post" };
  return { ok: true as const, value: { school: b.school, kind: b.kind as PostKind, title, body, url: urlRaw || null, pinned: b.pinned === true, published: b.published !== false } };
}
