/**
 * RobotScript: a tiny, sandboxed language for robot programs.
 * Bounded loops (for i in 0..8), your own non-recursive functions, fixed-size arrays that persist between ticks,
 * and no access to anything but the sensors and tools you fitted. Memory is limited by the computer.
 * The whole program runs once per tick under a cycle budget, so every run is guaranteed to finish.
 */
import { CONSTANTS } from "./parts";

const RESERVED = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__"]);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

type Expr =
  | { k: "num"; v: number }
  | { k: "var"; name: string; line: number }
  | { k: "sense"; name: string; line: number }
  | { k: "mem"; name: string }
  | { k: "idx"; name: string; i: Expr; line: number }
  | { k: "un"; op: string; a: Expr }
  | { k: "bin"; op: string; a: Expr; b: Expr }
  | { k: "call"; name: string; args: Expr[]; line: number };

type Stmt =
  | { k: "let"; name: string; e: Expr }
  | { k: "set"; name: string; e: Expr; line: number }
  | { k: "setmem"; name: string; e: Expr }
  | { k: "if"; c: Expr; then: Stmt[]; else: Stmt[] }
  | { k: "for"; v: string; lo: number; hi: number; body: Stmt[]; line: number }
  | { k: "aset"; name: string; i: Expr; e: Expr; line: number }
  | { k: "return"; e: Expr | null }
  | { k: "call"; e: Expr };

/** A function the player wrote. Parameters are local; there is no recursion. */
export interface Fn { params: string[]; body: Stmt[]; line: number }
/** Everything a compiled program needs to run besides its main body. */
export interface Program { funcs: Record<string, Fn>; arrays: Record<string, number>; /** Named actuator calls for other machines (for example a submersible). Name to number of arguments. */ act?: Record<string, number> }
export interface CompileOptions { /** Which program this is. The scout cannot deploy or dock. */ role?: "main" | "scout"; /** False if there is no scout bay, so deploy, dock, send and recv are not available to the main robot. */ scoutBay?: boolean; /** Most memory cells (named mem values plus array cells) the computer allows. */ memLimit?: number; /** False if there is no grabber, so grab() and release() are not available. */ grabber?: boolean; /** Replaces drive/grab/scout calls with these named actuators (name to number of arguments, each clamped to -1..1 at run time). Used by other editions, such as Into the Abyss. */ actuators?: Record<string, number> }
/** Message channels between the main robot and its scout. */
export const CHANNELS = 4;
export const MAX_FUNCS = 8, MAX_PARAMS = 4, MAX_LOOP = 16, MAX_ARRAY = 32, MAX_NEST = 2;
/** Memory cells by computer. */
export const MEM_LIMITS: Record<string, number> = { basic: 16, fast: 64 };

export interface ScriptError { line: number; message: string }
export type Compiled = ({ ok: true; body: Stmt[] } & Program) | { ok: false; errors: ScriptError[] };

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
      while (j < src.length && /[0-9]/.test(src[j])) j++;
      if (src[j] === "." && src[j + 1] !== ".") { j++; while (j < src.length && /[0-9]/.test(src[j])) j++; }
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
    if (["==", "!=", "<=", ">=", "&&", "||", ".."].includes(two)) { out.push({ t: "op", v: two, line }); i += 2; continue; }
    if ("+-*/%<>=!(){},;.[]".includes(c)) { out.push({ t: "op", v: c, line }); i++; continue; }
    throw new Fail(line, `Unexpected character "${c}". RobotScript has no strings; see the reference.`);
  }
  out.push({ t: "eof", v: "", line });
  return out;
}

const KEYWORDS = new Set(["let", "if", "else", "mem", "sense", "while", "for", "in", "function", "return", "var", "const", "array"]);

