"use client";

import { useState } from "react";
import { Bot, Check, Copy, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { DEFAULT_BLUEPRINT, STARTER_BLUEPRINT } from "@/game/robotics/parts";
import { parseEnvelope, serializeEnvelope } from "@/game/proving-ground/blueprint/envelope";
import { assess, READINESS_LABEL } from "@/game/proving-ground/export/readiness";
import { buildProject } from "@/game/proving-ground/export/package";
import { zip } from "@/game/proving-ground/export/zip";
import { getStore, useSession } from "./use-session";

/** Saved robots on this device, plus copy and paste to and from an AI or a friend. */
export function LibraryScene() {
  const s = useSession();
  const st = getStore();
  const [name, setName] = useState("");
  const [paste, setPaste] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(serializeEnvelope(s.blueprint)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } };
  const ready = assess(s.blueprint);
  const download = () => {
    const nm = name.trim() || "Robot";
    const blob = new Blob([zip(buildProject(s.blueprint, nm)) as BlobPart], { type: "application/zip" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nm.replace(/[^A-Za-z0-9_-]+/g, "_") || "Robot"}-arduino-project.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const load = () => {
    const p = parseEnvelope(paste);
    if (!p.ok) { setErrors(p.errors); return; }
    setErrors(p.warnings); st.setBlueprint(p.blueprint); setPaste("");
  };
  return (
    <div className="h-full overflow-y-auto p-5 sm:p-8">
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
        <section>
          <p className="eyebrow mb-2">Saved on this device</p>
          <div className="mb-3 flex gap-2">
            <input className="field flex-1" placeholder="Name this robot" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name for this robot" />
            <button type="button" className="btn-gold btn-sm" onClick={() => { st.saveToLibrary(name); setName(""); }}><Save size={14} /> Save</button>
          </div>
          {s.library.length === 0 ? <p className="text-sm text-faint">Nothing saved yet. Save the robot you are working on to keep a version you can come back to.</p> : (
            <ul className="space-y-2">
              {s.library.map((e) => (
                <li key={e.id} className="flex items-center gap-2 rounded-xl border border-signal/20 p-3">
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm text-foreground">{e.name}</span><span className="text-xs text-faint">{new Date(e.savedAt).toLocaleDateString()}</span></span>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => st.loadFromLibrary(e.id)}>Load</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => st.removeFromLibrary(e.id)} aria-label={`Delete ${e.name}`}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={() => st.setBlueprint(STARTER_BLUEPRINT)}><Bot size={14} /> Load starter robot</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => st.setBlueprint(DEFAULT_BLUEPRINT)}><RotateCcw size={14} /> Reset to blank</button>
          </div>
        </section>
        <section>
          <p className="eyebrow mb-2">Copy and paste</p>
          <button type="button" className="btn-ghost btn-sm mb-3" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />} Copy my blueprint</button>
          <textarea className="field h-48 w-full font-mono text-xs" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" placeholder="Paste a blueprint here (from your AI or a friend), then press Load." value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Paste a blueprint" />
          <button type="button" className="btn-gold btn-sm mt-2" disabled={!paste.trim()} onClick={load}><Upload size={14} /> Load pasted blueprint</button>
          <div className="mt-6 rounded-xl border border-signal/20 p-3">
            <p className="eyebrow mb-1">Bring it to life</p>
            <p className="text-sm text-foreground">{READINESS_LABEL[ready.readiness]}</p>
            <ul className="mt-2 space-y-1 text-xs text-muted">{ready.issues.filter((i) => i.level !== "info").slice(0, 4).map((i, k) => <li key={k}>{i.level === "blocker" ? "Blocker: " : "Note: "}{i.message}</li>)}</ul>
            <button type="button" className="btn-ghost btn-sm mt-3" disabled={s.blueprint.cpp === undefined} onClick={download}><Upload size={14} className="rotate-180" /> Download Arduino project (.zip)</button>
            <p className="mt-2 text-xs text-faint">A starting point, not a verified robot: it has not been compiled with Arduino tools or built and tested by us. Give the robot a name above first if you like.</p>
          </div>
          {errors.length > 0 && <ul role="alert" className="mt-3 space-y-1 text-xs text-red-400">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        </section>
      </div>
    </div>
  );
}
