"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page fails unexpectedly. The visitor can retry or go home; the failure is logged for the server logs. */
export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error:", error.digest ?? error.message);
    // Tell the site's own error log, so a visitor's failure is not invisible. Failing to report is fine.
    fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: error.message, digest: error.digest, path: window.location.pathname }) }).catch(() => {});
  }, [error]);
  return (
    <section className="px-6 py-24 md:py-32">
      <div className="mx-auto max-w-xl text-center">
        <p className="eyebrow mb-4 justify-center">Something went wrong</p>
        <h1 className="text-gilded mb-5 text-4xl font-semibold leading-tight md:text-5xl">We lost the thread for a moment</h1>
        <p className="mb-10 text-lg text-muted">This page did not load properly. Please try again. If it keeps happening, tell Shane what you were doing.</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="btn-gold" onClick={reset}>Try again</button>
          <Link href="/" className="btn-ghost">Return home</Link>
        </div>
      </div>
    </section>
  );
}
