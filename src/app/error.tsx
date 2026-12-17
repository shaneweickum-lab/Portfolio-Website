"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { canReloadForNewBuild, isStaleBuildError, reloadForNewBuild } from "@/lib/stale-build";

/** Shown when a page fails unexpectedly. The visitor can retry or go home; the failure is logged for the server logs. */
export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [updating] = useState(() => typeof window !== "undefined" && isStaleBuildError(error) && canReloadForNewBuild());
  useEffect(() => {
    // The site was updated while this page was open: fetch the new version instead of showing an error.
    if (updating) { reloadForNewBuild(); return; }
    console.error("Page error:", error.digest ?? error.message);
    // Tell the site's own error log, so a visitor's failure is not invisible. Failing to report is fine.
    fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: `${error.name}: ${error.message} | ${(error.stack ?? "").split("\n").slice(1, 4).map((l) => l.trim()).join(" | ")}`.slice(0, 900), digest: error.digest, path: window.location.pathname }) }).catch(() => {});
  }, [error, updating]);
  if (updating) return <section className="px-6 py-24 text-center text-muted" role="status">The site was just updated. Loading the latest version…</section>;
  return (
    <section className="px-6 py-24 md:py-32">
      <div className="mx-auto max-w-xl text-center">
        <p className="eyebrow mb-4 justify-center">Something went wrong</p>
        <h1 className="text-gilded mb-5 text-4xl font-semibold leading-tight md:text-5xl">We lost the thread for a moment</h1>
        <p className="mb-10 text-lg text-muted">This page did not load properly. Please try again. If it keeps happening, tell Shane what you were doing.</p>
        <p className="-mt-6 mb-8 break-words font-mono text-xs text-faint">Details: {error.digest ? `reference ${error.digest}` : `${error.name}: ${error.message}`.slice(0, 240)}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="btn-gold" onClick={reset}>Try again</button>
          <Link href="/" className="btn-ghost">Return home</Link>
        </div>
      </div>
    </section>
  );
}
