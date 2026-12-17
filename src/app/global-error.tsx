"use client";

/** Last resort if the root layout itself fails. Kept dependency-free, with its own html and body. */
import { useEffect } from "react";
import { isStaleBuildError, reloadForNewBuild } from "@/lib/stale-build";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (isStaleBuildError(error) && reloadForNewBuild()) return;
    fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: error.message, digest: error.digest, path: window.location.pathname }) }).catch(() => {});
  }, [error]);
  return (
    <html lang="en">
      <body style={{ background: "#0b0b0b", color: "#e8e2d4", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, padding: "1.5rem", textAlign: "center" }}>
        <div>
          <h1 style={{ fontWeight: 500 }}>Something went wrong</h1>
          <p style={{ opacity: 0.8 }}>Please try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1rem", padding: "0.7rem 1.4rem", background: "#c9a96a", color: "#111", border: 0, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
