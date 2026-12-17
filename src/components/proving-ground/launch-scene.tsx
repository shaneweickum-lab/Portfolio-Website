"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { getStore, useSession } from "./use-session";

const STEPS = ["Validating the blueprint", "Compiling the controller", "Generating a fresh world", "Running the simulation", "Ready for launch"];

/** The launch sequence. The simulation runs in a worker underneath; the steps keep the player oriented. */
export function LaunchScene() {
  const s = useSession();
  const st = getStore();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setShown((n) => Math.min(STEPS.length - 1, n + 1)), 420);
    return () => clearInterval(id);
  }, []);
  const failed = s.errors.length > 0;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
      <p className="eyebrow">{failed ? "Launch aborted" : "Mission initialisation"}</p>
      <ol className="w-full max-w-sm space-y-3">
        {STEPS.map((label, i) => {
          const done = !failed && i < shown, active = !failed && i === shown;
          return (
            <li key={label} className={`flex items-center gap-3 text-sm transition-opacity ${i <= shown || failed ? "opacity-100" : "opacity-25"}`}>
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-signal/40 text-signal">{done ? <Check size={14} /> : active ? <Loader2 size={14} className="animate-spin" /> : null}</span>
              <span className={done ? "text-foreground" : "text-muted"}>{label}</span>
            </li>
          );
        })}
      </ol>
      {failed && (
        <div role="alert" className="w-full max-w-md rounded-xl border border-red-500/40 p-4">
          <p className="mb-1 text-xs uppercase tracking-[0.2em] text-red-400">Cannot launch yet</p>
          <ul className="space-y-1 text-sm text-red-300">{s.errors.map((e) => <li key={e}>{e}</li>)}</ul>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-gold btn-sm" onClick={() => st.set({ scene: "workshop", errors: [] })}>Back to the workshop</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => st.set({ scene: "lab", errors: [] })}>Open the laboratory</button>
          </div>
        </div>
      )}
    </div>
  );
}
