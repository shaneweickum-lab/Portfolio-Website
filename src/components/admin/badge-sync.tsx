"use client";

import { useEffect } from "react";

/** Keeps the app-icon badge equal to the number of requests awaiting payment (bookings + course purchases). */
export function BadgeSync() {
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    const nav = navigator as Navigator & { setAppBadge: (n: number) => Promise<void>; clearAppBadge: () => Promise<void> };
    let stopped = false;
    async function sync() {
      try {
        const res = await fetch("/api/admin/pending-count", { cache: "no-store" });
        if (!res.ok || stopped) return;
        const { count } = (await res.json()) as { count: number };
        await (count > 0 ? nav.setAppBadge(count) : nav.clearAppBadge());
      } catch {
        /* the badge is a nicety */
      }
    }
    void sync();
    const onVisible = () => document.visibilityState === "visible" && void sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
