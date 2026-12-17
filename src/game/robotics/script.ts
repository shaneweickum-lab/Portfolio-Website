/**
 * RobotScript: a tiny, sandboxed language for robot programs.
 * No loops, no functions of your own, no access to anything but the sensors you fitted.
 * The whole program runs once per tick, so every run is guaranteed to finish.
 */
import { CONSTANTS } from "./parts";

const RESERVED = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__"]);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

type Expr =
  | { k: "num"; v: number }
  | { k: "var"; name: string; line: number }
  | { k: "sense"; name: string; line: number }
  | { k: "mem"; name: string }
  | { k: "un"; op: string; a: Expr }
  | { k: "bin"; op: string; a: Expr; b: Expr }
  | { k: "call"; name: string; args: Expr[]; line: number };

type Stmt =
  | { k: "let"; name: string; e: Expr }
  | { k: "set"; name: string; e: Expr; line: number }
  | { k: "setmem"; name: string; e: Expr }
  | { k: "if"; c: Expr; then: Stmt[]; else: Stmt[] }
  | { k: "call"; e: Expr };

export interface ScriptError { line: number; message: string }
export type Compiled = { ok: true; body: Stmt[] } | { ok: false; errors: ScriptError[] };

interface Tok { t: "num" | "id" | "op" | "eof"; v: string; line: number }

const FUNCS: Record<string, { arity: number; fn: (...a: number[]) => number }> = {
  min: { arity: 2, fn: Math.min },
  max: { arity: 2, fn: Math.max },
  abs: { arity: 1, fn: Math.abs },
  sin: { arity: 1, fn: Math.sin },
  cos: { arity: 1, fn: Math.cos },
  atan2: { arity: 2, fn: Math.atan2 },
  sqrt: { arity: 1, fn: (x) => Math.sqrt(Math.max(0, x)) },
  floor: { arity: 1, fn: Math.floor },
  round: { arity: 1, fn: Math.round },
  sign: { arity: 1, fn: Math.sign },
  clamp: { arity: 3, fn: (x, lo, hi) => Math.min(hi, Math.max(lo, x)) },
  wrap: { arity: 1, fn: (a) => Math.atan2(Math.sin(a), Math.cos(a)) },
};

class Fail extends Error {
  constructor(public line: number, msg: string) { super(msg); }
}

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let line = 1;
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; }
      i += 2;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      const text = src.slice(i, j);
      if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) throw new Fail(line, `Bad number "${text}".`);
      out.push({ t: "num", v: text, line });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      // Names that exist on every JavaScript object are not allowed: they must never reach a lookup table.
      if (RESERVED.has(word)) throw new Fail(line, `"${word}" is a reserved word and cannot be used as a name.`);
      out.push({ t: "id", v: word, line });
      i = j;
      continue;
    }
    if (c === ":") throw new Fail(line, 'Unexpected ":". If you pasted a whole blueprint (chassis:, motor: ...) into the program box, use "Load pasted blueprint" instead. The program box takes only the code after the "program:" line.');
    const two = src.slice(i, i + 2);
    if (["==", "!=", "<=", ">=", "&&", "||"].includes(two)) { out.push({ t: "op", v: two, line }); i += 2; continue; }
    if ("+-*/%<>=!(){},;.".includes(c)) { out.push({ t: "op", v: c, line }); i++; continue; }
    throw new Fail(line, `Unexpected character "${c}". RobotScript has no loops or strings; see the reference.`);
  }
  out.push({ t: "eof", v: "", line });
  return out;
}

const KEYWORDS = new Set(["let", "if", "else", "mem", "sense", "while", "for", "function", "return", "var", "const"]);

