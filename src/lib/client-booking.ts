import type { BookingRules } from "@/lib/slots";

export interface ChangeableAppointment {
  status: string;
  scheduled_at: string;
  reschedule_count: number;
}

/** Why a client may not cancel / reschedule this appointment themselves, or null when they may. */
export function clientChangeBlocked(a: ChangeableAppointment, rules: BookingRules, kind: "cancel" | "reschedule", now = Date.now()): string | null {
  if (a.status !== "pending_payment" && a.status !== "confirmed") return "This session can no longer be changed.";
  if (kind === "cancel" && !rules.allow_client_cancel) return "Please contact Shane to cancel this session.";
  if (kind === "reschedule" && !rules.allow_client_reschedule) return "Please contact Shane to reschedule this session.";
  const start = new Date(a.scheduled_at).getTime();
  if (start <= now) return "This session has already started.";
  if (start - now < rules.change_notice_hours * 3_600_000) {
    return `Changes need at least ${rules.change_notice_hours} hours' notice. Please contact Shane directly.`;
  }
  if (kind === "reschedule" && a.reschedule_count >= rules.max_reschedules) {
    return rules.max_reschedules === 0 ? "Sessions can't be rescheduled online. Please contact Shane." : "This session has been rescheduled as many times as allowed online. Please contact Shane.";
  }
  return null;
}
