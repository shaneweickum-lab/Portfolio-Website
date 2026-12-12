"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, useReducedMotion } from "framer-motion";

export type Status = "pending_payment" | "confirmed" | "completed" | "cancelled" | "no_show";

export interface AppointmentRow {
  id: string;
  status: Status;
  scheduled_at: string;
  duration_minutes: number;
  timezone: string;
  amount_usd: number | string;
  payment_received_at: string | null;
  created_at: string;
  client: { id: string; name: string; email: string } | { id: string; name: string; email: string }[] | null;
  service: { id: string; name: string } | { id: string; name: string }[] | null;
}

export function one<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

export const STATUS_LABEL: Record<Status, string> = {
  pending_payment: "Pending payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

const STATUS_CLASS: Record<Status, string> = {
  pending_payment: "badge-pending",
  confirmed: "badge-confirmed",
  completed: "badge-completed",
  cancelled: "badge-cancelled",
  no_show: "badge-noshow",
};

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge ${STATUS_CLASS[status] ?? "badge-pending"}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function money(v: number | string): string {
  const n = Number(v);
  return Number.isFinite(n)
    ? n.toLocaleString("en-US", { style: "currency", currency: "USD" })
    : "$0.00";
}

export function formatWhen(iso: string, timeZone?: string, opts?: { long?: boolean }) {
  const d = new Date(iso);
  const base: Intl.DateTimeFormatOptions = opts?.long
    ? { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }
    : { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
  try {
    return new Intl.DateTimeFormat("en-US", { ...base, timeZone }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-US", base).format(d);
  }
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 text-4xl font-semibold text-foreground sm:text-5xl">{title}</h1>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-3">{children}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Consulting the stars…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-muted" role="status">
      <svg viewBox="-20 -20 40 40" className="h-12 w-12 text-signal" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
        <g style={{ animation: "spin-slow 6s linear infinite", transformOrigin: "center" }}>
          <circle r="16" strokeDasharray="2 4" />
          <polygon points="0,-12 10.4,6 -10.4,6" />
        </g>
        <circle r="2" fill="currentColor" className="glow-orb" />
      </svg>
      <p className="text-sm tracking-wide">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="arcane-card static mx-auto max-w-md p-6 text-center" role="alert">
      <p className="text-danger">{message}</p>
      {onRetry ? (
        <button type="button" className="btn-ghost btn-sm mt-4" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="arcane-card static p-10 text-center">
      <p className="text-xl font-display text-foreground">{title}</p>
      {hint ? <p className="mt-2 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function AnimatedNumber({
  value,
  currency = false,
}: {
  value: number;
  currency?: boolean;
}) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const controls = animate(current.current, value, {
      duration: reduce ? 0 : 0.9,
      ease: "easeOut",
      onUpdate: (v) => {
        current.current = v;
        setN(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return <>{currency ? money(n) : Math.round(n).toLocaleString("en-US")}</>;
}