function parse(toks: Tok[]): { body: Stmt[] } & Program {
  let p = 0;
  const funcs: Record<string, Fn> = {};
  const arrays: Record<string, number> = {};
  let inFn = false, nest = 0;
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
      if (isOp("[")) { p++; const i = expr(); eat("]"); return { k: "idx", name: t.v, i, line: t.line }; }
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
    if (t.t === "id" && t.v === "while") throw new Fail(t.line, '"while" is not allowed: loops must be bounded. Use for i in 0..8 { ... } (at most 16 times).');
    if (t.t === "id" && (t.v === "function" || t.v === "array")) throw new Fail(t.line, `"${t.v}" must be written at the top of the program, outside any { }.`);
    if (t.t === "id" && t.v === "return") {
      if (!inFn) throw new Fail(t.line, '"return" can only be used inside a function.');
      p++;
      const e = isOp(";") || isOp("}") ? null : expr();
      if (isOp(";")) p++;
      return { k: "return", e };
    }
    if (t.t === "id" && t.v === "for") {
      p++;
      const v = peek();
      if (v.t !== "id" || KEYWORDS.has(v.v)) throw new Fail(v.line, "Expected a loop variable name after for, like: for i in 0..8 { }");
      p++;
      if (!(peek().t === "id" && peek().v === "in")) throw new Fail(peek().line, 'Expected "in" after the loop variable, like: for i in 0..8 { }');
      p++;
      const lo = peek(); if (lo.t !== "num" || !/^\d+$/.test(lo.v)) throw new Fail(lo.line, "The loop start must be a whole number written out (like 0), so the loop is bounded."); p++;
      eat("..");
      const hi = peek(); if (hi.t !== "num" || !/^\d+$/.test(hi.v)) throw new Fail(hi.line, "The loop end must be a whole number written out (like 8), so the loop is bounded."); p++;
      const a = parseInt(lo.v, 10), b = parseInt(hi.v, 10);
      if (b <= a) throw new Fail(lo.line, "The loop end must be larger than its start.");
      if (b - a > MAX_LOOP) throw new Fail(lo.line, `A loop may run at most ${MAX_LOOP} times.`);
      if (nest >= MAX_NEST) throw new Fail(t.line, `Loops can be nested at most ${MAX_NEST} deep.`);
      nest++; const body = block(); nest--;
      return { k: "for", v: v.v, lo: a, hi: b, body, line: t.line };
    }
    if (t.t === "id" && toks[p + 1].t === "op" && toks[p + 1].v === "[" && !KEYWORDS.has(t.v)) {
      p += 2; const i = expr(); eat("]"); eat("="); const e = expr(); if (isOp(";")) p++;
      return { k: "aset", name: t.v, i, e, line: t.line };
    }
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
  while (peek().t !== "eof") {
    const t = peek();
    if (t.t === "id" && t.v === "array") {
      p++;
      const n = peek(); if (n.t !== "id" || KEYWORDS.has(n.v)) throw new Fail(n.line, "Expected a name after array, like: array history[8];"); p++;
      eat("[");
      const sz = peek(); if (sz.t !== "num" || !/^\d+$/.test(sz.v)) throw new Fail(sz.line, "An array's size must be a whole number written out, like 8."); p++;
      eat("]"); if (isOp(";")) p++;
      const size = parseInt(sz.v, 10);
      if (size < 1 || size > MAX_ARRAY) throw new Fail(sz.line, `An array holds 1 to ${MAX_ARRAY} numbers.`);
      if (own(arrays, n.v)) throw new Fail(n.line, `The array "${n.v}" is declared twice.`);
      arrays[n.v] = size;
      continue;
    }
    if (t.t === "id" && t.v === "function") {
      p++;
      const n = peek(); if (n.t !== "id" || KEYWORDS.has(n.v)) throw new Fail(n.line, "Expected a function name, like: function steer(a, b) { ... }"); p++;
      if (FUNCS[n.v] || n.v === "drive" || n.v === "grab" || n.v === "release") throw new Fail(n.line, `"${n.v}" is already a built-in function.`);
      if (own(funcs, n.v)) throw new Fail(n.line, `The function "${n.v}" is defined twice.`);
      if (Object.keys(funcs).length >= MAX_FUNCS) throw new Fail(n.line, `At most ${MAX_FUNCS} functions.`);
      eat("(");
      const params: string[] = [];
      if (!isOp(")")) for (;;) {
        const a = peek(); if (a.t !== "id" || KEYWORDS.has(a.v)) throw new Fail(a.line, "Expected a parameter name."); p++;
        if (params.includes(a.v)) throw new Fail(a.line, `The parameter "${a.v}" is repeated.`);
        params.push(a.v);
        if (isOp(",")) { p++; continue; } break;
      }
      eat(")");
      if (params.length > MAX_PARAMS) throw new Fail(n.line, `A function takes at most ${MAX_PARAMS} parameters.`);
      inFn = true; const body = block(); inFn = false;
      funcs[n.v] = { params, body, line: n.line };
      continue;
    }
    out.push(stmt());
  }
  return { body: out, funcs, arrays };
}

