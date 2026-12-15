"use client";

import { useState } from "react";
import { Bell, BellOff, BellRing, Send, X } from "lucide-react";
import { useClientPush, type PushPrefs } from "@/components/pwa/client-push";
import { ErrorNote } from "./page-header";

const TOGGLES: { key: keyof PushPrefs; label: string; hint: string }[] = [
  { key: "sessions", label: "Sessions and readings", hint: "Confirmations, changes, a reminder before each session, and when your reading or a course is ready." },
  { key: "friends", label: "Friends", hint: "Friend requests, invitations to read together, and new messages (the message itself stays off your lock screen)." },
];

/** Settings: turn this device's notifications on or off, and choose which ones. */
export function NotificationsCard() {
  const push = useClientPush();
  const { state } = push;

  return (
    <section className="arcane-card static p-6 sm:p-8" aria-labelledby="notif-h">
      <h2 id="notif-h" className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <Bell size={20} className="text-signal" aria-hidden /> Notifications
      </h2>

      {state.kind === "loading" && <p className="mt-2 text-sm text-muted">Checking this device…</p>}
      {state.kind === "unsupported" && (
        <p className="mt-2 text-sm text-muted">This browser can&apos;t receive notifications. Try Chrome on Android, or the Sanctuary app on iPhone.</p>
      )}
      {state.kind === "needs-install" && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          On iPhone, notifications work once the Sanctuary is on your home screen: in Safari tap <strong className="text-foreground">Share</strong>, then{" "}
          <strong className="text-foreground">Add to Home Screen</strong>. Open it from there and come back to Settings.
        </p>
      )}
      {state.kind === "no-worker" && <p className="mt-2 text-sm text-muted">The app is still getting ready. Reload this page in a moment.</p>}
      {state.kind === "not-configured" && <p className="mt-2 text-sm text-muted">Notifications aren&apos;t available yet. Check back soon.</p>}
      {state.kind === "denied" && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Notifications are blocked for this site. Allow them in your browser or phone settings (Notifications → Sanctuary), then reload this page.
        </p>
      )}

      {state.kind === "off" && (
        <>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Get a reminder before each session, and a note when your booking is confirmed, your reading is ready or a friend reaches out. Only on this device; turn it off any time.
          </p>
          <button type="button" onClick={push.enable} disabled={push.busy} className="btn-gold mt-5 w-full sm:w-auto">
            <BellRing size={16} aria-hidden /> {push.busy ? "Turning on…" : "Turn on notifications"}
          </button>
        </>
      )}

      {state.kind === "on" && (
        <>
          <p className="mt-2 text-sm text-ok">✓ On for this device</p>
          <ul className="mt-5 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-signal/12">
            {TOGGLES.map((t) => {
              const on = state.prefs[t.key];
              return (
                <li key={t.key}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-foreground">{t.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-faint">{t.hint}</span>
                    </span>
                    <input type="checkbox" role="switch" checked={on} onChange={() => push.toggle(t.key)} className="peer sr-only" />
                    <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-signal ${on ? "bg-signal" : "bg-white/15"}`}>
                      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-background shadow transition-transform ${on ? "translate-x-[1.375rem]" : "translate-x-0.5"}`} />
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={push.test} disabled={push.busy} className="btn-ghost btn-sm">
              <Send size={14} aria-hidden /> Send a test
            </button>
            <button type="button" onClick={push.disable} disabled={push.busy} className="btn-ghost btn-sm">
              <BellOff size={14} aria-hidden /> Turn off on this device
            </button>
          </div>
        </>
      )}

      {push.message && <p role="status" className="mt-4 text-sm text-ok">{push.message}</p>}
      {push.error && <div className="mt-4"><ErrorNote message={push.error} /></div>}
    </section>
  );
}

const NUDGE_KEY = "sanctuary-notify-nudge-dismissed";

/** Dashboard: a one-time gentle offer to turn reminders on (only where it can work right now). */
export function NotificationsNudge() {
  const push = useClientPush();
  const [hidden, setHidden] = useState(() => {
    try {
      return Boolean(localStorage.getItem(NUDGE_KEY));
    } catch {
      return false;
    }
  });
  if (hidden || push.state.kind !== "off") return null;

  function dismiss() {
    setHidden(true);
    try {
      localStorage.setItem(NUDGE_KEY, "1");
    } catch {}
  }

  return (
    <section className="relative mb-6 flex items-start gap-4 rounded-2xl border border-signal/25 bg-white/[0.02] p-5 pr-12" aria-label="Turn on reminders">
      <button type="button" onClick={dismiss} className="press absolute right-1.5 top-1.5 flex min-h-11 min-w-11 items-center justify-center rounded-full text-faint hover:text-foreground" aria-label="Not now">
        <X size={18} aria-hidden />
      </button>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-signal/15 text-signal"><BellRing size={20} aria-hidden /></span>
      <div className="min-w-0">
        <p className="font-display text-xl font-semibold text-bright">Never miss a session</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">A reminder before each session, and a note when your reading is ready.</p>
        <button type="button" onClick={async () => { if (await push.enable()) dismiss(); }} disabled={push.busy} className="btn-gold btn-sm mt-4">
          {push.busy ? "Turning on…" : "Turn on reminders"}
        </button>
        {push.error && <p role="alert" className="mt-3 text-sm text-danger">{push.error}</p>}
      </div>
    </section>
  );
}
