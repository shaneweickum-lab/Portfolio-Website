import { DEFAULT_BLUEPRINT, parseBlueprint, serialize, type Blueprint } from "@/game/robotics/parts";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import type { RunResult, StressSummary } from "@/game/robotics/sim";
import type { RunOptions } from "@/game/robotics/sim";
import { isQuality, type Quality } from "./quality";

/** The places in the game. */
export type Scene = "menu" | "mission" | "workshop" | "lab" | "library" | "launch" | "arena" | "debrief";
export type CameraMode = "follow" | "orbit" | "top" | "iso";

export interface SavedBlueprint { id: string; name: string; text: string; savedAt: number }

export interface Session {
  scene: Scene;
  challengeId: string;
  blueprint: Blueprint;
  /** The last finished run (kept so Arena and Debrief show the same state). */
  run: { result: RunResult; challengeId: string } | null;
  stress: StressSummary | null;
  errors: string[];
  quality: Quality;
  camera: CameraMode;
  library: SavedBlueprint[];
  /** True once the player has done something worth continuing from. */
  started: boolean;
  /** When set, the Arena opens its replay at this time (seconds), e.g. from a Debrief event. */
  seekTime: number | null;
}

/** Where the game's text lives on the device. The blueprint key is shared with the earlier Proving Ground page. */
export const BLUEPRINT_KEY = "pg-draft-v1";
export const SESSION_KEY = "pg-session-v2";

export interface Storage2 { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function initialSession(): Session {
  return {
    scene: "menu", challengeId: CHALLENGES[0].id, blueprint: DEFAULT_BLUEPRINT, run: null, stress: null, errors: [],
    quality: "medium", camera: "follow", library: [], started: false, seekTime: null,
  };
}

/** The one thing the simulation is told about a mission: the blueprint plus the challenge's contract. Nothing graphical. */
export function runRequestOf(s: Session, seed: number): { blueprint: Blueprint; options: RunOptions } {
  const c = getChallenge(s.challengeId) ?? CHALLENGES[0];
  return { blueprint: s.blueprint, options: { seed, limit: c.limit, gen: c.gen, budget: c.budget } };
}

type Listener = () => void;

/** A tiny external store: one authoritative session shared by every scene. Works with React's useSyncExternalStore. */
export class SessionStore {
  private state: Session = initialSession();
  private listeners = new Set<Listener>();
  constructor(private storage: Storage2 | null = null) {}

  getState = (): Session => this.state;
  subscribe = (l: Listener) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };

  set(patch: Partial<Session> | ((s: Session) => Partial<Session>)) {
    const p = typeof patch === "function" ? patch(this.state) : patch;
    this.state = { ...this.state, ...p };
    this.save();
    this.listeners.forEach((l) => l());
  }

  go(scene: Scene) { this.set({ scene }); }
  setBlueprint(blueprint: Blueprint) { this.set({ blueprint, started: true, run: null, stress: null, errors: [] }); }
  setChallenge(challengeId: string) { this.set({ challengeId, run: null, stress: null, errors: [], started: true }); }

  saveToLibrary(name: string) {
    const entry: SavedBlueprint = { id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`, name: name.trim() || "Untitled robot", text: serialize(this.state.blueprint), savedAt: Date.now() };
    this.set({ library: [entry, ...this.state.library].slice(0, 40) });
  }
  loadFromLibrary(id: string): boolean {
    const e = this.state.library.find((x) => x.id === id);
    if (!e) return false;
    const p = parseBlueprint(e.text);
    if (!p.ok) return false;
    this.setBlueprint(p.blueprint);
    return true;
  }
  removeFromLibrary(id: string) { this.set({ library: this.state.library.filter((x) => x.id !== id) }); }

  /** Restores a saved session. Never throws: broken or missing data simply leaves the defaults. */
  load() {
    if (!this.storage) return;
    const patch: Partial<Session> = {};
    try {
      const raw = this.storage.getItem(BLUEPRINT_KEY);
      if (raw) { const p = parseBlueprint(raw); if (p.ok) { patch.blueprint = p.blueprint; patch.started = true; } }
    } catch { /* storage unavailable */ }
    try {
      const raw = this.storage.getItem(SESSION_KEY);
      if (raw) {
        const j = JSON.parse(raw) as Partial<{ challengeId: string; quality: string; camera: string; library: SavedBlueprint[]; started: boolean }>;
        if (typeof j.challengeId === "string" && getChallenge(j.challengeId)) patch.challengeId = j.challengeId;
        if (isQuality(j.quality)) patch.quality = j.quality;
        if (j.camera === "follow" || j.camera === "orbit" || j.camera === "top" || j.camera === "iso") patch.camera = j.camera;
        if (Array.isArray(j.library)) patch.library = j.library.filter((e) => e && typeof e.id === "string" && typeof e.text === "string" && typeof e.name === "string").slice(0, 40);
        if (j.started) patch.started = true;
      }
    } catch { /* corrupt data: ignore */ }
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(BLUEPRINT_KEY, serialize(this.state.blueprint));
      const { challengeId, quality, camera, library, started } = this.state;
      this.storage.setItem(SESSION_KEY, JSON.stringify({ challengeId, quality, camera, library, started }));
    } catch { /* storage full or blocked */ }
  }
}
