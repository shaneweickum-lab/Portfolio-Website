"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Send } from "lucide-react";
import { adminRequest } from "@/components/admin/api";

type Prefs = { bookings: boolean; agenda: boolean; reports: boolean };
type State =
  | { kind: "loading" }
  | { kind: "unsupported" }
  | { kind: "needs-install" }
  | { kind: "no-worker" }
  | { kind: "not-configured" }
  | { kind: "denied" }
  | { kind: "off"; publicKey: string }
  | { kind: "on"; endpoint: string; prefs: Prefs };

const noopSubscribe = () => () => {};
const useBrowserFlag = (read: () => boolean) => useSyncExternalStore(noopSubscribe, read, () => false);
const readStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const readIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function urlBase64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const padded = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

interface ServerStatus {
  configured: boolean;
  publicKey: string | null;
  subscribed: boolean;
  prefs: Prefs | null;
}

export function PushCard() {
  const standalone = useBrowserFlag(readStandalone);
  const ios = useBrowserFlag(readIos);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<State> => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      // iPhones only expose push to apps added to the home screen.
      return readIos() && !readStandalone() ? { kind: "needs-install" } : { kind: "unsupported" };
    }
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    if (!reg) return { kind: "no-worker" };
    const existing = await reg.pushManager.getSubscription();
    const status = await adminRequest<ServerStatus>(
      `/api/admin/push${existing ? `?endpoint=${encodeURIComponent(existing.endpoint)}` : ""}`
    );
    if (!status.ok || !status.data) return { kind: "unsupported" };
    if (!status.data.configured || !status.data.publicKey) return { kind: "not-configured" };
    if (existing && status.data.subscribed && status.data.prefs && Notification.permission === "granted") {
      return { kind: "on", endpoint: existing.endpoint, prefs: status.data.prefs };
    }
    if (Notification.permission === "denied") return { kind: "denied" };
    return { kind: "off", publicKey: status.data.publicKey };
  }, []);

  useEffect(() => {
    let cancelled = false;
    refresh().then((s) => !cancelled && setState(s));
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  async function enable() {
    if (state.kind !== "off") return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState({ kind: "denied" });
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration("/admin");
      if (!reg) throw new Error("The app isn't ready yet. Reload and try again.");
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(state.publicKey) }));
      const prefs: Prefs = { bookings: true, agenda: true, reports: true };
      const saved = await adminRequest("/api/admin/push", {
        method: "POST",
        body: JSON.stringify({ subscription: sub.toJSON(), prefs }),
      });
      if (!saved.ok) {
        await sub.unsubscribe().catch(() => {});
        throw new Error(saved.error ?? "Could not save notification settings");
      }
      setState({ kind: "on", endpoint: sub.endpoint, prefs });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not turn notifications on.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (state.kind !== "on") return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    const sub = await reg?.pushManager.getSubscription();
    await adminRequest("/api/admin/push", { method: "DELETE", body: JSON.stringify({ endpoint: state.endpoint }) });
    await sub?.unsubscribe().catch(() => {});
    if ("clearAppBadge" in navigator) await (navigator as Navigator & { clearAppBadge: () => Promise<void> }).clearAppBadge().catch(() => {});
    setBusy(false);
    setState(await refresh());
  }

  async function togglePref(key: keyof Prefs) {
    if (state.kind !== "on") return;
    const next = { ...state.prefs, reports: state.prefs.reports !== false, [key]: state.prefs[key] === false ? true : !state.prefs[key] };
    setState({ ...state, prefs: next });
    const r = await adminRequest("/api/admin/push", { method: "PATCH", body: JSON.stringify({ endpoint: state.endpoint, prefs: next }) });
    if (!r.ok) {
      setState({ ...state });
      setError(r.error ?? "Could not save that change.");
    }
  }

  async function sendTest() {
    if (state.kind !== "on") return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await adminRequest("/api/admin/push/test", { method: "POST", body: JSON.stringify({ endpoint: state.endpoint }) });
    setBusy(false);
    if (r.ok) setMessage("Sent. It should arrive in a moment.");
    else setError(r.error ?? "Could not send a test.");
  }

  const toggles: { key: keyof Prefs; label: string; hint: string }[] = [
    { key: "bookings", label: "New booking requests", hint: "The moment someone requests a session." },
    { key: "agenda", label: "Morning agenda", hint: "Today's sessions and requests still awaiting payment, around 8 AM." },
    { key: "reports", label: "Reported chat messages", hint: "When a member reports a message in Friends or shared readings." },
  ];

  return (
    <section className="arcane-card static p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <Bell size={20} className="text-signal" aria-hidden /> Notifications
      </h2>

      {state.kind === "loading" && <p className="mt-2 text-sm text-muted">Checking this device…</p>}

      {state.kind === "unsupported" && (
        <p className="mt-2 text-sm text-muted">This browser can&apos;t receive notifications. Try Chrome on Android, or Safari on iPhone with the app added to your home screen.</p>
      )}

      {state.kind === "needs-install" && (
        <p className="mt-2 text-sm text-muted">
          On iPhone, notifications work once the Observatory is added to your home screen (see Phone app). Open it from there, then come back to this page.
        </p>
      )}

      {state.kind === "no-worker" && (
        <p className="mt-2 text-sm text-muted">
          {standalone ? "The app is still getting ready. Close and reopen it, then check back." : "Notifications are available in the live site and the installed app."}
        </p>
      )}

      {state.kind === "not-configured" && (
        <p className="mt-2 text-sm text-muted">Notifications aren&apos;t switched on for this site yet. The server needs its notification keys first.</p>
      )}

      {state.kind === "denied" && (
        <p className="mt-2 text-sm text-muted">
          Notifications are blocked for this site on this device. Allow them in your {ios ? "iPhone Settings → Notifications → Observatory" : "browser or phone settings for this site"}, then reload.
        </p>
      )}

      {state.kind === "off" && (
        <>
          <p className="mt-2 text-sm text-muted">Get a ping on this phone when a booking request arrives, plus a short agenda each morning. The text never includes client names.</p>
          <button type="button" onClick={enable} disabled={busy} className="btn-gold mt-5">
            <Bell size={16} aria-hidden /> {busy ? "Turning on…" : "Turn on notifications"}
          </button>
        </>
      )}

      {state.kind === "on" && (
        <>
          <p className="mt-2 text-sm text-ok">✓ Notifications are on for this device.</p>
          <ul className="mt-5 space-y-3">
            {toggles.map((t) => (
              <li key={t.key}>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--signal-rgb))]"
                    checked={state.prefs[t.key] !== false}
                    onChange={() => togglePref(t.key)}
                  />
                  <span>
                    <span className="block text-sm text-foreground">{t.label}</span>
                    <span className="block text-xs text-faint">{t.hint}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={sendTest} disabled={busy} className="btn-ghost btn-sm">
              <Send size={14} aria-hidden /> Send a test
            </button>
            <button type="button" onClick={disable} disabled={busy} className="btn-ghost btn-sm">
              <BellOff size={14} aria-hidden /> Turn off
            </button>
          </div>
        </>
      )}

      {message ? <p role="status" className="mt-4 text-sm text-ok">{message}</p> : null}
      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
      ) : null}
    </section>
  );
}
