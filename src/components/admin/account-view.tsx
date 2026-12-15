"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { Download, KeyRound, Share, Smartphone } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { SystemCard } from "@/components/admin/system-card";
import { PushCard } from "@/components/admin/push-card";
import { PasskeyManager } from "@/components/passkeys";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const noopSubscribe = () => () => {};
/** Reads a browser-only fact without triggering hydration mismatches. */
function useBrowserFlag(read: () => boolean): boolean {
  return useSyncExternalStore(noopSubscribe, read, () => false);
}
const readStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const readIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    setError(null);
    if (next.length < 12) return setError("Use at least 12 characters for your new password.");
    if (next.length > 72) return setError("Passwords can be at most 72 characters.");
    if (next !== confirm) return setError("The new passwords don't match.");
    setBusy(true);
    const r = await adminRequest<{ ok: boolean }>("/api/admin/account/password", {
      method: "POST",
      body: JSON.stringify({ current_password: current, new_password: next }),
    });
    setBusy(false);
    if (r.ok) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    } else if (r.status === 403) setError("Your current password isn't right.");
    else setError(r.error ?? "Could not update the password.");
  }

  return (
    <section className="arcane-card static p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <KeyRound size={20} className="text-signal" aria-hidden /> Change password
      </h2>
      <p className="mt-2 text-sm text-muted">
        Updating it signs you out on every other device. A passphrase of a few random words works well and is easy to type on a phone.
      </p>
      <form onSubmit={submit} className="mt-6 max-w-sm space-y-4">
        <div>
          <label htmlFor="ap-current" className="label">Current password</label>
          <input id="ap-current" type="password" autoComplete="current-password" required className="field"
            value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ap-new" className="label">New password</label>
          <input id="ap-new" type="password" autoComplete="new-password" required minLength={12} maxLength={72} className="field"
            value={next} onChange={(e) => setNext(e.target.value)} />
          <p className="mt-1 text-xs text-faint">12–72 characters.</p>
        </div>
        <div>
          <label htmlFor="ap-confirm" className="label">Confirm new password</label>
          <input id="ap-confirm" type="password" autoComplete="new-password" required className="field"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy} className="btn-gold">{busy ? "Updating…" : "Update password"}</button>
          {done ? <p role="status" className="text-sm text-ok">✓ Password updated</p> : null}
        </div>
        {error ? (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        ) : null}
      </form>
    </section>
  );
}

function InstallCard() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const standalone = useBrowserFlag(readStandalone);
  const ios = useBrowserFlag(readIos);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }

  return (
    <section className="arcane-card static p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <Smartphone size={20} className="text-signal" aria-hidden /> Phone app
      </h2>
      {standalone ? (
        <p className="mt-2 text-sm text-ok">✓ You&apos;re using the installed Observatory app.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">
            Add the Observatory to your home screen to open it like an app, full screen, straight to your sessions.
          </p>
          {prompt ? (
            <button type="button" onClick={install} className="btn-gold mt-5">
              <Download size={16} aria-hidden /> Install app
            </button>
          ) : ios ? (
            <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-muted marker:text-signal">
              <li>Open this page in <strong className="text-foreground">Safari</strong>.</li>
              <li>Tap the <Share size={14} className="mx-0.5 inline text-signal" aria-label="Share" /> Share button.</li>
              <li>Choose <strong className="text-foreground">Add to Home Screen</strong>, then <strong className="text-foreground">Add</strong>.</li>
            </ol>
          ) : (
            <p className="mt-5 text-sm text-muted">
              On Android, open this page in <strong className="text-foreground">Chrome</strong>, tap the ⋮ menu, then{" "}
              <strong className="text-foreground">Install app</strong> (or Add to Home screen). An install button appears here when your browser allows it.
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function AccountView({ email }: { email: string }) {
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Your account</p>
        <h1 className="mt-1 text-4xl font-semibold text-gilded">Account</h1>
        <p className="mt-2 text-sm text-muted">
          Signed in as <span className="break-all text-foreground">{email}</span>
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <InstallCard />
        <PushCard />
        <PasskeyManager scope="admin" />
        <PasswordCard />
        <SystemCard />
      </div>
    </div>
  );
}
