"use client";

import { useEffect, useState } from "react";

/**
 * How many things are waiting in the friends area (requests, invitations, unread messages).
 * One shared poll for every component that shows the badge (top nav, tab bar, More sheet).
 */
let current = 0;
const listeners = new Set<(n: number) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function load() {
  if (document.hidden) return;
  fetch("/api/client/community/summary")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const n = typeof d?.total === "number" ? d.total : 0;
      if (n !== current) {
        current = n;
        listeners.forEach((l) => l(n));
      }
    })
    .catch(() => {});
}

function onVisible() {
  if (!document.hidden) load();
}

export function useWaiting() {
  const [n, setN] = useState(current);
  useEffect(() => {
    listeners.add(setN);
    if (listeners.size === 1) {
      load();
      timer = setInterval(load, 30000);
      document.addEventListener("visibilitychange", onVisible);
    }
    return () => {
      listeners.delete(setN);
      if (listeners.size === 0) {
        if (timer) clearInterval(timer);
        timer = null;
        document.removeEventListener("visibilitychange", onVisible);
      }
    };
  }, []);
  return n;
}