/** Check names against what the robot actually carries, so mistakes are caught before the run. */
function check(body: Stmt[], prog: Program, allowedSense: Set<string>, allSense: Set<string>, opts: CompileOptions): ScriptError[] {
  const errs: ScriptError[] = [];
  let locals = new Set<string>();
  let usedDrive = false;
  const memNames = new Set<string>();
  const calls = new Map<string, Set<string>>(); // function -> user functions it calls
  let current = "";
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
      case "idx":
        if (!own(prog.arrays, e.name)) addErr(e.line, `There is no array called "${e.name}". Declare it at the top, like: array ${e.name}[8];`);
        ex(e.i);
        break;
      case "un": ex(e.a); break;
      case "bin": ex(e.a); ex(e.b); break;
      case "call": {
        if (opts.actuators) {
          if (own(opts.actuators, e.name)) {
            usedDrive = true;
            if (e.args.length !== opts.actuators[e.name]) addErr(e.line, `${e.name}() takes ${opts.actuators[e.name]} argument(s).`);
          } else if (own(prog.funcs, e.name)) {
            if (e.args.length !== prog.funcs[e.name].params.length) addErr(e.line, `${e.name}() takes ${prog.funcs[e.name].params.length} argument(s).`);
            if (current) calls.get(current)!.add(e.name);
          } else if (!FUNCS[e.name]) addErr(e.line, `Unknown function "${e.name}".`);
          else if (e.args.length !== FUNCS[e.name].arity) addErr(e.line, `${e.name}() takes ${FUNCS[e.name].arity} argument(s).`);
        } else if (e.name === "drive") {
          usedDrive = true;
          if (e.args.length !== 2) addErr(e.line, "drive() takes two numbers: drive(left, right).");
        } else if (e.name === "grab" || e.name === "release") {
          if (e.args.length !== 0) addErr(e.line, `${e.name}() takes no arguments.`);
          if (opts.grabber === false) addErr(e.line, `${e.name}() needs a grabber, and none is fitted.`);
        } else if (e.name === "deploy" || e.name === "dock") {
          if (e.args.length !== 0) addErr(e.line, `${e.name}() takes no arguments.`);
          if (opts.role === "scout") addErr(e.line, `${e.name}() belongs to the main robot; the scout cannot use it.`);
          else if (opts.scoutBay === false) addErr(e.line, `${e.name}() needs a scout bay, and none is fitted.`);
        } else if (e.name === "send" || e.name === "recv") {
          const want = e.name === "send" ? 2 : 1;
          if (e.args.length !== want) addErr(e.line, `${e.name}() takes ${want} argument(s).`);
          if (opts.role !== "scout" && opts.scoutBay === false) addErr(e.line, `${e.name}() needs a scout bay to talk to, and none is fitted.`);
        } else if (own(prog.funcs, e.name)) {
          if (e.args.length !== prog.funcs[e.name].params.length) addErr(e.line, `${e.name}() takes ${prog.funcs[e.name].params.length} argument(s).`);
          if (current) calls.get(current)!.add(e.name);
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
        case "setmem": ex(s.e); memNames.add(s.name); break;
        case "if": ex(s.c); st(s.then); st(s.else); break;
        case "for": { const had = locals.has(s.v); locals.add(s.v); st(s.body); if (!had) locals.delete(s.v); break; }
        case "aset":
          if (!own(prog.arrays, s.name)) addErr(s.line, `There is no array called "${s.name}". Declare it at the top, like: array ${s.name}[8];`);
          ex(s.i); ex(s.e); break;
        case "return": if (s.e) ex(s.e); break;
        case "call": ex(s.e); break;
      }
    }
  };
  st(body);
  for (const [name, fn] of Object.entries(prog.funcs)) {
    current = name; calls.set(name, new Set());
    const saved = locals; locals = new Set(fn.params);
    st(fn.body);
    locals = saved;
  }
  current = "";
  // No recursion, direct or through other functions: every call must finish.
  const visiting = new Set<string>(), done = new Set<string>();
  const dfs = (f: string): boolean => {
    if (done.has(f)) return false;
    if (visiting.has(f)) return true;
    visiting.add(f);
    for (const g of calls.get(f) ?? []) if (dfs(g)) return true;
    visiting.delete(f); done.add(f);
    return false;
  };
  for (const f of Object.keys(prog.funcs)) if (dfs(f)) { addErr(prog.funcs[f].line, `The function "${f}" calls itself (directly or through another function). Recursion is not allowed.`); break; }
  const cells = memNames.size + Object.values(prog.arrays).reduce((a, b) => a + b, 0);
  if (opts.memLimit !== undefined && cells > opts.memLimit) addErr(1, `This program uses ${cells} memory cells (named mem values plus array cells) but the computer holds only ${opts.memLimit}. A faster computer has more memory.`);
  if (!usedDrive && errs.length === 0) errs.push({ line: 1, message: opts.actuators ? `The program never calls ${Object.keys(opts.actuators).map((n) => `${n}()`).join(" or ")}, so the machine will not move.` : "The program never calls drive(left, right), so the robot will not move." });
  return errs;
}

