/**
 * Arduino-style C++ controller front end. This is a documented SUBSET of C++ translated to RoboScript, which then
 * runs in the existing sandboxed, metered interpreter. It is not a C++ compiler and does not claim to be:
 * everything outside the subset is refused with a line-specific message rather than quietly misbehaving.
 *
 * Supported: #include <RoboScript.h>; global int/float/bool variables and fixed-size arrays (kept between loop()
 * calls, like real globals); component objects bound by id (Motor, DistanceSensor, GoalSensor, Gripper, Gyro);
 * setup() (runs once) and loop() (every tick); helper functions; if / else if / else; bounded for loops with
 * literal bounds; + - * / % comparisons && || !; min max abs sqrt sin cos atan2 floor round constrain; millis().
 * Not supported (and reported): while, do, switch, pointers, classes, strings, Serial, delay(), ternary, bit
 * operations, casts other than (float), recursion, new/delete.
 * Differences from real Arduino to know about: every number is a floating-point number here (int division does not
 * truncate); millis() is simulated time, not wall-clock time.
 */
import type { Blueprint } from "../../robotics/parts";

export interface CppError { line: number; message: string }
export interface Binding { cls: string; id: string; name: string; line: number }
export type CppResult = { ok: true; source: string; lineMap: number[]; bindings: Binding[]; warnings: string[] } | { ok: false; errors: CppError[] };

type Tok = { t: "id" | "num" | "str" | "op"; v: string; line: number };
class Fail extends Error { constructor(public line: number, msg: string) { super(msg); } }

const OPS = ["<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "++", "--", "<<", ">>", "->", "::"];
function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, line = 1;
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); const end = e === -1 ? src.length : e + 2; line += (src.slice(i, end).match(/\n/g) ?? []).length; i = end; continue; }
    if (c === "#") { let j = i; while (j < src.length && src[j] !== "\n") j++; out.push({ t: "op", v: "#" + src.slice(i + 1, j).trim(), line }); i = j; continue; }
    if (c === '"') { let j = i + 1; while (j < src.length && src[j] !== '"' && src[j] !== "\n") j++; if (src[j] !== '"') throw new Fail(line, "Unterminated string."); out.push({ t: "str", v: src.slice(i + 1, j), line }); i = j + 1; continue; }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFuUlL]*/.exec(src.slice(i));
    if (num && /[\d.]/.test(c)) { out.push({ t: "num", v: num[0].replace(/[fFuUlL]+$/, ""), line }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (id) { out.push({ t: "id", v: id[0], line }); i += id[0].length; continue; }
    const two = OPS.find((o) => src.startsWith(o, i));
    if (two) { out.push({ t: "op", v: two, line }); i += two.length; continue; }
    out.push({ t: "op", v: c, line }); i++;
  }
  return out;
}

const TYPES = new Set(["int", "long", "float", "double", "bool", "boolean", "byte", "short"]);
const REFUSED: Record<string, string> = {
  while: "while loops are not available; use a bounded for loop with literal bounds, or let loop() itself repeat.",
  do: "do/while loops are not available.", switch: "switch is not available; use if / else if.", goto: "goto is not available.",
  class: "Classes are not available in this subset.", struct: "Structs are not available in this subset.", enum: "Enums are not available in this subset.",
  new: "Dynamic memory is not available.", delete: "Dynamic memory is not available.", String: "Strings are not available.", char: "char and strings are not available.",
  delay: "delay() blocks the controller. Use millis() and a state variable instead; loop() already runs every tick.", delayMicroseconds: "delayMicroseconds() blocks the controller; use micros() state instead.",
  Serial: "Serial output is not available yet.", pinMode: "pinMode/digitalWrite/analogRead need a hardware backend; use the component objects instead.", digitalWrite: "pinMode/digitalWrite need a hardware backend; use the component objects instead.",
  digitalRead: "digitalRead needs a hardware backend; use the component objects instead.", analogRead: "analogRead needs a hardware backend; use the component objects instead.", analogWrite: "analogWrite needs a hardware backend; use Motor.setSpeed().",
  random: "random() is not available: runs must be repeatable.", pow: "pow() is not available; multiply instead.", unsigned: "unsigned types are not available; use int or float.",
};
const MATH: Record<string, string> = { min: "min", max: "max", abs: "abs", fabs: "abs", sqrt: "sqrt", sin: "sin", cos: "cos", atan2: "atan2", floor: "floor", round: "round", constrain: "clamp" };
const CONST: Record<string, string> = { PI: "PI", M_PI: "PI", true: "1", false: "0", HIGH: "1", LOW: "0" };

