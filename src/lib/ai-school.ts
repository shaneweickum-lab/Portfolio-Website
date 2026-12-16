import { NextResponse } from "next/server";
import { WORKSHOP_ENABLED } from "@/lib/features";

/** The AI school's Sanctuary tools do not exist while the Workshop flag is off. */
export const aiSchoolOff = () => (WORKSHOP_ENABLED ? null : NextResponse.json({ error: "Not found" }, { status: 404 }));

export const BUILD_STATUSES = ["exploring", "building", "shipped", "stuck", "learned"] as const;
export type BuildStatus = (typeof BUILD_STATUSES)[number];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const cleanTags = (v: unknown) =>
  Array.isArray(v) ? v.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 12) : [];

export function cleanPrompt(b: Record<string, unknown>) {
  const title = str(b.title, 255), task = str(b.task, 8000);
  if (!title || !task) return null;
  return {
    title, task,
    pattern: str(b.pattern, 60) || null,
    role: str(b.role, 2000) || null,
    context: str(b.context, 8000) || null,
    format: str(b.format, 2000) || null,
    constraints: str(b.constraints, 4000) || null,
    notes: str(b.notes, 8000) || null,
    tags: cleanTags(b.tags),
  };
}

export function cleanBuildEntry(b: Record<string, unknown>) {
  const content = str(b.content, 50000);
  if (!content) return null;
  const status = typeof b.status === "string" && (BUILD_STATUSES as readonly string[]).includes(b.status) ? b.status : null;
  return { title: str(b.title, 255) || null, content, status, tags: cleanTags(b.tags) };
}

export const MAX_PENDING_PROMPTS = 3;
export const MAX_REVIEW_NOTE = 500;
/** The part of a saved prompt that is shared when a student submits it. */
export const PROMPT_SHARE_COLS = "title, pattern, role, task, context, format, constraints";
