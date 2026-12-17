"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Maximize2 } from "lucide-react";

/** Whether this browser lets a page go full screen (iPhone Safari does not). */
export const fullscreenSupported = () => typeof document !== "undefined" && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

/** Asks for full screen. Browsers only allow it during a click or key press, so call it from one. */
export async function enterFullscreen(): Promise<boolean> {
  if (!fullscreenSupported() || document.fullscreenElement) return !!document.fullscreenElement;
  try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); return true; } catch { return false; }
}

/** True while the page is full screen. */
export function useIsFullscreen(): boolean {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    on();
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  return full;
}

/**
 * The game plays only in full screen. While the page is not full screen (first arrival, after Esc, after a reload) this
 * covers the game and any key or the button brings full screen back. Where the browser cannot do full screen, it
 * shows nothing and the game plays in the window.
 */
export function FullscreenGate({ paused = false, title = "The Proving Ground" }: { paused?: boolean; title?: string }) {
  const full = useIsFullscreen();
  const [supported, setSupported] = useState(false);
  const [refused, setRefused] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSupported(fullscreenSupported()), 0); return () => clearTimeout(id); }, []);
  // Wait a moment before covering the game: entering full screen takes a beat after the key press that asked for it.
  const want = supported && !full && !paused;
  const [show, setShow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setShow(want), want ? 350 : 0); return () => clearTimeout(id); }, [want]);
  const go = useCallback(async () => {
    setRefused(false);
    if (await enterFullscreen()) return;
    setTimeout(() => setRefused(!document.fullscreenElement), 400);
  }, []);
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.altKey || e.metaKey || e.ctrlKey) return;
      if ((e.key === "Enter" || e.key === " ") && document.activeElement instanceof HTMLButtonElement) return; // the button handles these
      e.preventDefault(); void go();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, go]);
  if (!show || !want) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050b0c]/95 px-6 text-center backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="fs-gate-title">
      <div className="max-w-md">
        <p className="eyebrow mb-3 justify-center">Full screen</p>
        <h2 id="fs-gate-title" className="font-display text-3xl text-foreground">{title} plays in full screen</h2>
        <p className="mt-3 text-sm text-muted">Press any key or the button to continue. Your robot, program and progress are where you left them. Press Esc at any time to leave full screen.</p>
        <button type="button" autoFocus className="btn-gold mt-6" onClick={() => void go()}><Maximize2 size={16} /> Enter full screen</button>
        {refused && <p className="mt-3 text-xs text-amber-200/90" role="status">The browser did not allow full screen. Try the button again, or check that full screen is not blocked for this site.</p>}
        <p className="mt-6"><Link href="/" className="text-xs text-faint underline-offset-4 hover:text-muted hover:underline">Leave the Proving Ground</Link></p>
      </div>
    </div>
  );
}