function parse(toks: Tok[]): Stmt[] {
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => toks[p].t === "op" && toks[p].v === v;
  const eat = (v: string) => {
    if (!isOp(v)) throw new Fail(peek().line, `Expected "${v}" but found "${peek().v || "end of program"}".`);
    p++;
  };

  function primary(): Expr {
    const t = peek();
    if (t.t === "num") { p++; return { k: "num", v: parseFloat(t.v) }; }
    if (isOp("(")) { p++; const e = expr(); eat(")"); return e; }
    if (t.t === "id") {
      p++;
      if (t.v === "sense" || t.v === "mem") {
        eat(".");
        const n = peek();
        if (n.t !== "id") throw new Fail(n.line, `Expected a name after "${t.v}.".`);
        p++;
        return t.v === "sense" ? { k: "sense", name: n.v, line: t.line } : { k: "mem", name: n.v };
      }
      if (isOp("(")) {
        p++;
        const args: Expr[] = [];
        if (!isOp(")")) {
          for (;;) { args.push(expr()); if (isOp(",")) { p++; continue; } break; }
        }
        eat(")");
        return { k: "call", name: t.v, args, line: t.line };
      }
      return { k: "var", name: t.v, line: t.line };
    }
    throw new Fail(t.line, `Unexpected "${t.v || "end of program"}" in an expression.`);
  }
  function unary(): Expr {
    if (isOp("-") || isOp("!")) { const op = peek().v; p++; return { k: "un", op, a: unary() }; }
    return primary();
  }
  const LEVELS = [["||"], ["&&"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"]];
  function level(i: number): Expr {
    if (i === LEVELS.length) return unary();
    let a = level(i + 1);
    while (peek().t === "op" && LEVELS[i].includes(peek().v)) {
      const op = peek().v; p++;
      a = { k: "bin", op, a, b: level(i + 1) };
    }
    return a;
  }
  function expr(): Expr { return level(0); }

  function block(): Stmt[] {
    eat("{");
    const out: Stmt[] = [];
    while (!isOp("}")) {
      if (peek().t === "eof") throw new Fail(peek().line, 'Missing a closing "}".');
      out.push(stmt());
    }
    eat("}");
    return out;
  }
  function stmt(): Stmt {
    const t = peek();
    if (t.t === "id" && (t.v === "while" || t.v === "for" || t.v === "function" || t.v === "return"))
      throw new Fail(t.line, `"${t.v}" is not allowed: the program runs once per tick, so there are no loops or functions.`);
    if (t.t === "id" && t.v === "let") {
      p++;
      const n = peek();
      if (n.t !== "id" || KEYWORDS.has(n.v)) throw new Fail(n.line, "Expected a variable name after let.");
      p++; eat("="); const e = expr(); if (isOp(";")) p++;
      return { k: "let", name: n.v, e };
    }
    if (t.t === "id" && t.v === "if") {
      p++; eat("("); const c = expr(); eat(")");
      const then = block();
      let els: Stmt[] = [];
      if (peek().t === "id" && peek().v === "else") {
        p++;
        els = peek().t === "id" && peek().v === "if" ? [stmt()] : block();
      }
      return { k: "if", c, then, else: els };
    }
    if (t.t === "id" && t.v === "mem") {
      p++; eat(".");
      const n = peek();
      if (n.t !== "id") throw new Fail(n.line, 'Expected a name after "mem.".');
      p++; eat("="); const e = expr(); if (isOp(";")) p++;
      return { k: "setmem", name: n.v, e };
    }
    if (t.t === "id" && toks[p + 1].t === "op" && toks[p + 1].v === "=") {
      p += 2; const e = expr(); if (isOp(";")) p++;
      return { k: "set", name: t.v, e, line: t.line };
    }
    const e = expr();
    if (e.k !== "call") throw new Fail(t.line, "A statement must be let, an assignment, an if, or a call like drive(1, 1).");
    if (isOp(";")) p++;
    return { k: "call", e };
  }

  const out: Stmt[] = [];
  while (peek().t !== "eof") out.push(stmt());
  return out;
}

/** Check names against what the robot actually carries, so mistakes are caught before the run. */
function check(body: Stmt[], allowedSense: Set<string>, allSense: Set<string>): ScriptError[] {
  const errs: ScriptError[] = [];
  const locals = new Set<string>();
  let usedDrive = false;
  const addErr = (line: number, message: string) => errs.push({ line, message });
  const ex = (e: Expr) => {
    switch (e.k) {
      case "var":
        if (!locals.has(e.name) && !own(CONSTANTS, e.name)) addErr(e.line, `"${e.name}" is not defined. Declare it with let first (constants: ${Object.keys(CONSTANTS).join(", ")}).`);
        break;
      case "sense":
        if (!allowedSense.has(e.name)) {
          addErr(e.line, allSense.has(e.name)
            ? `sense.${e.name} needs a sensor you have not fitted.`
            : `There is no sense.${e.name}.`);
        }
        break;
      case "un": ex(e.a); break;
      case "bin": ex(e.a); ex(e.b); break;
      case "call": {
        if (e.name === "drive") {
          usedDrive = true;
          if (e.args.length !== 2) addErr(e.line, "drive() takes two numbers: drive(left, right).");
        } else if (e.name === "grab" || e.name === "release") {
          if (e.args.length !== 0) addErr(e.line, `${e.name}() takes no arguments.`);
        } else if (!FUNCS[e.name]) addErr(e.line, `Unknown function "${e.name}".`);
        else if (e.args.length !== FUNCS[e.name].arity) addErr(e.line, `${e.name}() takes ${FUNCS[e.name].arity} argument(s).`);
        e.args.forEach(ex);
        break;
      }
      default: break;
    }
  };
  const st = (list: Stmt[]) => {
    for (const s of list) {
      switch (s.k) {
        case "let": ex(s.e); locals.add(s.name); break;
        case "set": ex(s.e); if (!locals.has(s.name)) addErr(s.line, `"${s.name}" is assigned before it is declared with let.`); break;
        case "setmem": ex(s.e); break;
        case "if": ex(s.c); st(s.then); st(s.else); break;
        case "call": ex(s.e); break;
      }
    }
  };
  st(body);
  if (!usedDrive && errs.length === 0) errs.push({ line: 1, message: "The program never calls drive(left, right), so the robot will not move." });
  return errs;
}

export function compile(src: string, allowedSense: string[], allSense: string[]): Compiled {
  try {
    const body = parse(lex(src));
    const errors = check(body, new Set(allowedSense), new Set(allSense));
    return errors.length ? { ok: false, errors } : { ok: true, body };
  } catch (e) {
    if (e instanceof Fail) return { ok: false, errors: [{ line: e.line, message: e.message }] };
    throw e;
  }
}

class OutOfCycles extends Error {}

export interface TickResult { left: number; right: number; /** 1 = grab, -1 = release, 0 = nothing asked this tick. */ grip: number; cycles: number; truncated: boolean }

/** Run one tick. Each statement and each evaluated operation costs one cycle. */
export function runTick(
  body: Stmt[],
  sense: Record<string, number>,
  mem: Record<string, number>,
  budget: number,
): TickResult {
  let cycles = 0;
  let left = 0;
  let right = 0;
  let grip = 0;
  const locals: Record<string, number> = {};
  const tick = () => { if (++cycles > budget) throw new OutOfCycles(); };
  const num = (x: number) => (Number.isFinite(x) ? x : 0);
  const ev = (e: Expr): number => {
    tick();
    switch (e.k) {
      case "num": return e.v;
      case "var": return own(locals, e.name) ? locals[e.name] : own(CONSTANTS, e.name) ? CONSTANTS[e.name] : 0;
      case "sense": return own(sense, e.name) ? sense[e.name] : 0;
      case "mem": return own(mem, e.name) ? mem[e.name] : 0;
      case "un": { const a = ev(e.a); return e.op === "-" ? -a : a ? 0 : 1; }
      case "bin": {
        if (e.op === "&&") return ev(e.a) && ev(e.b) ? 1 : 0;
        if (e.op === "||") return ev(e.a) || ev(e.b) ? 1 : 0;
        const a = ev(e.a), b = ev(e.b);
        switch (e.op) {
          case "+": return num(a + b);
          case "-": return num(a - b);
          case "*": return num(a * b);
          case "/": return b === 0 ? 0 : num(a / b);
          case "%": return b === 0 ? 0 : num(a % b);
          case "==": return a === b ? 1 : 0;
          case "!=": return a !== b ? 1 : 0;
          case "<": return a < b ? 1 : 0;
          case ">": return a > b ? 1 : 0;
          case "<=": return a <= b ? 1 : 0;
          default: return a >= b ? 1 : 0;
        }
      }
      case "call": {
        const args = e.args.map(ev);
        if (e.name === "drive") {
          left = Math.max(-1, Math.min(1, num(args[0])));
          right = Math.max(-1, Math.min(1, num(args[1])));
          return 0;
        }
        if (e.name === "grab") { grip = 1; return 0; }
        if (e.name === "release") { grip = -1; return 0; }
        return num(FUNCS[e.name].fn(...args));
      }
    }
  };
  const run = (list: Stmt[]) => {
    for (const s of list) {
      tick();
      switch (s.k) {
        case "let": case "set": locals[s.name] = ev(s.e); break;
        case "setmem": mem[s.name] = ev(s.e); break;
        case "if": run(ev(s.c) ? s.then : s.else); break;
        case "call": ev(s.e); break;
      }
    }
  };
  try {
    run(body);
    return { left, right, grip, cycles, truncated: false };
  } catch (e) {
    if (e instanceof OutOfCycles) return { left, right, grip, cycles: budget, truncated: true };
    throw e;
  }
}

export const SCRIPT_REFERENCE = `RobotScript reference
- The whole program runs once every tick (20 ticks per second), from the top.
- Statements: let x = expr;  x = expr;  mem.name = expr;  if (cond) { ... } else { ... }  drive(left, right);
- mem.name is memory that survives between ticks (starts at 0). let variables reset every tick.
- Numbers only (no strings, arrays, loops or your own functions). true is 1, false is 0.
- Operators: + - * / %  < > <= >= == !=  && || !
- Functions: min(a,b) max(a,b) abs(x) sin(x) cos(x) atan2(y,x) sqrt(x) floor(x) round(x) sign(x) clamp(x,lo,hi) wrap(angle)
- Constants: PI FLOOR WATER PIT BELT
- grab(): close the grabber on a crate within reach in front of you. release(): let go. (Needs a grabber fitted; the last call in a tick wins.)
- drive(left, right): each side from -1 to 1. Equal values go straight, different values turn.
- Every statement and every operation costs one cycle. If a tick uses more cycles than your computer allows, the tick is cut off and drive() keeps whatever it last set.
- Comments start with //`;
