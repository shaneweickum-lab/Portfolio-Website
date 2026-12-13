"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, Loader2, ScanLine, Smartphone, Trash2, Usb, Laptop } from "lucide-react";

type Scope = "client" | "admin";

const noop = () => () => {};
const useBrowserFlag = (read: () => boolean) => useSyncExternalStore(noop, read, () => false);
const supported = () => browserSupportsWebAuthn();
const isDesktop = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

/** The browser reports a dismissed prompt as NotAllowedError; that is not worth an error message. */
function describe(err: unknown): string | null {
  const name = err && typeof err === "object" && "name" in err ? String((err as { name: unknown }).name) : "";
  if (name === "NotAllowedError" || name === "AbortError") return null;
  if (name === "InvalidStateError") return "That passkey is already saved on this device.";
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

/**
 * "Sign in with a passkey". On a computer the browser's own dialog offers "Use a phone or tablet" and shows
 * a QR code; scanning it with a phone signs in using the passkey stored there.
 */
export function PasskeySignIn({ scope, onSuccess }: { scope: Scope; onSuccess: () => void }) {
  const ok = useBrowserFlag(supported);
  const desktop = useBrowserFlag(isDesktop);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setError(null);
    setBusy(true);
    try {
      const optionsJSON = await post<Parameters<typeof startAuthentication>[0]["optionsJSON"]>(`/api/passkeys/${scope}/login/options`);
      const response = await startAuthentication({ optionsJSON });
      await post(`/api/passkeys/${scope}/login/verify`, { response });
      onSuccess();
    } catch (err) {
      setError(describe(err));
      setBusy(false);
    }
  }

  if (!ok) return null;
  return (
    <div className="mt-6">
      <div className="mb-5 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.3em] text-faint" aria-hidden>
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
      <button type="button" onClick={go} disabled={busy} className="btn-ghost w-full">
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Fingerprint size={16} aria-hidden />}
        {busy ? "Waiting for your passkey…" : "Sign in with a passkey"}
      </button>
      {desktop ? (
        <p className="mt-3 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted">
          <ScanLine size={14} className="mt-0.5 shrink-0 text-signal" aria-hidden />
          <span>On a computer, choose &ldquo;Use a phone or tablet&rdquo; to scan a QR code with your phone.</span>
        </p>
      ) : null}
      {error ? <p role="alert" className="mt-3 text-center text-sm text-danger">{error}</p> : null}
    </div>
  );
}

interface Saved { id: string; name: string; created_at: string; last_used_at: string | null; backed_up: boolean }

type Place = "device" | "phone" | "key";

/** Choices depend on where the person is: on a computer a phone is reached by QR code; on a phone, this is the phone. */
function placesFor(desktop: boolean): { value: Place; icon: typeof Laptop; title: string; hint: string }[] {
  const here = desktop
    ? { value: "device" as const, icon: Laptop, title: "This computer", hint: "Windows Hello, Touch ID or your device PIN" }
    : { value: "device" as const, icon: Smartphone, title: "This phone", hint: "Face, fingerprint or your screen lock" };
  const phone = { value: "phone" as const, icon: ScanLine, title: "Phone or tablet", hint: "Scan a QR code with the device you want to use" };
  const key = { value: "key" as const, icon: Usb, title: "Security key", hint: "A physical key such as a YubiKey" };
  return desktop ? [here, phone, key] : [here, key];
}

function deviceName(place: Place): string {
  if (place === "phone") return "My phone";
  if (place === "key") return "Security key";
  const ua = navigator.userAgent;
  if (/iphone/i.test(ua)) return "iPhone";
  if (/ipad/i.test(ua)) return "iPad";
  if (/android/i.test(ua)) return "Android phone";
  if (/mac/i.test(ua)) return "Mac";
  if (/windows/i.test(ua)) return "Windows PC";
  return "My passkey";
}

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

