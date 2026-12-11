"use client";

import { useEffect } from "react";

export function RegisterAdminSw() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => {
      /* installability is a nicety; the admin works without it */
    });
  }, []);
  return null;
}
