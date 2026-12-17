import { DEFAULT_BLUEPRINT, type Blueprint } from "@/game/robotics/parts";
import { parseEnvelope, serializeEnvelope } from "./blueprint/envelope";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import type { RunResult, StressSummary } from "@/game/robotics/sim";
import type { RunOptions } from "@/game/robotics/sim";
import { graphErrors, graphToBlueprint, parseGraph, serializeGraph, type RobotGraph } from "./blueprint/graph";
import { isQuality, type Quality } from "./quality";

/** The places in the game. */
export type Scene = "menu" | "mission" | "workshop" | "lab" | "library" | "launch" | "arena" | "debrief" | "trials" | "editor";
export type CameraMode = "follow" | "orbit" | "top" | "iso";

export interface SavedBlueprint { id: string; name: string; text: string; savedAt: number }

/** A player-made challenge kept on this device. The id holds the whole recipe. */
export interface SavedChallenge { id: string; name: string; savedAt: number }

/** A passed trial, kept on this device. */
export interface Certificate { trialId: string; wins: number; of: number; at: number; fingerprint: string }

export interface Session {
  scene: Scene;
  challengeId: string;
  blueprint: Blueprint;
  /** The modular build, when the player is using the assembly workshop. The blueprint is always derived from it. Null means a classic build. */
  graph: RobotGraph | null;
  /** The last finished run (kept so Arena and Debrief show the same state). */
  run: { result: RunResult; challengeId: string } | null;
  stress: StressSummary | null;
  errors: string[];
  quality: Quality;
  camera: CameraMode;
  library: SavedBlueprint[];
  /** Blind Mode: the map stays hidden while the robot runs; only instruments and the event log show until you reveal it. */
  blind: boolean;
  certificates: Certificate[];
  /** True once the player has done something worth continuing from. */
  started: boolean;
  /** When set, the Arena opens its replay at this time (seconds), e.g. from a Debrief event. */
  seekTime: number | null;
  /** Challenges made in the Challenge Editor, newest first. */
  customs: SavedChallenge[];
  /** Fingerprint of the program last uploaded to the robot from the laboratory. Null until the first upload. */
  uploaded: string | null;
}

/** A rebuilt blueprint keeps the controller source (C++ subset or Arduino sketch) the player was writing. */
function keepController(b: Blueprint, from: Blueprint): Blueprint {
  return { ...b, ...(from.cpp !== undefined ? { cpp: from.cpp } : {}), ...(from.arduino !== undefined ? { arduino: from.arduino } : {}) };
}

/** What the robot's board holds is the program text. Changing it means the board is out of date until it is uploaded again. */
export function programFingerprint(b: Blueprint): string {
  return `${b.program}\u0000${b.scoutProgram ?? ""}\u0000${b.arduino ?? ""}`;
}

export const UPLOAD_MISSING = "Please upload the proper program to start the challenge. Open the laboratory and press Upload to robot.";
export const UPLOAD_STALE = "The program was changed after the last upload, so the robot is still running the old one. Please upload the proper program to start the challenge.";

/** Where the game's text lives on the device. The blueprint key is shared with the earlier Proving Ground page. */
export const BLUEPRINT_KEY = "pg-draft-v1";
export const SESSION_KEY = "pg-session-v2";

