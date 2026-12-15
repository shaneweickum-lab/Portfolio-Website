"use client";

import { useState, type FormEvent } from "react";
import { Download, KeyRound, TriangleAlert } from "lucide-react";
import { ErrorNote } from "@/components/client/page-header";
import { api } from "@/components/client/api";

export function ChangePasswordSection() {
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
    if (next.length < 8 || next.length > 72) return setError("New password must be 8–72 characters.");
    if (next !== confirm) return setError("The new passwords don't match.");
    setBusy(true);
    try {
      await api("/api/client/account/password", {
        method: "POST",
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="arcane-card static p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <KeyRound size={20} className="text-signal" aria-hidden /> Password
      </h2>
      <p className="mt-2 text-sm text-muted">Choose a new password for your Sanctuary account.</p>
      <form onSubmit={submit} className="mt-6 max-w-sm space-y-4">
        <div>
          <label htmlFor="pw-current" className="label">Current password</label>
          <input id="pw-current" type="password" autoComplete="current-password" required className="field"
            value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div>
          <label htmlFor="pw-new" className="label">New password</label>
          <input id="pw-new" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className="field"
            value={next} onChange={(e) => setNext(e.target.value)} />
          <p className="mt-1 text-xs text-faint">8–72 characters.</p>
        </div>
        <div>
          <label htmlFor="pw-confirm" className="label">Confirm new password</label>
          <input id="pw-confirm" type="password" autoComplete="new-password" required className="field"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy} className="btn-gold">{busy ? "Updating…" : "Update password"}</button>
          {done && <p role="status" className="text-sm text-ok">✓ Password updated</p>}
        </div>
        {error && <ErrorNote message={error} />}
      </form>
    </section>
  );
}

export function ExportSection() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/client/account/export");
      if (res.status === 401) {
        window.location.href = "/client/login";
        return;
      }
      if (!res.ok) throw new Error("Could not prepare your export. Please try again.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `my-sanctuary-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download your data");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="arcane-card static p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground">
        <Download size={20} className="text-signal" aria-hidden /> Your data
      </h2>
      <p className="mt-2 text-sm text-muted">
        Download a copy of everything held in your account — profile, journal entries and settings, and your sessions —
        as a JSON file.
      </p>
      <div className="mt-6">
        <button type="button" onClick={download} disabled={busy} className="btn-ghost">
          {busy ? "Preparing…" : "Download my data"}
        </button>
      </div>
      {error && <div className="mt-4"><ErrorNote message={error} /></div>}
    </section>
  );
}

export function DeleteAccountSection() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setOpen(false);
    setPassword("");
    setTyped("");
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/client/account", { method: "DELETE", body: JSON.stringify({ password }) });
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete your account");
      setBusy(false);
    }
  }

  return (
    <section className="arcane-card static border-danger/30 p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-danger">
        <TriangleAlert size={20} aria-hidden /> Delete account
      </h2>
      <p className="mt-2 text-sm text-muted">
        This permanently deletes your login, your journal entries and your settings. It cannot be undone, so consider
        downloading your data first.
      </p>
      <p className="mt-2 text-sm text-muted">
        Records of sessions you booked or paid for are kept for the business&apos;s accounting and refund review, but they
        are detached from your name and email.
      </p>

      {!open ? (
        <div className="mt-6">
          <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm btn-danger">Delete my account…</button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 max-w-sm space-y-4">
          <div>
            <label htmlFor="del-pw" className="label">Your password</label>
            <input id="del-pw" type="password" autoComplete="current-password" required className="field"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="del-confirm" className="label">Type DELETE to confirm</label>
            <input id="del-confirm" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false}
              className="field" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy || !password || typed !== "DELETE"} className="btn-danger">
              {busy ? "Deleting…" : "Permanently delete my account"}
            </button>
            <button type="button" onClick={reset} disabled={busy} className="btn-ghost btn-sm">Cancel</button>
          </div>
          {error && <ErrorNote message={error} />}
        </form>
      )}
    </section>
  );
}