/** Add, list and remove the signed-in person's passkeys. */
export function PasskeyManager({ scope }: { scope: Scope }) {
  const ok = useBrowserFlag(supported);
  const [list, setList] = useState<Saved[] | null>(null);
  const desktop = useBrowserFlag(isDesktop);
  const [place, setPlace] = useState<Place>("device");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/passkeys/${scope}`);
    if (res.ok) setList(((await res.json()) as { passkeys: Saved[] }).passkeys);
    else setList([]);
  }, [scope]);
  useEffect(() => {
    let live = true;
    fetch(`/api/passkeys/${scope}`).then((r) => (r.ok ? r.json() : { passkeys: [] })).then((d: { passkeys: Saved[] }) => { if (live) setList(d.passkeys); }).catch(() => { if (live) setList([]); });
    return () => { live = false; };
  }, [scope]);

  async function add() {
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      const optionsJSON = await post<Parameters<typeof startRegistration>[0]["optionsJSON"]>(`/api/passkeys/${scope}/register/options`, { place });
      const response = await startRegistration({ optionsJSON });
      await post(`/api/passkeys/${scope}/register/verify`, { response, name: name.trim() || deviceName(place) });
      setName("");
      setNote("Passkey added. You can use it to sign in next time.");
      await load();
    } catch (err) {
      setError(describe(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this passkey? You will no longer be able to sign in with it.")) return;
    setError(null);
    setNote(null);
    const res = await fetch(`/api/passkeys/${scope}/${id}`, { method: "DELETE" });
    if (res.ok) { setNote("Passkey removed."); await load(); } else setError("Could not remove that passkey.");
  }

  return (
    <section className="arcane-card static p-6 sm:p-8" aria-labelledby={`pk-${scope}`}>
      <h2 id={`pk-${scope}`} className="flex items-center gap-3 font-display text-2xl font-semibold text-foreground">
        <Fingerprint size={22} className="text-signal" aria-hidden /> Passkeys
      </h2>
      <p className="mt-2 text-sm text-muted">
        Sign in with your fingerprint, face or device PIN, with no password to type. Add the passkey on this device, or on your phone by scanning the QR code your browser shows.
      </p>

      {list && list.length > 0 ? (
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {list.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-foreground">{p.name}</p>
                <p className="text-xs text-muted">
                  Added {when(p.created_at)} · {p.last_used_at ? `last used ${when(p.last_used_at)}` : "not used yet"}{p.backed_up ? " · synced" : ""}
                </p>
              </div>
              <button type="button" onClick={() => remove(p.id)} className="btn-ghost btn-sm shrink-0" aria-label={`Remove passkey ${p.name}`}>
                <Trash2 size={14} aria-hidden /> Remove
              </button>
            </li>
          ))}
        </ul>
      ) : list ? (
        <p className="mt-5 text-sm text-faint">No passkeys yet.</p>
      ) : null}

      {ok ? (
        <div className="mt-6">
          <fieldset>
            <legend className="label">Where should this passkey live?</legend>
            <div className={`grid gap-3 ${desktop ? "sm:grid-cols-3" : "grid-cols-1"}`}>
              {placesFor(desktop).map((o) => (
                <label key={o.value} className={`flex cursor-pointer flex-col gap-1 border p-4 transition-colors focus-within:ring-1 focus-within:ring-signal ${place === o.value ? "border-signal bg-signal/5" : "border-border hover:border-signal/50"}`}>
                  <input type="radio" name={`pk-place-${scope}`} value={o.value} checked={place === o.value} onChange={() => setPlace(o.value)} className="sr-only" />
                  <o.icon size={18} className="text-signal" aria-hidden />
                  <span className="text-sm text-foreground">{o.title}</span>
                  <span className="text-xs leading-relaxed text-muted">{o.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:flex-1">
            <label htmlFor={`pk-name-${scope}`} className="label">Name (optional)</label>
            <input id={`pk-name-${scope}`} className="field" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. My iPhone" />
          </div>
          <button type="button" onClick={add} disabled={busy} className="btn-gold">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Fingerprint size={16} aria-hidden />}
            {busy ? "Waiting…" : place === "phone" ? "Show QR code" : "Add a passkey"}
          </button>
        </div>
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted">This browser doesn&rsquo;t support passkeys.</p>
      )}
      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
      {note ? <p role="status" className="mt-4 text-sm text-ok">{note}</p> : null}
    </section>
  );
}