export function compile(src: string, allowedSense: string[], allSense: string[], opts: CompileOptions = {}): Compiled {
  try {
    const prog = parse(lex(src));
    const errors = check(prog.body, prog, new Set(allowedSense), new Set(allSense), opts);
    for (const name of Object.keys(opts.actuators ?? {})) if (own(prog.funcs, name)) errors.unshift({ line: prog.funcs[name].line, message: `"${name}" is already a built-in function.` });
    return errors.length ? { ok: false, errors } : { ok: true, ...prog, ...(opts.actuators ? { act: opts.actuators } : {}) };
  } catch (e) {
    if (e instanceof Fail) return { ok: false, errors: [{ line: e.line, message: e.message }] };
    throw e;
  }
}

class OutOfCycles extends Error {}
class Ret extends Error { constructor(public value: number) { super("return"); } }

export interface TickResult { /** Scout commands and messages sent this tick. */ deploy?: boolean; dock?: boolean; outbox?: [number, number][]; left: number; right: number; /** 1 = grab, -1 = release, 0 = nothing asked this tick. */ grip: number; cycles: number; truncated: boolean; /** Named actuator values set this tick (last call wins), when the program uses actuators. */ act?: Record<string, number[]> }

/** Run one tick. Each statement and each evaluated operation costs one cycle. */
export function runTick(
  body: Stmt[],
  sense: Record<string, number>,
  mem: Record<string, number>,
  budget: number,
  prog: Partial<Program> = {},
  inbox: number[] = [],
): TickResult {
  let deploy = false, dock = false;
  const outbox: [number, number][] = [];
  const funcs = prog.funcs ?? {};
  const arrays = prog.arrays ?? {};
  let cycles = 0;
  let left = 0;
  let right = 0;
  let grip = 0;
  const act: Record<string, number[]> = {};
  const acts = prog.act;
  let locals: Record<string, number> = {};
  const tick = () => { if (++cycles > budget) throw new OutOfCycles(); };
  const num = (x: number) => (Number.isFinite(x) ? x : 0);
  const ev = (e: Expr): number => {
    tick();
    switch (e.k) {
      case "num": return e.v;
      case "var": return own(locals, e.name) ? locals[e.name] : own(CONSTANTS, e.name) ? CONSTANTS[e.name] : 0;
      case "sense": return own(sense, e.name) ? sense[e.name] : 0;
      case "mem": return own(mem, e.name) ? mem[e.name] : 0;
      case "idx": {
        const i = Math.floor(ev(e.i)), size = own(arrays, e.name) ? arrays[e.name] : 0;
        const key = `${e.name}#${i}`;
        return i >= 0 && i < size && own(mem, key) ? mem[key] : 0;
      }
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
        if (own(funcs, e.name)) {
          const fn = funcs[e.name];
          const saved = locals;
          locals = {};
          fn.params.forEach((pn, k) => { locals[pn] = args[k] ?? 0; });
          try { run(fn.body); return 0; }
          catch (err) { if (err instanceof Ret) return err.value; throw err; }
          finally { locals = saved; }
        }
        if (acts && own(acts, e.name)) { act[e.name] = args.map((a) => Math.max(-1, Math.min(1, num(a)))); return 0; }
        if (e.name === "drive") {
          left = Math.max(-1, Math.min(1, num(args[0])));
          right = Math.max(-1, Math.min(1, num(args[1])));
          return 0;
        }
        if (e.name === "deploy") { deploy = true; return 0; }
        if (e.name === "dock") { dock = true; return 0; }
        if (e.name === "send") { outbox.push([Math.max(0, Math.min(CHANNELS - 1, Math.floor(args[0]))), num(args[1])]); return 0; }
        if (e.name === "recv") return num(inbox[Math.max(0, Math.min(CHANNELS - 1, Math.floor(args[0])))] ?? 0);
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
        case "for": for (let n = s.lo; n < s.hi; n++) { tick(); locals[s.v] = n; run(s.body); } break;
        case "aset": {
          const i = Math.floor(ev(s.i)), v = ev(s.e), size = own(arrays, s.name) ? arrays[s.name] : 0;
          if (i >= 0 && i < size) mem[`${s.name}#${i}`] = v;
          break;
        }
        case "return": throw new Ret(s.e ? ev(s.e) : 0);
        case "call": ev(s.e); break;
      }
    }
  };
  try {
    run(body);
    return { left, right, grip, deploy, dock, outbox, cycles, truncated: false, ...(acts ? { act } : {}) };
  } catch (e) {
    if (e instanceof OutOfCycles) return { left, right, grip, deploy, dock, outbox, cycles: budget, truncated: true, ...(acts ? { act } : {}) };
    throw e;
  }
}

