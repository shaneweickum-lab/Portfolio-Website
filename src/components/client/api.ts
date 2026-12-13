import type { NumerologySnapshot } from "@/lib/numerology-booking";
export interface ClientInfo {
  id: string;
  name: string;
  email: string;
  timezone: string | null;
}

export interface ClientAppointment {
  id: string;
  status: "pending_payment" | "confirmed" | "completed" | "cancelled" | "no_show";
  scheduled_at: string;
  duration_minutes: number;
  timezone: string;
  amount_usd: number;
  reading_summary: string | null;
  numerology?: NumerologySnapshot | null;
  service: { id?: string; name: string } | { id?: string; name: string }[] | null;
  reschedule_count?: number;
  cancelled_by?: "client" | "admin" | "system" | null;
  cancel_reason?: string | null;
  payment_received_at?: string | null;
  can_cancel?: boolean;
  can_reschedule?: boolean;
}

export interface JournalEntry {
  id: string;
  title: string | null;
  content: string;
  mood: string | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string | null;
}

export const MOODS: { value: string; label: string; emoji: string }[] = [
  { value: "grateful", label: "Grateful", emoji: "🙏" },
  { value: "peaceful", label: "Peaceful", emoji: "🧘" },
  { value: "energized", label: "Energized", emoji: "⚡" },
  { value: "reflective", label: "Reflective", emoji: "🌙" },
  { value: "anxious", label: "Anxious", emoji: "😟" },
  { value: "joyful", label: "Joyful", emoji: "✨" },
];

export function moodEmoji(mood: string | null): string | null {
  return MOODS.find((m) => m.value === mood)?.emoji ?? null;
}

export function serviceName(a: Pick<ClientAppointment, "service">): string {
  const s = Array.isArray(a.service) ? a.service[0] : a.service;
  return s?.name ?? "Session";
}

export const STATUS_LABEL: Record<ClientAppointment["status"], string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "Missed",
};

export const STATUS_BADGE: Record<ClientAppointment["status"], string> = {
  pending_payment: "badge-pending",
  confirmed: "badge-confirmed",
  completed: "badge-completed",
  cancelled: "badge-cancelled",
  no_show: "badge-noshow",
};

export function formatWhen(iso: string, timeZone?: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  try {
    return new Date(iso).toLocaleString("en-US", { ...opts, timeZone });
  } catch {
    return new Date(iso).toLocaleString("en-US", opts);
  }
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/** fetch + JSON with friendly errors. Redirects to login on 401. */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth/")) {
    // Hard navigation on purpose: drops any stale client state after the session expires.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/client/login";
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const msg =
      res.status === 429
        ? "Too many attempts. Please take a breath and try again in a few minutes."
        : (data as { error?: string } | null)?.error || "Something went wrong. Please try again.";
    throw new Error(msg);
  }
  return data as T;
}
