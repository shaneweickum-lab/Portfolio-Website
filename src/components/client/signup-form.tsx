"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "./auth-shell";
import { ErrorNote } from "./page-header";
import { api } from "./api";
import { sparkleBurst } from "@/lib/magic-events";

export function SignupForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      let timezone: string | undefined;
      try {
        timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        timezone = undefined;
      }
      await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password, timezone }),
      });
      sparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 48);
      router.replace("/client/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="A private place for your sessions, notes and reflections"
      footer={<>Already have an account? <Link href="/client/login" className="inline-block py-2.5 text-bright hover:underline">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <ErrorNote message={error} />}
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" required maxLength={120} autoComplete="name" className="field" value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={form.password} onChange={set("password")} placeholder="8 characters or more" />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password</label>
          <input id="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={form.confirm} onChange={set("confirm")} />
        </div>
        <p className="text-xs text-faint">By creating an account you confirm you are 18 or older and agree to the <Link href="/terms" className="text-bright hover:underline">Terms</Link> and <Link href="/privacy" className="text-bright hover:underline">Privacy Policy</Link>.</p>
        <button type="submit" disabled={busy} className="btn-gold w-full">{busy ? "Creating…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