export interface Storage2 { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function initialSession(): Session {
  return {
    scene: "menu", challengeId: CHALLENGES[0].id, blueprint: DEFAULT_BLUEPRINT, graph: null, run: null, stress: null, errors: [],
    quality: "medium", camera: "follow", library: [], blind: false, certificates: [], started: false, seekTime: null, customs: [], uploaded: null,
  };
}

/** The one thing the simulation is told about a mission: the blueprint plus the challenge's contract. Nothing graphical. */
export function runRequestOf(s: Session, seed: number): { blueprint: Blueprint; options: RunOptions } {
  const c = getChallenge(s.challengeId) ?? CHALLENGES[0];
  return { blueprint: s.blueprint, options: { seed, limit: c.limit, gen: c.gen, budget: c.budget, ...(c.requires ? { require: c.requires } : {}), ...(c.allow ? { allow: c.allow } : {}) } };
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
  /** A classic (slot-based) build. Leaves modular mode. */
  setBlueprint(blueprint: Blueprint) { this.set({ blueprint, graph: null, started: true, run: null, stress: null, errors: [] }); }
  /** A modular build. The simulation's blueprint is derived from it; while it is not a valid robot the old blueprint stays and launching is blocked. */
  setGraph(graph: RobotGraph) {
    const bp0 = graphToBlueprint(graph, this.state.blueprint.program, this.state.blueprint.scoutProgram);
    const bp = bp0 && keepController(bp0, this.state.blueprint);
    this.set({ graph, blueprint: bp ?? this.state.blueprint, started: true, run: null, stress: null, errors: [] });
  }
  /** Flashes the current program onto the robot, like uploading a sketch to a board. */
  upload() { this.set((s) => ({ uploaded: programFingerprint(s.blueprint), started: true })); }
  /** Why the current build cannot launch, or an empty list. A robot with no uploaded program does nothing, so that counts. */
  buildProblems(): string[] {
    const out = this.state.graph ? graphErrors(this.state.graph) : [];
    if (this.state.uploaded === null) out.push(UPLOAD_MISSING);
    else if (this.state.uploaded !== programFingerprint(this.state.blueprint)) out.push(UPLOAD_STALE);
    return out;
  }
  setChallenge(challengeId: string) { this.set((s) => ({ challengeId, run: null, stress: null, errors: [], started: true, blind: getChallenge(challengeId)?.blind ? true : s.blind })); }

  saveToLibrary(name: string) {
    const entry: SavedBlueprint = { id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`, name: name.trim() || "Untitled robot", text: serializeEnvelope(this.state.blueprint), savedAt: Date.now() };
    this.set({ library: [entry, ...this.state.library].slice(0, 40) });
  }
  loadFromLibrary(id: string): boolean {
    const e = this.state.library.find((x) => x.id === id);
    if (!e) return false;
    const p = parseEnvelope(e.text);
    if (!p.ok) return false;
    this.setBlueprint(p.blueprint);
    return true;
  }
  /** Records a passed trial. A better result for the same trial replaces the old certificate. */
  award(earned: Omit<Certificate, "at">) {
    const c: Certificate = { ...earned, at: Date.now() };
    const rest = this.state.certificates.filter((x) => x.trialId !== c.trialId || x.wins > c.wins);
    const keep = this.state.certificates.find((x) => x.trialId === c.trialId && x.wins > c.wins);
    this.set({ certificates: keep ? rest : [c, ...rest] });
  }
  /** Keeps a player-made challenge on this device. Saving the same name again replaces it. */
  saveCustom(id: string, name: string) {
    if (!getChallenge(id)) return;
    const rest = this.state.customs.filter((x) => x.name !== name && x.id !== id);
    this.set({ customs: [{ id, name, savedAt: Date.now() }, ...rest].slice(0, 40) });
  }
  removeCustom(id: string) { this.set({ customs: this.state.customs.filter((x) => x.id !== id) }); }
  removeFromLibrary(id: string) { this.set({ library: this.state.library.filter((x) => x.id !== id) }); }

  /** Restores a saved session. Never throws: broken or missing data simply leaves the defaults. */
  load() {
    if (!this.storage) return;
    const patch: Partial<Session> = {};
    try {
      const raw = this.storage.getItem(BLUEPRINT_KEY);
      if (raw) { const p = parseEnvelope(raw); if (p.ok) { patch.blueprint = p.blueprint; patch.started = true; } }
    } catch { /* storage unavailable */ }
    try {
      const raw = this.storage.getItem(SESSION_KEY);
      if (raw) {
        const j = JSON.parse(raw) as Partial<{ challengeId: string; quality: string; camera: string; library: SavedBlueprint[]; started: boolean; graph: string; blind: boolean; certificates: Certificate[]; customs: SavedChallenge[]; uploaded: string }>;
        if (typeof j.challengeId === "string" && getChallenge(j.challengeId)) patch.challengeId = j.challengeId;
        if (isQuality(j.quality)) patch.quality = j.quality;
        if (j.camera === "follow" || j.camera === "orbit" || j.camera === "top" || j.camera === "iso") patch.camera = j.camera;
        if (Array.isArray(j.library)) patch.library = j.library.filter((e) => e && typeof e.id === "string" && typeof e.text === "string" && typeof e.name === "string").slice(0, 40);
        if (j.started) patch.started = true;
        if (j.blind === true) patch.blind = true;
        if (typeof j.uploaded === "string") patch.uploaded = j.uploaded;
        if (Array.isArray(j.customs)) patch.customs = j.customs.filter((c) => c && typeof c.id === "string" && typeof c.name === "string" && typeof c.savedAt === "number" && !!getChallenge(c.id)).slice(0, 40);
        if (Array.isArray(j.certificates)) patch.certificates = j.certificates.filter((c) => c && typeof c.trialId === "string" && typeof c.wins === "number" && typeof c.of === "number" && typeof c.at === "number" && typeof c.fingerprint === "string").slice(0, 20);
        if (typeof j.graph === "string" && j.graph) { const g = parseGraph(j.graph); if (g.ok) { patch.graph = g.graph; const cur = patch.blueprint ?? this.state.blueprint; const b = graphToBlueprint(g.graph, cur.program, cur.scoutProgram); if (b) patch.blueprint = keepController(b, cur); } }
      }
    } catch { /* corrupt data: ignore */ }
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(BLUEPRINT_KEY, serializeEnvelope(this.state.blueprint));
      const { challengeId, quality, camera, library, started, graph, blind, certificates, customs, uploaded } = this.state;
      this.storage.setItem(SESSION_KEY, JSON.stringify({ challengeId, quality, camera, library, started, blind, certificates, customs, uploaded, graph: graph ? serializeGraph(graph) : "" }));
    } catch { /* storage full or blocked */ }
  }
}