export const SCRIPT_REFERENCE = `RobotScript reference
- The whole program runs once every tick (20 ticks per second), from the top.
- Statements: let x = expr;  x = expr;  mem.name = expr;  if (cond) { ... } else { ... }  drive(left, right);
- mem.name is memory that survives between ticks (starts at 0). let variables reset every tick.
- Numbers only (no strings). true is 1, false is 0.
- Bounded loop: for i in 0..8 { ... } runs with i = 0 to 7. The start and end must be whole numbers written out, at most 16 passes, nested at most 2 deep. There is no while.
- Your own functions go at the top: function name(a, b) { ... return value; }. Up to 8 functions, 4 parameters each. Their variables are private. A function cannot call itself, directly or through another.
- Arrays go at the top: array name[8]; (1 to 32 numbers, starting at 0). Use name[i] to read and name[i] = value; to write. They persist between ticks like mem. An index outside the array reads 0 and writes nothing.
- Memory limit: named mem values plus all array cells must fit the computer (basic 16, fast 64).
- Constants: PI FLOOR WATER PIT BELT STAIRS PAD LIFT
- Operators: + - * / %  < > <= >= == !=  && || !
- Functions: min(a,b) max(a,b) abs(x) sin(x) cos(x) atan2(y,x) sqrt(x) floor(x) round(x) sign(x) clamp(x,lo,hi) wrap(angle)
- grab(): close the grabber on a crate within reach in front of you. release(): let go. (Only available if a grabber is fitted; the last call in a tick wins.)
- If you carry a scout bay: deploy() launches the scout from your position; dock() recovers it if it is within 2.5 units. send(channel, number) and recv(channel) pass numbers (channels 0 to 3) between you and the scout, delivered one tick later and only while it is flying within 25 units; otherwise recv gives 0. The scout runs its own separate program (same language, own memory of 8 cells, 40 cycles a tick) with drive(left, right), send and recv, and these readings: sense.x, sense.y, sense.heading, sense.goal_bearing, sense.goal_dist, sense.pit_bearing, sense.pit_dist, sense.rock_bearing, sense.rock_dist, sense.home_bearing, sense.home_dist, plus t and battery. The scout flies over everything, goes 4 units per second, and has 45 energy.
- drive(left, right): each side from -1 to 1. Equal values go straight, different values turn.
- Every statement and every operation costs one cycle. If a tick uses more cycles than your computer allows, the tick is cut off and drive() keeps whatever it last set.
- Comments start with //`;
