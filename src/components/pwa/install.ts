"use client";

import { useEffect, useState } from "react";

/** Chrome/Android's deferred install prompt (not in the DOM typings). */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Called once from the root layout so the browser's install offer is caught on any page. */
export function captureInstallPrompt() {
  if (typeof window === "undefined" || (window as unknown as { __swInstallHooked?: boolean }).__swInstallHooked) return;
  (window as unknown as { __swInstallHooked?: boolean }).__swInstallHooked = true;
  // The inline head script (INSTALL_EARLY_SCRIPT) may have caught it before React hydrated.
  const early = (window as unknown as { __bip?: InstallEvent }).__bip;
  if (early) {
    deferred = early;
    notify();
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

/** iPhone/iPad Safari, where installing is a manual "Add to Home Screen" from the Share menu. */
export function isIos() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || iPadOs;
}

export type InstallState = { ready: boolean; standalone: boolean; canPrompt: boolean; ios: boolean };

export function useInstall() {
  const [state, setState] = useState<InstallState>({ ready: false, standalone: false, canPrompt: false, ios: false });
  useEffect(() => {
    const read = () => setState({ ready: true, standalone: isStandalone(), canPrompt: !!deferred, ios: isIos() });
    read();
    listeners.add(read);
    return () => {
      listeners.delete(read);
    };
  }, []);
  async function prompt() {
    if (!deferred) return false;
    const e = deferred;
    deferred = null;
    notify();
    await e.prompt();
    const choice = await e.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    return choice.outcome === "accepted";
  }
  return { ...state, prompt };
}
