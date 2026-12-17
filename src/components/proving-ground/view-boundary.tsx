"use client";

import { Component, type ReactNode } from "react";
import { isStaleBuildError, reloadForNewBuild } from "@/lib/stale-build";

/**
 * Keeps a failure in the 3D view inside the game. A stale build reloads the page; anything else switches the arena to
 * its 2D replay and shows the error text, so the run is not lost and the message can be reported.
 */
export class ViewBoundary extends Component<{ children: ReactNode; onFail: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) {
    if (isStaleBuildError(error) && reloadForNewBuild()) return;
    const message = `${error.name}: ${error.message}`;
    fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: `Arena 3D view: ${message}`.slice(0, 500), path: window.location.pathname }) }).catch(() => {});
    this.props.onFail(message);
  }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Catches a crash in any Proving Ground scene and shows it in place, with the error text, instead of the site's error page. */
export class SceneBoundary extends Component<{ children: ReactNode; scene: string; onBack: () => void }, { error: string | null }> {
  state: { error: string | null } = { error: null };
  static getDerivedStateFromError(e: Error) { return { error: `${e.name}: ${e.message}` }; }
  componentDidCatch(error: Error) {
    if (isStaleBuildError(error) && reloadForNewBuild()) return;
    fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: `Proving Ground ${this.props.scene}: ${error.name}: ${error.message} | ${(error.stack ?? "").split("\n").slice(1, 4).join(" | ")}`.slice(0, 900), path: window.location.pathname }) }).catch(() => {});
  }
  componentDidUpdate(prev: { scene: string }) { if (prev.scene !== this.props.scene && this.state.error) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-full items-center justify-center p-6" role="alert">
        <div className="max-w-lg text-center">
          <p className="eyebrow mb-2 justify-center">This screen hit a problem</p>
          <p className="text-sm text-muted">Your robot and program are saved. Please tell Shane the message below and what you pressed.</p>
          <p className="mt-3 break-words rounded-lg border border-white/10 bg-black/50 p-3 text-left font-mono text-xs text-amber-100">{this.state.error}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-gold btn-sm" onClick={() => { this.setState({ error: null }); this.props.onBack(); }}>Back to the laboratory</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => window.location.reload()}>Reload the page</button>
          </div>
        </div>
      </div>
    );
  }
}

const FORCE_2D = "pg-force-2d";
/** After the 3D view fails once, later replays in this tab start in 2D. */
export const prefers2d = () => { try { return sessionStorage.getItem(FORCE_2D) === "1"; } catch { return false; } };
export const remember2d = () => { try { sessionStorage.setItem(FORCE_2D, "1"); } catch { /* blocked */ } };
