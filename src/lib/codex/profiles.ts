import { parseDate } from "../numerology";

export const MAX_PROFILES = 6;

export interface ProfileInput { label: string; birth_name: string; birth_date: string; hebrew_name: string | null; is_self: boolean; shared_at: string | null }

/** Validates a saved-profile body. The birth date must be real and not in the future (a day of slack for time zones). */
export function cleanProfile(b: Record<string, unknown>, partial = false): { ok: true; value: Partial<ProfileInput> } | { ok: false; error: string } {
  const v: Partial<ProfileInput> = {};
  const str = (k: string, max: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : undefined);
  if (!partial || b.label !== undefined) { const s = str("label", 60); if (!s) return { ok: false, error: "Give this profile a label" }; v.label = s; }
  if (!partial || b.birth_name !== undefined) { const s = str("birth_name", 120); if (!s) return { ok: false, error: "Enter the full birth name" }; v.birth_name = s; }
  if (!partial || b.birth_date !== undefined) {
    const d = typeof b.birth_date === "string" ? parseDate(b.birth_date) : null;
    if (!d || d.y < 1000) return { ok: false, error: "Enter a valid date of birth" };
    const now = new Date();
    if (Date.UTC(d.y, d.m - 1, d.d) > Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)) return { ok: false, error: "The date of birth cannot be in the future" };
    v.birth_date = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  if (b.hebrew_name !== undefined) {
    const s = typeof b.hebrew_name === "string" ? b.hebrew_name.trim().slice(0, 60) : "";
    if (s && !/^[֐-׿\s־'"]+$/.test(s)) return { ok: false, error: "The Hebrew spelling may contain only Hebrew letters" };
    v.hebrew_name = s || null;
  }
  if (b.is_self !== undefined) v.is_self = b.is_self === true;
  // Sharing is an explicit, revocable choice: true stamps the time, false clears it.
  if (b.shared !== undefined) v.shared_at = b.shared === true ? new Date().toISOString() : null;
  return { ok: true, value: v };
}
