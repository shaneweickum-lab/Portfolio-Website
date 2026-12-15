"use client";

import { useCallback, useEffect, useState } from "react";
import { isIos, isStandalone } from "./install";

export type PushPrefs = { sessions: boolean; friends: boolean };
export type PushState =
  | { kind: "loading" }
  | { kind: "unsupported" }
  | { kind: "needs-install" }
  | { kind: "no-worker" }
  | { kind: "not-configured" }
  | { kind: "denied" }
  | { kind: "off"; publicKey: string }
  | { kind: "on"; endpoint: string; prefs: PushPrefs };

interface ServerStatus { configured: boolean; publicKey: string | null; subscribed: boolean; prefs: PushPrefs | null }

function urlBase64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const padded = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const registration = () => navigator.serviceWorker.getRegistration("/");

async function send(url: string, method: string, body?: unknown): Promise<{ ok: boolean; error?: string; data?: unknown }> {
  try {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, data, error: (data as { error?: string }).error };
  } catch {
    return { ok: false, error: "No connection. Try again in a moment." };
  }
}

/**
 * Called just before logging out: this device stops receiving the account's notifications,
 * so a shared phone or computer never shows the next person someone else's reminders.
 */
export async function forgetPushOnThisDevice() {
  try {
    if (!supported()) return;
    const reg = await registration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await send("/api/client/push", "DELETE", { endpoint: sub.endpoint });
    await sub.unsubscribe().catch(() => {});
  } catch {
    /* logging out matters more than tidying up */
  }
}

export function useClientPush() {
  const [state, setState] = useState<PushState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const read = useCallback(async (): Promise<PushState> => {
    if (!supported()) return isIos() && !isStandalone() ? { kind: "needs-install" } : { kind: "unsupported" };
    const reg = await registration();
    if (!reg) return { kind: "no-worker" };
    const existing = await reg.pushManager.getSubscription();
    const r = await send(`/api/client/push${existing ? `?endpoint=${encodeURIComponent(existing.endpoint)}` : ""}`, "GET");
    const status = r.data as ServerStatus | undefined;
    if (!r.ok || !status) return { kind: "unsupported" };
    if (!status.configured || !status.publicKey) return { kind: "not-configured" };
    if (existing && status.subscribed && status.prefs && Notification.permission === "granted") {
      return { kind: "on", endpoint: existing.endpoint, prefs: status.prefs };
    }
    if (Notification.permission === "denied") return { kind: "denied" };
    return { kind: "off", publicKey: status.publicKey };
  }, []);

  useEffect(() => {
    let cancelled = false;
    read().then((s) => !cancelled && setState(s)).catch(() => !cancelled && setState({ kind: "unsupported" }));
    return () => {
      cancelled = true;
    };
  }, [read]);

  async function enable(): Promise<boolean> {
    if (state.kind !== "off") return false;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? { kind: "denied" } : state);
        return false;
      }
      const reg = await registration();
      if (!reg) throw new Error("The app isn't ready yet. Reload and try again.");
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(state.publicKey) }));
      const prefs: PushPrefs = { sessions: true, friends: true };
      const saved = await send("/api/client/push", "POST", { subscription: sub.toJSON(), prefs });
      if (!saved.ok) {
        await sub.unsubscribe().catch(() => {});
        throw new Error(saved.error ?? "Could not save notification settings");
      }
      setState({ kind: "on", endpoint: sub.endpoint, prefs });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not turn notifications on.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (state.kind !== "on") return;
    setBusy(true);
    setError(null);
    setMessage(null);
    await forgetPushOnThisDevice();
    setBusy(false);
    setState(await read());
  }

  async function toggle(key: keyof PushPrefs) {
    if (state.kind !== "on") return;
    const before = state;
    const next = { ...state.prefs, [key]: !state.prefs[key] };
    setState({ ...state, prefs: next });
    const r = await send("/api/client/push", "PATCH", { endpoint: state.endpoint, prefs: next });
    if (!r.ok) {
      setState(before);
      setError(r.error ?? "Could not save that change.");
    }
  }

  async function test() {
    if (state.kind !== "on") return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await send("/api/client/push/test", "POST", { endpoint: state.endpoint });
    setBusy(false);
    if (r.ok) setMessage("Sent. It should arrive in a moment.");
    else setError(r.error ?? "Could not send a test.");
  }

  return { state, busy, error, message, enable, disable, toggle, test };
}
