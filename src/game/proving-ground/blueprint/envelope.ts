/**
 * RoboScript blueprint envelope, version 2: one copy-and-paste artifact with a declarative BUILD section (what the
 * robot is) and separate CONTROLLER sections (how it behaves). It wraps the existing blueprint model, so the
 * workshop, the build text and the controllers all describe one authoritative Blueprint.
 *
 *   roboscript_version: 2
 *   name: Pathfinder
 *   target: simulation
 *   build:
 *     chassis: light
 *     ...
 *   controller main:
 *     language: roboscript
 *     source: |
 *       drive(0.5, 0.5);
 *   controller scout:
 *     ...
 *
 * Version 1 (the original "chassis: ... program:" text) is still accepted. It is migrated by wrapping, never by
 * rewriting the user's source: the controller text is carried through byte for byte.
 */
import { parseBlueprint, serialize, type Blueprint, type ParseResult } from "../../robotics/parts";
import { translateCpp, mapLine } from "../controller/cpp";

export const ENVELOPE_VERSION = 2;
/**
 * "arduino-cpp" is the documented Arduino-style C++ subset (controller/cpp.ts), translated to RoboScript to run.
 * "arduino-uno" is a real Arduino sketch run on a simulated Uno R3 wired to the robot (proving-ground/arduino).
 */
export const CONTROLLER_LANGUAGES = ["roboscript", "arduino-cpp", "arduino-uno"] as const;
export const PLANNED_LANGUAGES: readonly string[] = [];

export interface EnvelopeMeta { version: number; name: string; target: string; migratedFrom?: 1 }
export type EnvelopeResult = { ok: true; blueprint: Blueprint; meta: EnvelopeMeta; warnings: string[] } | { ok: false; errors: string[] };

const indent = (s: string, n: number) => s.split("\n").map((l) => (l ? " ".repeat(n) + l : l)).join("\n");

export function serializeEnvelope(bp: Blueprint, meta: Partial<EnvelopeMeta> = {}): string {
  const legacy = serialize({ ...bp, scoutProgram: undefined }).split("\n");
  const at = legacy.findIndex((l) => /^program:\s*$/.test(l));
  const build = legacy.slice(0, at).filter((l) => l.trim());
  const out = [`roboscript_version: ${ENVELOPE_VERSION}`, `name: ${(meta.name ?? "Unnamed robot").replace(/\n/g, " ")}`, `target: ${meta.target ?? "simulation"}`, "build:", ...build.map((l) => "  " + l)];
  if (bp.arduino !== undefined) out.push("controller main:", "  language: arduino-uno", "  source: |", indent(bp.arduino.trimEnd(), 4));
  else if (bp.cpp !== undefined) out.push("controller main:", "  language: arduino-cpp", "  source: |", indent(bp.cpp.trimEnd(), 4));
  else out.push("controller main:", "  language: roboscript", "  source: |", indent(bp.program.trimEnd(), 4));
  if (bp.scoutProgram?.trim()) out.push("controller scout:", "  language: roboscript", "  source: |", indent(bp.scoutProgram.trimEnd(), 4));
  return out.join("\n") + "\n";
}

const lead = (l: string) => l.length - l.trimStart().length;

