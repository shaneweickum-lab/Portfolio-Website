"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "./install";

/**
 * Registers the Sanctuary app's service worker for the whole site (production only) and catches
 * the browser's install offer. The admin registers its own, narrower worker for /admin.
 */
export function RegisterAppSw() {
  useEffect(() => {
    captureInstallPrompt();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    if (location.pathname === "/admin" || location.pathname.startsWith("/admin/")) return;
    const register = () =>
      navigator.serviceWorker.register("/app-sw.js", { scope: "/" }).catch(() => {
        /* installability is a nicety; the site works without it */
      });
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
