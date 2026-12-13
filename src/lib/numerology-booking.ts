/**
 * Numbers a client chooses to bring to a session. Shared by the booking form (live preview), the booking API
 * (which recomputes everything itself and never trusts numbers sent by the browser) and the views that show them.
 */
import {
  fullChart, parseDate, personalDay, personalMonth, personalYear, type YMD,
} from "@/lib/numerology";

export interface NumerologyInput { birth_name: string; birth_date: string; current_name?: string | null }

export interface NumerologySnapshot {
  birth_name: string;
  birth_date: string;
  current_name: string | null;
  numbers: {
    life_path: number; expression: number; soul_urge: number | null; personality: number | null;
    birthday: number; maturity: number; current_name: number | null;
  };
  /** The client's cycles on the day of the session. */
  session_day: { date: string; personal_year: number; personal_month: number; personal_day: number } | null;
  karmic_debts: number[];
  karmic_lessons: number[];
  shared_at: string;
}

const MAX = 120;

/** Check what the client typed. Returns a friendly message, or null when it's usable. */
export function numerologyProblem(input: NumerologyInput, today: YMD): string | null {
  const name = input.birth_name?.trim() ?? "";
  if (!name || name.length > MAX) return "Please enter your full name at birth for your numbers.";
  if (!/[a-z]/i.test(name.normalize("NFD"))) return "Please write your birth name using the letters A to Z (accents are fine).";
  if ((input.current_name ?? "").length > MAX) return "The name you use now is too long.";
  const b = parseDate(input.birth_date ?? "");
  if (!b || b.y < 1000) return "Please enter a valid date of birth for your numbers.";
  if (b.y * 10000 + b.m * 100 + b.d > today.y * 10000 + today.m * 100 + today.d) return "Your date of birth can't be in the future.";
  return null;
}

/** The calendar date of an instant in a time zone. */
export function ymdIn(iso: string, timeZone: string): YMD | null {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return { y: get("year"), m: get("month"), d: get("day") };
  } catch {
    return null;
  }
}

export function buildSnapshot(input: NumerologyInput, session?: { at: string; timezone: string }): NumerologySnapshot | null {
  const b = parseDate(input.birth_date);
  if (!b) return null;
  const current = input.current_name?.trim() || null;
  const chart = fullChart(input.birth_name.trim(), b, { currentName: current ?? undefined });
  if (!chart) return null;
  const on = session ? ymdIn(session.at, session.timezone) : null;
  let session_day: NumerologySnapshot["session_day"] = null;
  if (on) {
    const py = personalYear(b, on.y).value;
    const pm = personalMonth(py, on.m);
    session_day = {
      date: `${on.y}-${String(on.m).padStart(2, "0")}-${String(on.d).padStart(2, "0")}`,
      personal_year: py, personal_month: pm, personal_day: personalDay(pm, on.d),
    };
  }
  return {
    birth_name: input.birth_name.trim().slice(0, MAX),
    birth_date: input.birth_date,
    current_name: current ? current.slice(0, MAX) : null,
    numbers: {
      life_path: chart.lifePath.value,
      expression: chart.expression.value,
      soul_urge: chart.soulUrge?.value ?? null,
      personality: chart.personality?.value ?? null,
      birthday: chart.birthday.value,
      maturity: chart.maturity.value,
      current_name: chart.current?.value ?? null,
    },
    session_day,
    karmic_debts: [...new Set(chart.karmicDebts.map((d) => d.number))],
    karmic_lessons: chart.karmicLessons,
    shared_at: new Date().toISOString(),
  };
}

/** Link that opens the full chart in the calculator. The details ride in the #fragment, which browsers never send to a server. */
export function chartLink(s: { birth_name: string; birth_date: string; current_name?: string | null }): string {
  const json = JSON.stringify({ n: s.birth_name, d: s.birth_date, c: s.current_name || undefined });
  const b64 = typeof btoa === "function"
    ? btoa(unescape(encodeURIComponent(json)))
    : Buffer.from(json, "utf8").toString("base64");
  return `/grimoire/numerology/calculator#chart=${b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

export function readChartLink(hash: string): NumerologyInput | null {
  const m = /chart=([A-Za-z0-9_-]+)/.exec(hash);
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))));
    const v = JSON.parse(json);
    if (typeof v?.n !== "string" || typeof v?.d !== "string") return null;
    return { birth_name: v.n.slice(0, MAX), birth_date: v.d.slice(0, 10), current_name: typeof v.c === "string" ? v.c.slice(0, MAX) : null };
  } catch {
    return null;
  }
}

/** The calculator hands its last chart to the booking form through this per-tab key (never sent anywhere). */
export const BRING_KEY = "sw-numerology-bring";

/** Services that are all about numerology open the section automatically. */
export const isNumerologyService = (name?: string | null) => /numerolog/i.test(name ?? "");
