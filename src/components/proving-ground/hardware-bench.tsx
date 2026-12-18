"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MODELS, MODEL_ORDER, type ModelId } from "@/game/proving-ground/models";

const PartViewer = dynamic(() => import("./part-viewer").then((m) => m.PartViewer), {
  ssr: false,
  loading: () => <div className="grid h-56 place-items-center text-xs text-muted">Loading the 3D viewer…</div>,
});

/** The real parts behind the simulator: rotate each model at true size and read what the simulator does and does not model. */
export function HardwareBench() {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<ModelId>("uno");
  const m = MODELS[id];
  return (
    <details className="mb-5 rounded-lg border border-signal/15 bg-black/20" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="eyebrow cursor-pointer select-none px-3 py-2.5">Hardware bench: the real parts</summary>
      {open && (
        <div className="px-3 pb-3">
          <div className="mb-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Parts">
            {MODEL_ORDER.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={k === id} onClick={() => setId(k)}
                className={`rounded-full border px-2.5 py-1 text-[0.7rem] transition ${k === id ? "border-signal/60 bg-signal/10 text-signal" : "border-white/10 text-muted hover:text-foreground"}`}>
                {MODELS[k].label}
              </button>
            ))}
          </div>
          <div className="h-56 overflow-hidden rounded-md bg-black/40"><PartViewer id={id} /></div>
          <p className="mt-2 text-xs text-foreground/90">{m.blurb}</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.7rem]">
            {m.specs.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="mt-2 text-[0.7rem] text-amber-200/90">In the simulator: {m.sim}</p>
          <p className="mt-2 text-[0.65rem] text-muted">Datasheet values are typical for the part family. Check them against the sheet that came with your own kit.</p>
        </div>
      )}
    </details>
  );
}