export function parseEnvelope(text: string): EnvelopeResult {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => !/^\s*```/.test(l));
  const hdr = lines.find((l) => /^\s*roboscript_version\s*:/i.test(l));
  if (!hdr) {
    const r: ParseResult = parseBlueprint(text);
    if (!r.ok) return r;
    return { ok: true, blueprint: r.blueprint, meta: { version: 1, name: "Unnamed robot", target: "simulation", migratedFrom: 1 }, warnings: ["Version 1 blueprint: read as-is. Re-export to get the version 2 format; your source is not changed."] };
  }
  const ver = Number.parseFloat(hdr.split(":")[1]);
  if (!(ver >= 2 && ver < 3)) return { ok: false, errors: [`Unsupported roboscript_version "${hdr.split(":")[1].trim()}". This game reads version 2.`] };

  const errors: string[] = [], warnings: string[] = [];
  const meta: EnvelopeMeta = { version: 2, name: "Unnamed robot", target: "simulation" };
  const build: string[] = [];
  const controllers = new Map<string, { language: string; source: string[] }>();
  let section: "top" | "build" | { id: string } = "top";
  let inSource = false, srcIndent = -1;
  for (const raw of lines) {
    if (!raw.trim() && !inSource) continue;
    if (inSource) {
      const src = controllers.get((section as { id: string }).id)!.source;
      if (!raw.trim()) { src.push(""); continue; }
      if (srcIndent < 0) srcIndent = lead(raw);
      if (lead(raw) >= srcIndent && srcIndent > 2) { src.push(raw.slice(srcIndent)); continue; }
      inSource = false;
    }
    const t = raw.trim();
    if (t.startsWith("#") || t.startsWith("//")) continue;
    if (lead(raw) === 0) {
      let m: RegExpExecArray | null;
      if ((m = /^controller\s+([a-z_][a-z0-9_]*)\s*:\s*$/i.exec(t))) { const id = m[1].toLowerCase(); if (controllers.has(id)) errors.push(`Controller "${id}" is defined twice.`); controllers.set(id, { language: "roboscript", source: [] }); section = { id }; continue; }
      if (/^build\s*:\s*$/i.test(t)) { section = "build"; continue; }
      if ((m = /^([a-z_]+)\s*:\s*(.*)$/i.exec(t))) {
        const k = m[1].toLowerCase();
        if (k === "name") meta.name = m[2].trim() || meta.name; else if (k === "target") meta.target = m[2].trim().toLowerCase(); else if (k !== "roboscript_version") errors.push(`Unknown top-level setting "${k}".`);
        section = "top"; continue;
      }
      errors.push(`Could not read the line: "${t}"`); continue;
    }
    if (section === "build") { build.push(t); continue; }
    if (typeof section === "object") {
      const c = controllers.get(section.id)!;
      const m = /^([a-z_]+)\s*:\s*(\|)?\s*(.*)$/i.exec(t);
      if (!m) { errors.push(`Controller "${section.id}": could not read "${t}".`); continue; }
      if (m[1].toLowerCase() === "language") c.language = m[3].trim().toLowerCase();
      else if (m[1].toLowerCase() === "source") { if (m[2]) { inSource = true; srcIndent = -1; } else c.source.push(m[3]); }
      else errors.push(`Controller "${section.id}": unknown setting "${m[1]}".`);
      continue;
    }
    errors.push(`Unexpected indented line: "${t}"`);
  }
  return finish(text, build, controllers, meta, errors, warnings);
}

function finish(text: string, build: string[], controllers: Map<string, { language: string; source: string[] }>, meta: EnvelopeMeta, errors: string[], warnings: string[]): EnvelopeResult {
  void text;
  if (!controllers.has("main")) errors.push('No "controller main:" section. A robot needs a main controller.');
  for (const [id, c] of controllers) {
    if ((PLANNED_LANGUAGES as readonly string[]).includes(c.language)) errors.push(`Controller "${id}" uses language "${c.language}", which is planned but not executable yet. Use language: roboscript.`);
    else if (!(CONTROLLER_LANGUAGES as readonly string[]).includes(c.language)) errors.push(`Controller "${id}": unknown language "${c.language}".`);
  }
  for (const id of controllers.keys()) if (id !== "main" && id !== "scout") errors.push(`Controller "${id}" has no matching hardware. Supported controllers: main, scout.`);
  if (meta.target !== "simulation") errors.push(`Target "${meta.target}" is not available yet; only "simulation" runs today.`);
  if (errors.length) return { ok: false, errors };
  const main = controllers.get("main")!, scout = controllers.get("scout");
  if (scout && scout.language !== "roboscript") return { ok: false, errors: ['The scout controller must use language: roboscript (C++ for the scout is not available yet).'] };
  if (main.language === "arduino-uno") {
    const base = parseBlueprint([...build, "program:", "drive(0, 0);"].join("\n"));
    if (!base.ok) return base;
    const bp: Blueprint = { ...base.blueprint, arduino: main.source.join("\n").replace(/\s+$/, "") + "\n" };
    if (scout) { const sp = parseBlueprint(["chassis: light", "drive: wheels", "motor: small", "battery: small", "cpu: basic", "program:", ...scout.source].join("\n")); if (sp.ok) bp.scoutProgram = sp.blueprint.program; }
    return { ok: true, blueprint: bp, meta, warnings };
  }
  if (main.language === "arduino-cpp") {
    const base = parseBlueprint([...build, "program:", "drive(0, 0);"].join("\n"));
    if (!base.ok) return base;
    const cppSrc = main.source.join("\n").replace(/\s+$/, "");
    const tr = translateCpp(cppSrc, base.blueprint);
    if (!tr.ok) return { ok: false, errors: tr.errors.map((e) => `Controller main, line ${e.line}: ${e.message}`) };
    void mapLine;
    const bp: Blueprint = { ...base.blueprint, cpp: cppSrc, program: tr.source };
    if (scout) { const sp = parseBlueprint(["chassis: light", "drive: wheels", "motor: small", "battery: small", "cpu: basic", "program:", ...scout.source].join("\n")); if (sp.ok) bp.scoutProgram = sp.blueprint.program; }
    return { ok: true, blueprint: bp, meta, warnings: [...warnings, ...tr.warnings] };
  }
  const legacy = [...build, "program:", ...main.source, ...(scout ? ["", "scout program:", ...scout.source] : [])].join("\n");
  const r = parseBlueprint(legacy);
  if (!r.ok) return r;
  return { ok: true, blueprint: r.blueprint, meta, warnings };
}
