"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { PasskeySignIn } from "@/components/passkeys";

export function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const r = await adminRequest<{ ok: boolean }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (r.ok) {
      router.replace("/admin/dashboard");
      router.refresh();
      return;
    }
    setBusy(false);
    if (r.status === 401) setError("Those credentials don't match.");
    else if (r.status === 429) setError(r.error ?? "Too many attempts. Please wait a few minutes.");
    else if (r.status === 503) setError("Admin login isn't available right now.");
    else setError(r.error ?? "Something went wrong. Please try again.");
  }

  return (
    <>
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="admin-email" className="label">Email</label>
        <input
          id="admin-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect="off"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="label">Password</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy || !email || !password} className="btn-gold w-full">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
        {busy ? "Opening the gate…" : "Enter the observatory"}
      </button>
    </form>
    <PasskeySignIn scope="admin" onSuccess={() => { router.replace("/admin/dashboard"); router.refresh(); }} />
    </>
  );
}