/** Which component ids a blueprint provides, and the class each may be bound with. */
export function componentIds(bp: Blueprint): Record<string, string> {
  const m: Record<string, string> = { left_motor: "Motor", right_motor: "Motor" };
  for (const s of bp.sensors) m[s] = s === "ranger_front" || s === "ranger_sides" ? "DistanceSensor" : s === "beacon" ? "GoalSensor" : s === "gyro" ? "Gyro" : "Sensor";
  if (bp.extras.includes("grabber")) m.grabber = "Gripper";
  return m;
}

export function translateCpp(src: string, bp: Blueprint): CppResult {
  try { return run(src, bp); } catch (e) { if (e instanceof Fail) return { ok: false, errors: [{ line: e.line, message: e.message }] }; throw e; }
}

function run(src: string, bp: Blueprint): CppResult {
  const toks = lex(src);
  let p = 0;
  const errors: CppError[] = [], warnings: string[] = [];
  const have = componentIds(bp);
  const globals = new Map<string, "scalar" | { arr: number }>(), binds = new Map<string, Binding>(), funcs = new Set<string>();
  const out: { text: string; line: number }[] = [];
  const emit = (text: string, line: number) => out.push({ text, line });
  const peek = (o = 0) => toks[p + o];
  const last = () => toks[Math.min(p, toks.length - 1)]?.line ?? 1;
  const fail = (m: string, line = peek()?.line ?? last()): never => { throw new Fail(line, m); };
  const isOp = (v: string, o = 0) => peek(o)?.t === "op" && peek(o).v === v;
  const expect = (v: string) => { if (!isOp(v)) fail(`Expected "${v}"${peek() ? ` but found "${peek().v}"` : " at the end of the file"}.`); return toks[p++]; };
  const ident = () => { const t = peek(); if (!t || t.t !== "id") fail("Expected a name."); return toks[p++].v; };
  const guard = (t: Tok) => { if (t.t === "id" && REFUSED[t.v]) fail(`${t.v}: ${REFUSED[t.v]}`, t.line); };
  let locals: Set<string>[] = [];
  const isLocal = (n: string) => locals.some((s) => s.has(n));
  const ref = (n: string) => (!isLocal(n) && globals.get(n) === "scalar" ? `mem.${n}` : n);

  // ---- expressions: translated token by token ----
  const method = (v: string, m: string, args: string[], line: number): string => {
    const b = binds.get(v); if (!b) return fail(`"${v}" is not a component. Declare it first, e.g. DistanceSensor front("ranger_front");`, line);
    const bad = () => fail(`${b.cls} has no method ${m}() (component "${b.id}").`, line);
    const argc = (n: number) => { if (args.length !== n) fail(`${m}() takes ${n} argument${n === 1 ? "" : "s"}.`, line); };
    if (b.cls === "DistanceSensor") {
      const key = (n: string) => `sense.${n}`;
      if (b.id === "ranger_front") { if (m === "readCM") { argc(0); return `(${key("front")} * 100)`; } if (m === "readMeters") { argc(0); return key("front"); } return bad(); }
      if (m === "readLeftCM") { argc(0); return `(${key("left")} * 100)`; } if (m === "readRightCM") { argc(0); return `(${key("right")} * 100)`; } if (m === "readLeftMeters") return key("left"); if (m === "readRightMeters") return key("right"); return bad();
    }
    if (b.cls === "GoalSensor") { if (m === "bearing") return "sense.goal_bearing"; if (m === "distance") return "sense.goal_dist"; if (m === "stage") return "sense.goal_stage"; return bad(); }
    if (b.cls === "Gyro") { if (m === "heading") return "sense.heading"; return bad(); }
    return bad();
  };
  const expr = (stop: Set<string>): string => {
    const parts: string[] = [];
    let depth = 0;
    for (;;) {
      const t = peek();
      if (!t) fail("Unexpected end of file inside an expression.");
      if (t.t === "op" && depth === 0 && stop.has(t.v)) break;
      guard(t);
      if (t.t === "op") {
        if (t.v === "(") {
          // (float) cast is dropped; other casts are refused.
          if (peek(1)?.t === "id" && TYPES.has(peek(1).v) && isOp(")", 2)) { if (peek(1).v !== "float" && peek(1).v !== "double") fail(`Cast (${peek(1).v}) is not available; use floor() or round().`, t.line); p += 3; continue; }
          depth++;
        } else if (t.v === ")") { depth--; if (depth < 0) break; }
        else if (t.v === "?" || t.v === ":") fail("The ternary operator is not available; use if / else.", t.line);
        else if (["&", "|", "^", "~", "<<", ">>"].includes(t.v)) fail(`Bit operation "${t.v}" is not available.`, t.line);
        else if (["=", "+=", "-=", "*=", "/=", "++", "--"].includes(t.v)) fail("Assignments are statements here, not parts of an expression.", t.line);
        else if (t.v.startsWith("#") || t.v === "{" || t.v === "}" || t.v === ";" ) fail(`Unexpected "${t.v}" in an expression.`, t.line);
        parts.push(t.v === "&&" || t.v === "||" ? ` ${t.v} ` : t.v); p++; continue;
      }
      if (t.t === "num") { parts.push(t.v); p++; continue; }
      if (t.t === "str") fail("Strings are not available.", t.line);
      // identifiers
      p++;
      if (isOp(".")) {
        p++; const m = ident(); expect("(");
        const args: string[] = [];
        if (!isOp(")")) { for (;;) { args.push(expr(new Set([",", ")"]))); if (isOp(",")) { p++; continue; } break; } }
        expect(")"); parts.push(method(t.v, m, args, t.line)); continue;
      }
      if (t.v === "millis" && isOp("(")) { p++; expect(")"); parts.push("(sense.t * 1000)"); continue; }
      if (t.v === "micros" && isOp("(")) { p++; expect(")"); parts.push("(sense.t * 1000000)"); continue; }
      if (CONST[t.v] !== undefined && !isLocal(t.v)) { parts.push(CONST[t.v]); continue; }
      if (isOp("(")) {
        const name = MATH[t.v] ?? (funcs.has(t.v) ? t.v : null);
        if (!name) fail(`Unknown function "${t.v}".`, t.line);
        parts.push(name); continue;
      }
      if (globals.has(t.v) || isLocal(t.v)) { parts.push(isOp("[") ? t.v : ref(t.v)); continue; }
      if (have[t.v] !== undefined || /^[A-Z]/.test(t.v)) fail(`Unknown name "${t.v}".`, t.line);
      fail(`"${t.v}" is not declared.`, t.line);
    }
    return parts.join(" ").replace(/\s+/g, " ").replace(/ ?\( ?/g, "(").replace(/ ?\) ?/g, ")").replace(/ ?\[ ?/g, "[").replace(/ ?\] ?/g, "]").replace(/ ?, ?/g, ", ").replace(/ \(/g, "(").trim();
  };
  // Sense reads inside expressions use the `sense.` prefix already; method() returned them directly.

  // ---- statements ----
  const assignable = (name: string, line: number): string => {
    if (!isLocal(name) && !globals.has(name)) fail(`"${name}" is not declared.`, line);
    const g = !isLocal(name) ? globals.get(name) : "scalar";
    if (typeof g === "object") { expect("["); const i = expr(new Set(["]"])); expect("]"); return `${name}[${i}]`; }
    return ref(name);
  };
  const block = (): void => {
    expect("{"); locals.push(new Set());
    while (!isOp("}")) { if (!peek()) fail("Missing closing brace."); statement(); }
    expect("}"); locals.pop();
  };
  const body = () => { if (isOp("{")) block(); else { locals.push(new Set()); statement(); locals.pop(); } };
  const ifStmt = (line: number): void => {
    expect("("); const c = expr(new Set([")"])); expect(")"); emit(`if (${c}) {`, line); body();
    if (peek()?.v === "else") {
      p++; emit("} else {", line);
      if (peek()?.v === "if") { const l = peek().line; p++; ifStmt(l); } else body();
    }
    emit("}", line);
  };
  const statement = (): void => {
    const t = peek(); guard(t);
    if (isOp(";")) { p++; return; }
    if (t.t === "id" && TYPES.has(t.v) || (t.t === "id" && t.v === "const" && TYPES.has(peek(1)?.v))) {
      if (t.v === "const") p++;
      p++; const name = ident();
      if (isOp("[")) fail("Local arrays are not available; declare the array at the top of the file.", t.line);
      locals[locals.length - 1].add(name);
      if (isOp("=")) { p++; emit(`let ${name} = ${expr(new Set([";"]))};`, t.line); } else emit(`let ${name} = 0;`, t.line);
      expect(";"); return;
    }
    if (t.t === "id" && t.v === "if") { p++; ifStmt(t.line); return; }
    if (t.t === "id" && t.v === "for") {
      p++; expect("("); if (!(peek()?.t === "id" && TYPES.has(peek().v))) fail("A for loop must declare its counter: for (int i = 0; i < 8; i++).", t.line);
      p++; const v = ident(); expect("="); const a = peek(); if (a.t !== "num" || !/^\d+$/.test(a.v)) fail("for loop bounds must be whole numbers written out (for (int i = 0; i < 8; i++)).", a.line); p++; expect(";");
      if (ident() !== v) fail(`The loop condition must test ${v}.`, t.line);
      const cmp = peek().v; if (cmp !== "<" && cmp !== "<=") fail("The loop condition must be < or <= a whole number.", t.line); p++;
      const b = peek(); if (b.t !== "num" || !/^\d+$/.test(b.v)) fail("for loop bounds must be whole numbers written out.", b.line); p++; expect(";");
      const v2 = ident(); if (v2 !== v || !(isOp("++") )) fail(`The loop must step with ${v}++.`, t.line); p++; expect(")");
      emit(`for ${v} in ${a.v}..${Number(b.v) + (cmp === "<=" ? 1 : 0)} {`, t.line);
      locals.push(new Set([v])); body(); locals.pop(); emit("}", t.line); return;
    }
    if (t.t === "id" && t.v === "return") { p++; if (isOp(";")) { p++; emit("return 0;", t.line); return; } emit(`return ${expr(new Set([";"]))};`, t.line); expect(";"); return; }
    if (isOp("{")) { block(); return; }
    // component method call or function call or assignment
    if (t.t === "id") {
      if (isOp(".", 1)) {
        const v = ident(); p++; const m = ident(); expect("(");
        const args: string[] = []; if (!isOp(")")) { for (;;) { args.push(expr(new Set([",", ")"]))); if (isOp(",")) { p++; continue; } break; } }
        expect(")"); expect(";");
        const b = binds.get(v); if (!b) fail(`"${v}" is not a component.`, t.line);
        if (b!.cls === "Motor") {
          const cell = b!.id === "left_motor" ? "mem.__l" : "mem.__r";
          if (m === "setSpeed" && args.length === 1) emit(`${cell} = ${args[0]};`, t.line);
          else if (m === "stop" && args.length === 0) emit(`${cell} = 0;`, t.line);
          else fail(`Motor has no method ${m}() with ${args.length} argument(s). Use setSpeed(x) or stop().`, t.line);
        } else if (b!.cls === "Gripper") {
          if (m === "close" && !args.length) emit("grab();", t.line); else if (m === "open" && !args.length) emit("release();", t.line); else fail(`Gripper has no method ${m}(). Use close() or open().`, t.line);
        } else fail(`${b!.cls} "${v}" has no command ${m}(); it only reads.`, t.line);
        return;
      }
      if (isOp("(", 1)) {
        const f = ident(); if (!funcs.has(f)) fail(`Unknown function "${f}".`, t.line); p++;
        const args: string[] = []; if (!isOp(")")) { for (;;) { args.push(expr(new Set([",", ")"]))); if (isOp(",")) { p++; continue; } break; } }
        expect(")"); expect(";"); emit(`${f}(${args.join(", ")});`, t.line); return;
      }
      const name = ident(); const target = assignable(name, t.line);
      const op = peek()?.v;
      if (op === "++" || op === "--") { p++; expect(";"); emit(`${target} = ${target} ${op === "++" ? "+" : "-"} 1;`, t.line); return; }
      if (op === "=") { p++; emit(`${target} = ${expr(new Set([";"]))};`, t.line); expect(";"); return; }
      if (op && ["+=", "-=", "*=", "/="].includes(op)) { p++; emit(`${target} = ${target} ${op[0]} (${expr(new Set([";"]))});`, t.line); expect(";"); return; }
      fail(`Unexpected "${op ?? "end of file"}" after "${name}".`, t.line);
    }
    fail(`Unexpected "${t.v}".`, t.line);
  };

  // ---- top level ----
  const inits: { text: string; line: number }[] = [];
  let setupBody: { text: string; line: number }[] | null = null, loopBody: { text: string; line: number }[] | null = null;
  const fnOut: { text: string; line: number }[] = [], arrOut: { text: string; line: number }[] = [];
  while (p < toks.length) {
    const t = peek();
    if (t.t === "op" && t.v.startsWith("#")) {
      if (!/^#\s*include\s*<RoboScript\.h>$/.test(t.v)) fail(`Only #include <RoboScript.h> is available (found "${t.v}").`, t.line);
      p++; continue;
    }
    guard(t);
    const ret = t.t === "id" ? t.v : "";
    if (t.t === "id" && (ret === "void" || TYPES.has(ret)) && peek(1)?.t === "id" && isOp("(", 2)) {
      p++; const name = ident(); p++;
      const params: string[] = [];
      if (!isOp(")")) for (;;) { const ty = ident(); if (!TYPES.has(ty)) fail(`Parameter type "${ty}" is not available.`, t.line); params.push(ident()); if (isOp(",")) { p++; continue; } break; }
      expect(")");
      if (name === "setup" || name === "loop") {
        if (ret !== "void" || params.length) fail(`${name}() must be declared void ${name}().`, t.line);
        const saved = out.splice(0); locals = [new Set()]; block(); const mine = out.splice(0); out.push(...saved);
        if (name === "setup") setupBody = mine; else loopBody = mine;
      } else {
        if (funcs.has(name)) fail(`Function "${name}" is defined twice.`, t.line);
        funcs.add(name);
        const saved = out.splice(0); locals = [new Set(params)]; emit(`function ${name}(${params.join(", ")}) {`, t.line); block(); emit("}", t.line); fnOut.push(...out.splice(0)); out.push(...saved);
      }
      continue;
    }
    if (t.t === "id" && TYPES.has(ret)) { // global
      p++; const name = ident();
      if (globals.has(name)) fail(`"${name}" is declared twice.`, t.line);
      if (isOp("[")) { p++; const n = peek(); if (n.t !== "num" || !/^\d+$/.test(n.v)) fail("Array size must be a whole number written out.", n.line); p++; expect("]"); expect(";"); globals.set(name, { arr: Number(n.v) }); arrOut.push({ text: `array ${name}[${n.v}];`, line: t.line }); continue; }
      globals.set(name, "scalar");
      if (isOp("=")) { p++; locals = []; inits.push({ text: `mem.${name} = ${expr(new Set([";"]))};`, line: t.line }); }
      expect(";"); continue;
    }
    if (t.t === "id" && /^[A-Z]/.test(ret) && peek(1)?.t === "id" && isOp("(", 2)) {
      p++; const name = ident(); p++; const s = peek(); if (s?.t !== "str") fail(`${ret} needs the component id as a string, e.g. ${ret} ${name}("ranger_front");`, t.line); p++; expect(")"); expect(";");
      const cls = have[s.v];
      if (!["Motor", "DistanceSensor", "GoalSensor", "Gripper", "Gyro"].includes(ret)) fail(`Unknown component type "${ret}". Available: Motor, DistanceSensor, GoalSensor, Gripper, Gyro.`, t.line);
      if (cls === undefined) fail(`Component "${s.v}" is not installed on this robot. Installed: ${Object.keys(have).join(", ")}.`, s.line);
      if (cls !== ret) fail(`Component "${s.v}" is a ${cls}, not a ${ret}.`, s.line);
      if (binds.has(name) || globals.has(name)) fail(`"${name}" is declared twice.`, t.line);
      binds.set(name, { cls: ret, id: s.v, name, line: t.line }); continue;
    }
    fail(`Unexpected "${t.v}" at the top level.`, t.line);
  }
  if (!loopBody) fail("No loop() function. A controller needs void loop() { ... }.", 1);
  if (src.includes("int ") && /\//.test(src.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ""))) warnings.push("All numbers are floating point here: dividing two ints does not truncate as it does on a real Arduino.");

  const lines: { text: string; line: number }[] = [...arrOut, ...fnOut];
  lines.push({ text: "if (mem.__init == 0) {", line: 1 }, { text: "mem.__init = 1;", line: 1 }, ...inits, ...((setupBody as typeof out | null) ?? []), { text: "}", line: 1 }, ...(loopBody as unknown as typeof out), { text: "drive(mem.__l, mem.__r);", line: 1 });
  void errors;
  return { ok: true, source: lines.map((l) => l.text).join("\n"), lineMap: lines.map((l) => l.line), bindings: [...binds.values()], warnings };
}

/** Map RoboScript errors from the translated program back to C++ lines. */
export function mapLine(lineMap: number[], roboLine: number): number { return lineMap[Math.max(0, roboLine - 1)] ?? 1; }

/** A starter that fits the basic computer's cycle budget (every statement costs cycles; see the language reference). */
export const STARTER_CPP = `#include <RoboScript.h>

Motor left("left_motor");
Motor right("right_motor");
DistanceSensor front("ranger_front");
GoalSensor goal("beacon");

void loop() {
  float turn = goal.bearing() * 1.5;
  if (front.readCM() < 300) {
    turn = 1;
  }
  left.setSpeed(0.8 + turn);
  right.setSpeed(0.8 - turn);
}
`;
