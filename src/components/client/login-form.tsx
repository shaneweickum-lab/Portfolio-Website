"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "./auth-shell";
import { ErrorNote } from "./page-header";
import { api } from "./api";
import { PasskeySignIn } from "@/components/passkeys";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      router.replace("/client/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your private Sanctuary"
      footer={<>New here? <Link href="/client/signup" className="inline-block py-2.5 text-bright hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <ErrorNote message={error} />}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={busy} className="btn-gold w-full">{busy ? "Opening the door…" : "Enter"}</button>
      </form>
      <PasskeySignIn scope="client" onSuccess={() => { router.replace("/client/dashboard"); router.refresh(); }} />
    </AuthShell>
  );
}
