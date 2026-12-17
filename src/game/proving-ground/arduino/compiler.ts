/**
 * Arduino sketch compiler for the simulated Arduino Uno R3 (ATmega328P). It accepts the C/C++ that beginners and
 * intermediate robot builders actually write for an Uno, and gives it the Uno's real C semantics:
 *
 *   - int and short are 16-bit, long is 32-bit, unsigned types wrap, float and double are both 32-bit floats;
 *   - integer division truncates, integer overflow wraps (1000 * 60 is -5536 on an Uno, as on the board);
 *   - globals keep their values, statics persist, setup() runs once and loop() runs forever;
 *   - delay(), millis(), micros(), pulseIn() and friends take simulated time.
 *
 * It is NOT avr-gcc. It is a teaching compiler for a documented subset, and anything outside the subset is refused with
 * a line-specific message rather than quietly misbehaving. Code that compiles here is meant to compile with the real
 * Arduino toolchain too, but that has not been verified with avr-gcc in this project yet.
 *
 * Not supported (refused): pointers and references, structs/classes/templates, String objects, function-like macros,
 * multi-dimensional arrays, arrays as parameters, goto, interrupts (attachInterrupt), libraries other than Servo.h
 * and the simulation-only ProvingGround.h.
 */

export type Base = "bool" | "int8" | "uint8" | "int16" | "uint16" | "int32" | "uint32" | "float" | "void";
export interface CType { base: Base }
export const SIZE: Record<Base, number> = { bool: 1, int8: 1, uint8: 1, int16: 2, uint16: 2, int32: 4, uint32: 4, float: 4, void: 0 };
const isInt = (b: Base) => b !== "float" && b !== "void";
const isUnsigned = (b: Base) => b === "uint8" || b === "uint16" || b === "uint32";
const rank: Record<Base, number> = { bool: 0, int8: 1, uint8: 1, int16: 2, uint16: 3, int32: 4, uint32: 5, float: 6, void: -1 };

/** Wrap a number to a C type, as the Uno stores it. */
export function conv(v: number, b: Base): number {
  switch (b) {
    case "bool": return v ? 1 : 0;
    case "float": return Math.fround(v);
    case "void": return 0;
    default: {
      if (!Number.isFinite(v)) return 0;
      const t = Math.trunc(v);
      const bits = SIZE[b] * 8;
      const m = 2 ** bits;
      let r = ((t % m) + m) % m;
      if (!isUnsigned(b) && r >= m / 2) r -= m;
      return r;
    }
  }
}

/** The usual arithmetic conversions, with AVR sizes (int is 16-bit). */
function common(a: Base, b: Base): Base {
  if (a === "float" || b === "float") return "float";
  const p = (x: Base): Base => (rank[x] < rank.int16 ? "int16" : x);
  const x = p(a), y = p(b);
  if (x === "uint32" || y === "uint32") return "uint32";
  if (x === "int32" || y === "int32") return "int32"; // long holds every unsigned int value on AVR
  if (x === "uint16" || y === "uint16") return "uint16";
  return "int16";
}
const promote = (b: Base): Base => (b === "float" ? "float" : rank[b] < rank.int16 ? "int16" : b);

export interface CompileError { line: number; message: string }

// ---------------------------------------------------------------- lexer

type Tok = { t: "id" | "num" | "str" | "chr" | "op" | "pp"; v: string; line: number };
const OPS3 = ["<<=", ">>="];
const OPS2 = ["<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "++", "--", "<<", ">>", "->", "::"];
class Fail extends Error { constructor(public line: number, msg: string) { super(msg); } }

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, line = 1, bol = true;
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { line++; i++; bol = true; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); const end = e === -1 ? src.length : e + 2; line += (src.slice(i, end).match(/\n/g) ?? []).length; i = end; continue; }
    if (c === "#" && bol) { let j = i; while (j < src.length && src[j] !== "\n") { if (src[j] === "\\" && src[j + 1] === "\n") { j += 2; line++; continue; } j++; } out.push({ t: "pp", v: src.slice(i + 1, j).replace(/\/\/.*$/, "").trim(), line }); i = j; continue; }
    bol = false;
    if (c === '"') { let j = i + 1, s = ""; while (j < src.length && src[j] !== '"' && src[j] !== "\n") { if (src[j] === "\\") { s += esc(src[j + 1]); j += 2; continue; } s += src[j]; j++; } if (src[j] !== '"') throw new Fail(line, "Unterminated string."); out.push({ t: "str", v: s, line }); i = j + 1; continue; }
    if (c === "'") { let j = i + 1, s = ""; if (src[j] === "\\") { s = esc(src[j + 1]); j += 2; } else { s = src[j]; j++; } if (src[j] !== "'") throw new Fail(line, "Bad character literal."); out.push({ t: "chr", v: String(s.charCodeAt(0)), line }); i = j + 1; continue; }
    const num = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)([fFuUlL]*)/.exec(src.slice(i));
    if (num && /[\d.]/.test(c)) { out.push({ t: "num", v: num[0], line }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (id) { out.push({ t: "id", v: id[0], line }); i += id[0].length; continue; }
    const three = OPS3.find((o) => src.startsWith(o, i));
    if (three) { out.push({ t: "op", v: three, line }); i += 3; continue; }
    const two = OPS2.find((o) => src.startsWith(o, i));
    if (two) { out.push({ t: "op", v: two, line }); i += 2; continue; }
    out.push({ t: "op", v: c, line }); i++;
  }
  return out;
}
const esc = (c: string) => ({ n: "\n", t: "\t", r: "\r", "0": "\0", "\\": "\\", '"': '"', "'": "'" } as Record<string, string>)[c] ?? c;

// ---------------------------------------------------------------- AST

type Expr =
  | { k: "num"; v: number; type: Base; line: number }
  | { k: "str"; v: string; line: number }
  | { k: "var"; name: string; line: number }
  | { k: "idx"; name: string; index: Expr; line: number }
  | { k: "call"; name: string; args: Expr[]; line: number }
  | { k: "mcall"; obj: string; method: string; args: Expr[]; line: number; index?: Expr }
  | { k: "un"; op: string; e: Expr; line: number }
  | { k: "inc"; op: "++" | "--"; pre: boolean; target: Expr; line: number }
  | { k: "bin"; op: string; l: Expr; r: Expr; line: number }
  | { k: "assign"; op: string; target: Expr; value: Expr; line: number }
  | { k: "tern"; c: Expr; a: Expr; b: Expr; line: number }
  | { k: "cast"; type: Base; e: Expr; line: number };

interface Decl { k: "decl"; type: Base; name: string; size?: number; init?: Expr | Expr[]; isStatic: boolean; isConst: boolean; line: number }
type Stmt =
  | { k: "block"; body: Stmt[]; line: number }
  | Decl
  | { k: "multi"; decls: Decl[]; line: number }
  | { k: "expr"; e: Expr; line: number }
  | { k: "if"; c: Expr; a: Stmt; b?: Stmt; line: number }
  | { k: "while"; c: Expr; body: Stmt; line: number }
  | { k: "do"; c: Expr; body: Stmt; line: number }
  | { k: "for"; init?: Stmt; c?: Expr; step?: Expr; body: Stmt; line: number }
  | { k: "switch"; e: Expr; cases: { value: number | null; body: Stmt[]; line: number }[]; line: number }
  | { k: "break"; line: number } | { k: "continue"; line: number }
  | { k: "return"; e?: Expr; line: number }
  | { k: "empty"; line: number };

interface Fn { name: string; ret: Base; params: { type: Base; name: string }[]; body: Stmt | null; line: number }

// ---------------------------------------------------------------- parser

const TYPE_WORDS = new Set(["void", "bool", "boolean", "char", "byte", "short", "int", "long", "float", "double", "unsigned", "signed", "uint8_t", "int8_t", "uint16_t", "int16_t", "uint32_t", "int32_t", "size_t", "word", "const", "static", "volatile"]);
const REFUSED: Record<string, string> = {
  String: "String objects are not available. Print text with Serial.print(\"...\") and numbers with Serial.print(x).",
  struct: "structs are not available in this subset.", class: "Classes are not available in this subset.", union: "unions are not available.",
  enum: "enums are not available; use const int or #define.", template: "Templates are not available.", typedef: "typedef is not available.",
  goto: "goto is not available.", new: "Dynamic memory is not available (and rarely wise on a 2 KB Uno).", delete: "Dynamic memory is not available.",
  malloc: "Dynamic memory is not available (and rarely wise on a 2 KB Uno).", free: "Dynamic memory is not available.",
  attachInterrupt: "Interrupts are not simulated yet. Poll the pin in loop() instead.", detachInterrupt: "Interrupts are not simulated yet.",
  sizeof: "sizeof is not available yet; write the array length as a constant.",
};
export const LIBRARIES: Record<string, { portable: boolean; note: string }> = {
  "Arduino.h": { portable: true, note: "Included automatically by the Arduino IDE." },
  "Servo.h": { portable: true, note: "The standard Arduino Servo library." },
  "ProvingGround.h": { portable: false, note: "Simulation only: mission instruments such as the goal beacon. It does not exist for a real board." },
};

class Parser {
  i = 0;
  defines = new Map<string, Tok[]>();
  includes: { name: string; line: number }[] = [];
  objects = new Map<string, { cls: "Servo"; line: number; count: number | null; base: number }>();
  /** Global `const` integers with constant initialisers, usable as array sizes like on a real compiler. */
  consts = new Map<string, number>();
  slots = 0;
  constructor(public toks: Tok[]) {}
  peek(o = 0) { return this.toks[this.i + o]; }
  line() { return (this.peek() ?? this.toks[this.toks.length - 1])?.line ?? 1; }
  next() { const t = this.toks[this.i++]; if (!t) throw new Fail(this.line(), "Unexpected end of the sketch."); return t; }
  is(v: string, o = 0) { const t = this.peek(o); return !!t && (t.t === "op" || t.t === "id") && t.v === v; }
  eat(v: string) { if (this.is(v)) { this.i++; return true; } return false; }
  want(v: string) { const t = this.peek(); if (!this.eat(v)) throw new Fail(t?.line ?? this.line(), `Expected "${v}"${t ? ` but found "${t.v}"` : ""}.${v === ";" ? " Every statement ends with a semicolon." : ""}`); }
  ident() { const t = this.next(); if (t.t !== "id") throw new Fail(t.line, `Expected a name but found "${t.v}".`); if (REFUSED[t.v]) throw new Fail(t.line, REFUSED[t.v]); return t.v; }

  /** Runs the preprocessor: #include and object-like #define. */
  preprocess() {
    const out: Tok[] = [];
    for (const t of this.toks) {
      if (t.t === "pp") {
        let m: RegExpExecArray | null;
        if ((m = /^include\s*[<"]([^>"]+)[>"]$/.exec(t.v))) {
          if (!LIBRARIES[m[1]]) throw new Fail(t.line, `Library "${m[1]}" is not available in the simulator. Available: ${Object.keys(LIBRARIES).join(", ")}.`);
          this.includes.push({ name: m[1], line: t.line }); continue;
        }
        if ((m = /^define\s+([A-Za-z_]\w*)(\(?)(.*)$/.exec(t.v))) {
          if (m[2]) throw new Fail(t.line, "Function-like macros are not available; write a small function instead.");
          this.defines.set(m[1], lex(m[3]).map((x) => ({ ...x, line: t.line }))); continue;
        }
        if (/^(ifndef|ifdef|endif|pragma)/.test(t.v)) continue;
        throw new Fail(t.line, `Preprocessor directive "#${t.v.split(/\s/)[0]}" is not available.`);
      }
      const d = t.t === "id" ? this.defines.get(t.v) : undefined;
      if (d) out.push(...d.map((x) => ({ ...x, line: t.line })));
      else out.push(t);
    }
    this.toks = out;
  }

  isTypeStart(o = 0) { const t = this.peek(o); return !!t && t.t === "id" && TYPE_WORDS.has(t.v); }

  /** Reads type words. Returns the base type and qualifiers. */
  type(): { base: Base; isStatic: boolean; isConst: boolean } {
    let unsigned = false, signed = false, isStatic = false, isConst = false, longs = 0;
    let word = "";
    const line = this.line();
    while (this.isTypeStart()) {
      const v = this.next().v;
      if (v === "static") isStatic = true; else if (v === "const") isConst = true; else if (v === "volatile") { /* no-op here */ }
      else if (v === "unsigned") unsigned = true; else if (v === "signed") signed = true;
      else if (v === "long") longs++;
      else { if (word && word !== "int") throw new Fail(line, `Cannot combine "${word}" and "${v}".`); word = v; }
    }
    void signed;
    if (longs > 1) throw new Fail(line, "long long is not available (an Uno has no 64-bit hardware; use long).");
    let base: Base;
    if (longs) base = unsigned ? "uint32" : "int32";
    else switch (word || "int") {
      case "void": base = "void"; break;
      case "bool": case "boolean": base = "bool"; break;
      case "char": case "int8_t": base = unsigned ? "uint8" : "int8"; break;
      case "byte": case "uint8_t": base = "uint8"; break;
      case "short": case "int": case "int16_t": base = unsigned ? "uint16" : "int16"; break;
      case "word": case "uint16_t": case "size_t": base = "uint16"; break;
      case "int32_t": base = "int32"; break;
      case "uint32_t": base = "uint32"; break;
      case "float": case "double": base = "float"; break;
      default: throw new Fail(line, `Unknown type "${word}".`);
    }
    return { base, isStatic, isConst };
  }

  program(): { globals: Decl[]; fns: Fn[] } {
    this.preprocess();
    const globals: Decl[] = [], fns: Fn[] = [];
    while (this.peek()) {
      const t = this.peek();
      if (t.t === "id" && t.v === "Servo") {
        this.next();
        do {
          const name = this.ident();
          let count: number | null = null;
          if (this.eat("[")) { count = constValue(this.expr(), t.line, this.consts); this.want("]"); if (count < 1 || count > 12) throw new Fail(t.line, "The Servo library drives at most 12 servos on an Uno."); }
          this.objects.set(name, { cls: "Servo", line: t.line, count, base: this.slots });
          this.slots += count ?? 1;
          if (this.slots > 12) throw new Fail(t.line, "The Servo library drives at most 12 servos on an Uno.");
        } while (this.eat(","));
        this.want(";"); continue;
      }
      if (t.t === "id" && REFUSED[t.v]) throw new Fail(t.line, REFUSED[t.v]);
      if (!this.isTypeStart()) throw new Fail(t.line, `Expected a declaration or a function, found "${t.v}".`);
      const ty = this.type();
      if (this.is("*") || this.is("&")) throw new Fail(this.line(), "Pointers and references are not available in this subset.");
      const nameTok = this.peek();
      const name = this.ident();
      if (this.eat("(")) {
        const params: Fn["params"] = [];
        if (!this.is(")")) {
          if (this.is("void") && this.is(")", 1)) this.next();
          else do {
            const pt = this.type();
            if (this.is("*") || this.is("&")) throw new Fail(this.line(), "Pointers and references are not available in this subset.");
            const pn = this.ident();
            if (this.is("[")) throw new Fail(this.line(), "Arrays as parameters are not available; use a global array.");
            params.push({ type: pt.base, name: pn });
          } while (this.eat(","));
        }
        this.want(")");
        if (this.eat(";")) { fns.push({ name, ret: ty.base, params, body: null, line: nameTok.line }); continue; }
        const body = this.block();
        fns.push({ name, ret: ty.base, params, body, line: nameTok.line });
        continue;
      }
      this.i--;
      globals.push(...this.declRest(ty, nameTok.line));
    }
    return { globals, fns };
  }

  declRest(ty: { base: Base; isStatic: boolean; isConst: boolean }, line: number): Decl[] {
    if (ty.base === "void") throw new Fail(line, "A variable cannot be void.");
    const out: Decl[] = [];
    do {
      if (this.is("*") || this.is("&")) throw new Fail(this.line(), "Pointers and references are not available in this subset.");
      const name = this.ident();
      const d: Decl = { k: "decl", type: ty.base, name, isStatic: ty.isStatic, isConst: ty.isConst, line };
      if (this.eat("[")) {
        if (this.is("]")) d.size = -1; else { const e = this.expr(); d.size = constValue(e, line, this.consts); }
        this.want("]");
        if (this.is("[")) throw new Fail(line, "Multi-dimensional arrays are not available.");
      }
      if (this.eat("=")) {
        if (d.size !== undefined) {
          if (this.peek()?.t === "str") throw new Fail(line, "Character-array strings are not available; use Serial.print(\"text\") directly.");
          this.want("{"); const items: Expr[] = [];
          if (!this.is("}")) do { if (this.is("}")) break; items.push(this.assign()); } while (this.eat(","));
          this.want("}");
          if (d.size === -1) d.size = items.length;
          if (items.length > d.size) throw new Fail(line, `Too many initialisers for ${name}[${d.size}].`);
          d.init = items;
        } else d.init = this.assign();
      }
      if (d.size === -1) throw new Fail(line, `Array ${name} needs a size or an initialiser list.`);
      if (d.size !== undefined && (d.size < 1 || d.size > 1024)) throw new Fail(line, `Array ${name} must have between 1 and 1024 elements.`);
      if (d.isConst && d.init === undefined) throw new Fail(line, `const ${name} needs a value.`);
      if (d.isConst && d.size === undefined && d.init && !Array.isArray(d.init) && d.type !== "float") { try { this.consts.set(name, constValue(d.init, line, this.consts)); } catch { /* not a compile-time constant */ } }
      out.push(d);
    } while (this.eat(","));
    this.want(";");
    return out;
  }

  block(): Stmt { const line = this.line(); this.want("{"); const body: Stmt[] = []; while (!this.is("}")) { if (!this.peek()) throw new Fail(line, "Missing \"}\": this block is never closed."); body.push(this.stmt()); } this.want("}"); return { k: "block", body, line }; }

  stmt(): Stmt {
    const t = this.peek(), line = t.line;
    if (t.t === "id" && REFUSED[t.v]) throw new Fail(line, REFUSED[t.v]);
    if (this.is("{")) return this.block();
    if (this.eat(";")) return { k: "empty", line };
    if (this.isTypeStart()) { const ty = this.type(); const ds = this.declRest(ty, line); return ds.length === 1 ? ds[0] : { k: "multi", decls: ds, line }; }
    if (t.t === "id" && t.v === "Servo") throw new Fail(line, "Declare Servo objects at the top of the sketch, outside any function.");
    if (this.eat("if")) { this.want("("); const c = this.expr(); this.want(")"); const a = this.stmt(); const b = this.eat("else") ? this.stmt() : undefined; return { k: "if", c, a, b, line }; }
    if (this.eat("while")) { this.want("("); const c = this.expr(); this.want(")"); return { k: "while", c, body: this.stmt(), line }; }
    if (this.eat("do")) { const body = this.stmt(); this.want("while"); this.want("("); const c = this.expr(); this.want(")"); this.want(";"); return { k: "do", c, body, line }; }
    if (this.eat("for")) {
      this.want("(");
      let init: Stmt | undefined;
      if (this.isTypeStart()) { const ty = this.type(); const ds = this.declRest(ty, line); init = ds.length === 1 ? ds[0] : { k: "multi", decls: ds, line }; }
      else if (!this.eat(";")) { init = { k: "expr", e: this.expr(), line }; this.want(";"); }
      const c = this.is(";") ? undefined : this.expr(); this.want(";");
      const step = this.is(")") ? undefined : this.expr(); this.want(")");
      return { k: "for", init, c, step, body: this.stmt(), line };
    }
    if (this.eat("switch")) {
      this.want("("); const e = this.expr(); this.want(")"); this.want("{");
      const cases: { value: number | null; body: Stmt[]; line: number }[] = [];
      while (!this.eat("}")) {
        const cl = this.line();
        if (this.eat("case")) { const v = constValue(this.ternary(), cl); this.want(":"); cases.push({ value: v, body: [], line: cl }); }
        else if (this.eat("default")) { this.want(":"); cases.push({ value: null, body: [], line: cl }); }
        else { if (!cases.length) throw new Fail(cl, "Expected case or default inside switch."); cases[cases.length - 1].body.push(this.stmt()); }
      }
      return { k: "switch", e, cases, line };
    }
    if (this.eat("break")) { this.want(";"); return { k: "break", line }; }
    if (this.eat("continue")) { this.want(";"); return { k: "continue", line }; }
    if (this.eat("return")) { const e = this.is(";") ? undefined : this.expr(); this.want(";"); return { k: "return", e, line }; }
    const e = this.expr(); this.want(";");
    return { k: "expr", e, line };
  }

  expr(): Expr { let e = this.assign(); while (this.is(",") ) { this.next(); const r = this.assign(); e = { k: "bin", op: ",", l: e, r, line: e.line }; } return e; }
  assign(): Expr {
    const l = this.ternary();
    const t = this.peek();
    if (t && t.t === "op" && ["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="].includes(t.v)) {
      this.next();
      if (l.k !== "var" && l.k !== "idx") throw new Fail(t.line, "The left side of an assignment must be a variable or an array element.");
      return { k: "assign", op: t.v, target: l, value: this.assign(), line: t.line };
    }
    return l;
  }
  ternary(): Expr { const c = this.binary(0); if (this.eat("?")) { const a = this.assign(); this.want(":"); const b = this.assign(); return { k: "tern", c, a, b, line: c.line }; } return c; }
  static LEVELS = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
  binary(level: number): Expr {
    if (level >= Parser.LEVELS.length) return this.unary();
    let l = this.binary(level + 1);
    for (;;) {
      const t = this.peek();
      if (t && t.t === "op" && Parser.LEVELS[level].includes(t.v)) { this.next(); const r = this.binary(level + 1); l = { k: "bin", op: t.v, l, r, line: t.line }; }
      else return l;
    }
  }
  unary(): Expr {
    const t = this.peek();
    if (t.t === "op" && (t.v === "++" || t.v === "--")) { this.next(); const target = this.unary(); if (target.k !== "var" && target.k !== "idx") throw new Fail(t.line, `${t.v} needs a variable.`); return { k: "inc", op: t.v, pre: true, target, line: t.line }; }
    if (t.t === "op" && ["-", "+", "!", "~"].includes(t.v)) { this.next(); return { k: "un", op: t.v, e: this.unary(), line: t.line }; }
    if (t.t === "op" && (t.v === "*" || t.v === "&")) throw new Fail(t.line, "Pointers are not available in this subset.");
    if (t.t === "op" && t.v === "(" && this.isTypeStart(1)) {
      this.next(); const ty = this.type(); this.want(")");
      return { k: "cast", type: ty.base, e: this.unary(), line: t.line };
    }
    let e = this.primary();
    for (;;) {
      const n = this.peek();
      if (n && n.t === "op" && (n.v === "++" || n.v === "--")) { this.next(); if (e.k !== "var" && e.k !== "idx") throw new Fail(n.line, `${n.v} needs a variable.`); e = { k: "inc", op: n.v, pre: false, target: e, line: n.line }; }
      else return e;
    }
  }
  args(): Expr[] { const a: Expr[] = []; this.want("("); if (!this.is(")")) do a.push(this.assign()); while (this.eat(",")); this.want(")"); return a; }
  primary(): Expr {
    const t = this.next();
    if (t.t === "num") return numLit(t.v, t.line);
    if (t.t === "chr") return { k: "num", v: Number(t.v), type: "int8", line: t.line };
    if (t.t === "str") { let s = t.v; while (this.peek()?.t === "str") s += this.next().v; return { k: "str", v: s, line: t.line }; }
    if (t.t === "op" && t.v === "(") { const e = this.expr(); this.want(")"); return e; }
    if (t.t === "id") {
      if (REFUSED[t.v]) throw new Fail(t.line, REFUSED[t.v]);
      if (t.v === "true" || t.v === "false") return { k: "num", v: t.v === "true" ? 1 : 0, type: "bool", line: t.line };
      if (this.is(".")) { this.next(); const method = this.ident(); return { k: "mcall", obj: t.v, method, args: this.args(), line: t.line }; }
      if (this.is("::")) throw new Fail(t.line, "Namespaces and static members are not available.");
      if (this.is("->")) throw new Fail(t.line, "Pointers are not available in this subset.");
      if (this.is("(")) return { k: "call", name: t.v, args: this.args(), line: t.line };
      if (this.is("[")) {
        this.next(); const index = this.expr(); this.want("]");
        if (this.is(".")) { this.next(); const method = this.ident(); return { k: "mcall", obj: t.v, method, args: this.args(), line: t.line, index }; }
        return { k: "idx", name: t.v, index, line: t.line };
      }
      return { k: "var", name: t.v, line: t.line };
    }
    throw new Fail(t.line, `Unexpected "${t.v}".`);
  }
}

function numLit(raw: string, line: number): Expr {
  const m = /^(.*?)([fFuUlL]*)$/.exec(raw)!;
  const body = m[1], suf = m[2].toLowerCase();
  const isFloat = /[.eE]/.test(body) && !/^0[xX]/.test(body);
  if (isFloat || suf.includes("f")) return { k: "num", v: Math.fround(Number(body)), type: "float", line };
  const v = /^0[bB]/.test(body) ? parseInt(body.slice(2), 2) : /^0[xX]/.test(body) ? parseInt(body, 16) : /^0\d/.test(body) ? parseInt(body, 8) : Number(body);
  const u = suf.includes("u"), l = suf.includes("l");
  const hex = /^0[xXbB]/.test(body);
  // C rules for an integer literal's type, with a 16-bit int.
  let type: Base;
  if (!l && !u && v <= 32767) type = "int16";
  else if (!l && (u || hex) && v <= 65535) type = "uint16";
  else if (!u && v <= 2147483647) type = "int32";
  else type = "uint32";
  if (v > 4294967295) throw new Fail(line, `The number ${raw} does not fit in 32 bits.`);
  return { k: "num", v, type, line };
}

function constValue(e: Expr, line: number, consts?: Map<string, number>): number {
  const f = (x: Expr): number => {
    if (x.k === "num") return x.v;
    if (x.k === "un" && x.op === "-") return -f(x.e);
    if (x.k === "bin") { const a = f(x.l), b = f(x.r); switch (x.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return Math.trunc(a / b); case "<<": return a << b; } }
    if (x.k === "var" && CONSTANTS[x.name] !== undefined) return CONSTANTS[x.name];
    if (x.k === "var" && consts?.has(x.name)) return consts.get(x.name)!;
    throw new Fail(line, "This needs a constant number (array sizes and case labels must be known when the sketch compiles).");
  };
  return f(e);
}

// ---------------------------------------------------------------- built-ins

export const CONSTANTS: Record<string, number> = {
  HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19,
  PI: Math.fround(Math.PI), HALF_PI: Math.fround(Math.PI / 2), TWO_PI: Math.fround(Math.PI * 2), DEG_TO_RAD: Math.fround(Math.PI / 180), RAD_TO_DEG: Math.fround(180 / Math.PI),
  DEC: 10, HEX: 16, BIN: 2, OCT: 8,
};
const CONST_TYPE: Record<string, Base> = { PI: "float", HALF_PI: "float", TWO_PI: "float", DEG_TO_RAD: "float", RAD_TO_DEG: "float" };

/** Built-in functions: argument count range, result type, whether they are part of the standard Arduino core. */
export const BUILTINS: Record<string, { min: number; max: number; ret: Base | "arg"; lib?: string }> = {
  pinMode: { min: 2, max: 2, ret: "void" }, digitalWrite: { min: 2, max: 2, ret: "void" }, digitalRead: { min: 1, max: 1, ret: "int16" },
  analogWrite: { min: 2, max: 2, ret: "void" }, analogRead: { min: 1, max: 1, ret: "int16" },
  pulseIn: { min: 2, max: 3, ret: "uint32" }, delay: { min: 1, max: 1, ret: "void" }, delayMicroseconds: { min: 1, max: 1, ret: "void" },
  millis: { min: 0, max: 0, ret: "uint32" }, micros: { min: 0, max: 0, ret: "uint32" },
  min: { min: 2, max: 2, ret: "arg" }, max: { min: 2, max: 2, ret: "arg" }, abs: { min: 1, max: 1, ret: "arg" }, constrain: { min: 3, max: 3, ret: "arg" },
  map: { min: 5, max: 5, ret: "int32" }, sq: { min: 1, max: 1, ret: "arg" },
  sqrt: { min: 1, max: 1, ret: "float" }, sin: { min: 1, max: 1, ret: "float" }, cos: { min: 1, max: 1, ret: "float" }, tan: { min: 1, max: 1, ret: "float" },
  atan2: { min: 2, max: 2, ret: "float" }, atan: { min: 1, max: 1, ret: "float" }, pow: { min: 2, max: 2, ret: "float" }, fabs: { min: 1, max: 1, ret: "float" },
  floor: { min: 1, max: 1, ret: "float" }, ceil: { min: 1, max: 1, ret: "float" }, round: { min: 1, max: 1, ret: "float" },
  random: { min: 1, max: 2, ret: "int32" }, randomSeed: { min: 1, max: 1, ret: "void" },
  tone: { min: 2, max: 3, ret: "void" }, noTone: { min: 1, max: 1, ret: "void" },
  // Simulation-only mission instruments (ProvingGround.h). Flagged in the compatibility report.
  beaconBearing: { min: 0, max: 0, ret: "float", lib: "ProvingGround.h" }, beaconDistance: { min: 0, max: 0, ret: "float", lib: "ProvingGround.h" },
  dockBearing: { min: 0, max: 0, ret: "float", lib: "ProvingGround.h" }, dockDistance: { min: 0, max: 0, ret: "float", lib: "ProvingGround.h" },
};
const SERIAL: Record<string, { min: number; max: number; ret: Base }> = {
  begin: { min: 1, max: 2, ret: "void" }, print: { min: 1, max: 2, ret: "uint16" }, println: { min: 0, max: 2, ret: "uint16" }, available: { min: 0, max: 0, ret: "int16" }, read: { min: 0, max: 0, ret: "int16" }, flush: { min: 0, max: 0, ret: "void" },
};
const SERVO: Record<string, { min: number; max: number; ret: Base }> = {
  attach: { min: 1, max: 3, ret: "uint8" }, write: { min: 1, max: 1, ret: "void" }, writeMicroseconds: { min: 1, max: 1, ret: "void" }, read: { min: 0, max: 0, ret: "int16" }, attached: { min: 0, max: 0, ret: "bool" }, detach: { min: 0, max: 0, ret: "void" },
};

// ---------------------------------------------------------------- code generation

/** One VM instruction. `a` and `b` are operands; `ty` is the C type the result is wrapped to; `line` maps back to the sketch. */
export interface Ins { op: string; a?: number | string; b?: number | string; ty?: Base; line: number }

export interface Program {
  code: Ins[];
  /** Entry points. */
  setup: number; loop: number;
  /** Initial values of global memory, and the type of every cell. */
  memory: number[]; types: Base[];
  globalsBytes: number;
  functions: { name: string; start: number; frame: number; params: Base[]; ret: Base; bytes: number }[];
  objects: string[];
  includes: string[];
  /** Lines that use simulation-only functions, for the compatibility report. */
  simOnlyLines: { line: number; what: string }[];
  warnings: CompileError[];
}
export type CompileResult = { ok: true; program: Program } | { ok: false; errors: CompileError[] };

interface Sym { addr: number; type: Base; size?: number; isConst: boolean; local: boolean; constVal?: number }

export function compileSketch(src: string): CompileResult {
  try {
    const p = new Parser(lex(src));
    const { globals, fns } = p.program();
    return { ok: true, program: new Gen(p, globals, fns).run() };
  } catch (e) {
    if (e instanceof Fail) return { ok: false, errors: [{ line: e.line, message: e.message }] };
    throw e;
  }
}

class Gen {
  code: Ins[] = [];
  memory: number[] = [];
  types: Base[] = [];
  globals = new Map<string, Sym>();
  scopes: Map<string, Sym>[] = [];
  fnInfo = new Map<string, { idx: number; fn: Fn }>();
  functions: Program["functions"] = [];
  frameSize = 0; frameMax = 0; frameBytes = 0; frameBytesMax = 0;
  loops: { brk: number[]; cont: number[] }[] = [];
  curFn: Fn | null = null;
  simOnly: { line: number; what: string }[] = [];
  warnings: CompileError[] = [];
  globalsBytes = 0;
  calls = new Map<string, Set<string>>();
  constructor(public p: Parser, public globalDecls: Decl[], public fns: Fn[]) {}

  emit(op: string, line: number, a?: number | string, b?: number | string, ty?: Base) { this.code.push({ op, a, b, ty, line }); return this.code.length - 1; }

  run(): Program {
    // Every function, including ones defined after use (the Arduino IDE generates prototypes for you).
    const defs = new Map<string, Fn>();
    for (const f of this.fns) {
      const prev = defs.get(f.name);
      if (BUILTINS[f.name] || f.name === "Serial") throw new Fail(f.line, `"${f.name}" is already an Arduino function; choose another name.`);
      if (prev && prev.body && f.body) throw new Fail(f.line, `Function ${f.name} is defined twice (overloading is not available).`);
      if (!prev || f.body) defs.set(f.name, f);
    }
    for (const f of defs.values()) if (!f.body) throw new Fail(f.line, `Function ${f.name} is declared but never defined.`);
    let k = 0; for (const f of defs.values()) this.fnInfo.set(f.name, { idx: k++, fn: f });
    if (!defs.has("setup")) throw new Fail(1, "Every sketch needs void setup() { ... }, even if it is empty.");
    if (!defs.has("loop")) throw new Fail(1, "Every sketch needs void loop() { ... }.");

    for (const d of this.globalDecls) this.declare(d, false);
    // Global initialisers run before setup(), like C++ static initialisation.
    const init = this.code.length;
    for (const d of this.globalDecls) if (d.init !== undefined && !(d.isConst && this.globals.get(d.name)?.constVal !== undefined)) this.initDecl(this.globals.get(d.name)!, d);
    this.emit("halt", 1);
    void init;
    const starts: number[] = [];
    for (const { fn } of this.fnInfo.values()) {
      starts.push(this.code.length);
      this.compileFn(fn);
    }
    const order = [...this.fnInfo.values()];
    for (const ins of this.code) if (ins.op === "call") ins.a = starts[ins.a as number];
    // Recursion makes stack use unbounded: warn, as a real Uno has 2 KB in total.
    for (const { fn } of order) if (this.reaches(fn.name, fn.name, new Set())) this.warnings.push({ line: fn.line, message: `${fn.name}() calls itself (directly or indirectly). Each call uses stack; on an Uno's 2 KB of SRAM deep recursion crashes the board.` });
    return {
      code: this.code, setup: starts[this.fnInfo.get("setup")!.idx], loop: starts[this.fnInfo.get("loop")!.idx],
      memory: this.memory, types: this.types, globalsBytes: this.globalsBytes,
      functions: this.functions, objects: [...this.p.objects].flatMap(([n, o]) => (o.count === null ? [n] : Array.from({ length: o.count }, (_, i) => `${n}[${i}]`))), includes: this.p.includes.map((x) => x.name),
      simOnlyLines: this.simOnly, warnings: this.warnings,
    };
  }
  reaches(from: string, target: string, seen: Set<string>): boolean {
    for (const c of this.calls.get(from) ?? []) { if (c === target) return true; if (!seen.has(c)) { seen.add(c); if (this.reaches(c, target, seen)) return true; } }
    return false;
  }

  declare(d: Decl, local: boolean): Sym {
    const scope = local ? this.scopes[this.scopes.length - 1] : this.globals;
    if (scope.has(d.name)) throw new Fail(d.line, `${d.name} is already declared here.`);
    if (BUILTINS[d.name] || CONSTANTS[d.name] !== undefined || this.p.objects.has(d.name)) throw new Fail(d.line, `"${d.name}" is already a name in Arduino; choose another.`);
    const n = d.size ?? 1;
    const bytes = SIZE[d.type] * n;
    let sym: Sym;
    if (!local || d.isStatic) {
      // Globals and static locals live in fixed memory.
      const addr = this.memory.length;
      for (let i = 0; i < n; i++) { this.memory.push(0); this.types.push(d.type); }
      sym = { addr, type: d.type, size: d.size, isConst: d.isConst, local: false };
      this.globalsBytes += bytes;
      if (local && d.isStatic && d.init !== undefined) {
        // Static locals are initialised once, before setup(): only constant initialisers are allowed for simplicity.
        if (Array.isArray(d.init)) d.init.forEach((e, i) => { this.memory[addr + i] = conv(constValue(e, d.line), d.type); });
        else this.memory[addr] = conv(constValue(d.init, d.line), d.type);
      }
    } else {
      sym = { addr: this.frameSize, type: d.type, size: d.size, isConst: d.isConst, local: true };
      this.frameSize += n; this.frameMax = Math.max(this.frameMax, this.frameSize);
      this.frameBytes += bytes; this.frameBytesMax = Math.max(this.frameBytesMax, this.frameBytes);
    }
    if (!local && d.isConst && d.size === undefined && d.init !== undefined && !Array.isArray(d.init)) {
      try { sym.constVal = conv(constValue(d.init, d.line), d.type); this.memory[sym.addr] = sym.constVal; } catch { /* runtime-initialised const */ }
    }
    scope.set(d.name, sym);
    return sym;
  }

  initDecl(sym: Sym, d: Decl) {
    if (Array.isArray(d.init)) {
      d.init.forEach((e, i) => { this.addrOf(sym, i, d.line); this.expr(e, d.type); this.emit("store", d.line, undefined, undefined, d.type); this.emit("pop", d.line); });
      // Remaining elements are zero, as C requires; locals must be zeroed explicitly.
      if (sym.local) for (let i = d.init.length; i < (d.size ?? 1); i++) { this.addrOf(sym, i, d.line); this.emit("push", d.line, 0); this.emit("store", d.line, undefined, undefined, d.type); this.emit("pop", d.line); }
    } else if (d.init !== undefined) { this.addrOf(sym, 0, d.line); this.expr(d.init, d.type); this.emit("store", d.line, undefined, undefined, d.type); this.emit("pop", d.line); }
    else if (sym.local) {
      // A real local without an initialiser holds whatever was in that RAM. The simulator zeroes it and warns once.
      for (let i = 0; i < (d.size ?? 1); i++) { this.addrOf(sym, i, d.line); this.emit("push", d.line, 0); this.emit("store", d.line, undefined, undefined, d.type); this.emit("pop", d.line); }
      if (d.size === undefined) this.warnings.push({ line: d.line, message: `${d.name} has no starting value. On a real board a local variable starts with leftover memory, not 0. Give it a value.` });
    }
  }
  addrOf(sym: Sym, offset: number, line: number) { this.emit(sym.local ? "laddr" : "push", line, sym.addr + offset); }

  lookup(name: string, line: number): Sym {
    for (let i = this.scopes.length - 1; i >= 0; i--) { const s = this.scopes[i].get(name); if (s) return s; }
    const g = this.globals.get(name);
    if (g) return g;
    if (this.p.objects.has(name)) throw new Fail(line, `${name} is a Servo; call its methods, such as ${name}.write(90).`);
    throw new Fail(line, `"${name}" was not declared in this scope.`);
  }

  compileFn(fn: Fn) {
    this.curFn = fn; this.frameSize = 0; this.frameMax = 0; this.frameBytes = 0; this.frameBytesMax = 0;
    this.scopes = [new Map()];
    for (const prm of fn.params) this.declare({ k: "decl", type: prm.type, name: prm.name, isStatic: false, isConst: false, line: fn.line }, true);
    const start = this.code.length;
    const enter = this.emit("enter", fn.line, 0, fn.params.length);
    this.stmt(fn.body!);
    if (fn.ret === "void") this.emit("ret", fn.line, 0);
    else { this.emit("push", fn.line, 0); this.emit("ret", fn.line, 1); }
    this.code[enter].a = this.frameMax;
    this.functions.push({ name: fn.name, start, frame: this.frameMax, params: fn.params.map((x) => x.type), ret: fn.ret, bytes: this.frameBytesMax + 2 });
  }

  stmt(s: Stmt): void {
    switch (s.k) {
      case "empty": return;
      case "block": { this.scopes.push(new Map()); const fs = this.frameSize, fb = this.frameBytes; for (const x of s.body) this.stmt(x); this.scopes.pop(); this.frameSize = fs; this.frameBytes = fb; return; }
      case "decl": { const sym = this.declare(s, true); if (!s.isStatic) this.initDecl(sym, s); return; }
      case "multi": for (const d of s.decls) this.stmt(d); return;
      case "expr": { const t = this.expr(s.e); if (t !== "void") this.emit("pop", s.line); return; }
      case "if": {
        this.cond(s.c); const jz = this.emit("jz", s.line);
        this.stmt(s.a);
        if (s.b) { const j = this.emit("jmp", s.line); this.code[jz].a = this.code.length; this.stmt(s.b); this.code[j].a = this.code.length; }
        else this.code[jz].a = this.code.length;
        return;
      }
      case "while": {
        const top = this.code.length; this.cond(s.c); const jz = this.emit("jz", s.line);
        this.loops.push({ brk: [], cont: [] }); this.stmt(s.body); const L = this.loops.pop()!;
        this.emit("tick", s.line); this.emit("jmp", s.line, top); this.code[jz].a = this.code.length;
        for (const b of L.brk) this.code[b].a = this.code.length; for (const c of L.cont) this.code[c].a = top;
        return;
      }
      case "do": {
        const top = this.code.length;
        this.loops.push({ brk: [], cont: [] }); this.stmt(s.body); const L = this.loops.pop()!;
        const ct = this.code.length; this.cond(s.c); this.emit("tick", s.line); this.emit("jnz", s.line, top);
        for (const b of L.brk) this.code[b].a = this.code.length; for (const c of L.cont) this.code[c].a = ct;
        return;
      }
      case "for": {
        this.scopes.push(new Map()); const fs = this.frameSize, fb = this.frameBytes;
        if (s.init) this.stmt(s.init);
        const top = this.code.length;
        let jz = -1;
        if (s.c) { this.cond(s.c); jz = this.emit("jz", s.line); }
        this.loops.push({ brk: [], cont: [] }); this.stmt(s.body); const L = this.loops.pop()!;
        const ct = this.code.length;
        if (s.step) { const t = this.expr(s.step); if (t !== "void") this.emit("pop", s.line); }
        this.emit("tick", s.line); this.emit("jmp", s.line, top);
        if (jz >= 0) this.code[jz].a = this.code.length;
        for (const b of L.brk) this.code[b].a = this.code.length; for (const c of L.cont) this.code[c].a = ct;
        this.scopes.pop(); this.frameSize = fs; this.frameBytes = fb;
        return;
      }
      case "switch": {
        const t = this.expr(s.e); if (!isInt(t)) throw new Fail(s.line, "switch needs a whole-number value, not a float.");
        const tests: number[] = [];
        for (const c of s.cases) if (c.value !== null) { this.emit("dup", c.line); this.emit("push", c.line, c.value); this.emit("bin", c.line, "==", undefined, "bool"); tests.push(this.emit("jnz", c.line)); } else tests.push(-1);
        const toDefault = this.emit("jmp", s.line);
        this.loops.push({ brk: [], cont: this.loops.length ? [] : [] });
        const bodies: number[] = [];
        for (const c of s.cases) { bodies.push(this.code.length); for (const x of c.body) this.stmt(x); }
        const L = this.loops.pop()!;
        const end = this.code.length; this.emit("pop", s.line);
        s.cases.forEach((c, i) => { if (tests[i] >= 0) this.code[tests[i]].a = bodies[i]; });
        const di = s.cases.findIndex((c) => c.value === null);
        this.code[toDefault].a = di >= 0 ? bodies[di] : end;
        for (const b of L.brk) this.code[b].a = end;
        // continue inside a switch belongs to the enclosing loop.
        if (L.cont.length) { if (!this.loops.length) throw new Fail(s.line, "continue is only allowed inside a loop."); this.loops[this.loops.length - 1].cont.push(...L.cont.map((c) => { this.code[c].op = "popjmp"; return c; })); }
        return;
      }
      case "break": { if (!this.loops.length) throw new Fail(s.line, "break is only allowed inside a loop or switch."); this.loops[this.loops.length - 1].brk.push(this.emit("jmp", s.line)); return; }
      case "continue": { if (!this.loops.length) throw new Fail(s.line, "continue is only allowed inside a loop."); this.loops[this.loops.length - 1].cont.push(this.emit("jmp", s.line)); return; }
      case "return": {
        const ret = this.curFn!.ret;
        if (s.e) { if (ret === "void") throw new Fail(s.line, `${this.curFn!.name}() is void, so it cannot return a value.`); this.expr(s.e, ret); this.emit("ret", s.line, 1); }
        else { if (ret !== "void") throw new Fail(s.line, `${this.curFn!.name}() must return a value.`); this.emit("ret", s.line, 0); }
        return;
      }
    }
  }

  cond(e: Expr) { const t = this.expr(e); if (t === "void") throw new Fail(e.line, "This has no value to test."); }

  /** Compiles an expression, leaving its value on the stack. With `want`, converts to that type. Returns the type. */
  expr(e: Expr, want?: Base): Base {
    const t = this.expr0(e);
    if (want && want !== t) {
      if (t === "void") throw new Fail(e.line, "This has no value.");
      this.emit("conv", e.line, undefined, undefined, want);
      if (t === "float" && isInt(want) && want !== "bool") { /* silent truncation is real C; no warning */ }
      return want;
    }
    return t;
  }

  expr0(e: Expr): Base {
    switch (e.k) {
      case "num": this.emit("push", e.line, e.v); return e.type;
      case "str": throw new Fail(e.line, "Text can only be printed, for example Serial.println(\"hello\").");
      case "var": {
        if (CONSTANTS[e.name] !== undefined && !this.isDeclared(e.name)) { this.emit("push", e.line, CONSTANTS[e.name]); return CONST_TYPE[e.name] ?? "int16"; }
        if (e.name === "Serial") throw new Fail(e.line, "Serial is used through its methods, such as Serial.println(x).");
        const s = this.lookup(e.name, e.line);
        if (s.size !== undefined) throw new Fail(e.line, `${e.name} is an array; use an element such as ${e.name}[0].`);
        if (s.constVal !== undefined) { this.emit("push", e.line, s.constVal); return s.type; }
        this.addrOf(s, 0, e.line); this.emit("load", e.line); return s.type;
      }
      case "idx": { const ty = this.elemAddr(e); this.emit("load", e.line); return ty; }
      case "cast": { const t = this.expr(e.e); if (t === "void") throw new Fail(e.line, "Cannot cast nothing."); this.emit("conv", e.line, undefined, undefined, e.type); return e.type; }
      case "un": {
        const t = this.expr(e.e);
        if (e.op === "+") { const p = promote(t); if (p !== t) this.emit("conv", e.line, undefined, undefined, p); return p; }
        if (e.op === "!") { this.emit("not", e.line); return "bool"; }
        if (e.op === "~") { if (!isInt(t)) throw new Fail(e.line, "~ needs a whole number."); const p = promote(t); this.emit("un", e.line, "~", undefined, p); return p; }
        const p = promote(t); this.emit("un", e.line, "-", undefined, p); return p;
      }
      case "tern": {
        this.cond(e.c); const jz = this.emit("jz", e.line);
        const ta = this.typeOf(e.a), tb = this.typeOf(e.b), t = ta === tb ? ta : common(ta, tb);
        this.expr(e.a, t); const j = this.emit("jmp", e.line); this.code[jz].a = this.code.length; this.expr(e.b, t); this.code[j].a = this.code.length;
        return t;
      }
      case "bin": {
        if (e.op === ",") { const t = this.expr(e.l); if (t !== "void") this.emit("pop", e.line); return this.expr(e.r); }
        if (e.op === "&&" || e.op === "||") {
          this.expr(e.l); this.emit("not", e.line); this.emit("not", e.line);
          this.emit("dup", e.line); const j = this.emit(e.op === "&&" ? "jz" : "jnz", e.line);
          this.emit("pop", e.line); this.expr(e.r); this.emit("not", e.line); this.emit("not", e.line);
          this.code[j].a = this.code.length; return "bool";
        }
        const tl = this.typeOf(e.l), tr = this.typeOf(e.r);
        if (tl === "void" || tr === "void") throw new Fail(e.line, "One side of this has no value.");
        if (["<<", ">>", "&", "|", "^", "%"].includes(e.op) && (tl === "float" || tr === "float")) throw new Fail(e.line, `${e.op} needs whole numbers, not floats.`);
        if (e.op === "<<" || e.op === ">>") { const p = promote(tl); this.expr(e.l, p); this.expr(e.r, promote(tr)); this.emit("bin", e.line, e.op, undefined, p); return p; }
        const c = common(tl, tr);
        this.expr(e.l, c); this.expr(e.r, c);
        const cmp = ["==", "!=", "<", ">", "<=", ">="].includes(e.op);
        this.emit("bin", e.line, e.op, c, cmp ? "bool" : c);
        if (cmp && isUnsigned(c) !== isUnsigned(tl) && isInt(tl) && tl !== "bool" && rank[tl] >= rank.int16 && e.r.k !== "num" && e.l.k !== "num") this.warnings.push({ line: e.line, message: "Comparing signed and unsigned numbers: a negative value becomes a huge positive one. Cast one side." });
        return cmp ? "bool" : c;
      }
      case "assign": {
        const tt = e.target.k === "idx" ? this.elemAddr(e.target) : this.varAddr(e.target);
        if (e.op === "=") { this.expr(e.value, tt); }
        else {
          const op = e.op.slice(0, -1);
          this.emit("dup", e.line); this.emit("load", e.line);
          const tv = this.typeOf(e.value);
          if (["<<", ">>", "&", "|", "^", "%"].includes(op) && (tt === "float" || tv === "float")) throw new Fail(e.line, `${e.op} needs whole numbers, not floats.`);
          const c = op === "<<" || op === ">>" ? promote(tt) : common(tt, tv);
          if (c !== tt) this.emit("conv", e.line, undefined, undefined, c);
          this.expr(e.value, op === "<<" || op === ">>" ? promote(tv) : c);
          this.emit("bin", e.line, op, c, c);
        }
        this.emit("store", e.line, undefined, undefined, tt);
        return tt;
      }
      case "inc": {
        const tt = e.target.k === "idx" ? this.elemAddr(e.target) : this.varAddr(e.target);
        this.emit("inc", e.line, e.op === "++" ? 1 : -1, e.pre ? 1 : 0, tt);
        return tt;
      }
      case "call": return this.call(e);
      case "mcall": return this.mcall(e);
    }
  }

  isDeclared(name: string) { return this.scopes.some((s) => s.has(name)) || this.globals.has(name); }

  varAddr(e: Expr): Base {
    if (e.k !== "var") throw new Fail(e.line, "Expected a variable.");
    if (CONSTANTS[e.name] !== undefined && !this.isDeclared(e.name)) throw new Fail(e.line, `${e.name} is a built-in constant and cannot be changed.`);
    const s = this.lookup(e.name, e.line);
    if (s.size !== undefined) throw new Fail(e.line, `${e.name} is an array; assign to an element such as ${e.name}[0].`);
    if (s.isConst) throw new Fail(e.line, `${e.name} is const and cannot be changed.`);
    this.addrOf(s, 0, e.line); return s.type;
  }
  elemAddr(e: Extract<Expr, { k: "idx" }>): Base {
    const s = this.lookup(e.name, e.line);
    if (s.size === undefined) throw new Fail(e.line, `${e.name} is not an array.`);
    this.addrOf(s, 0, e.line);
    const t = this.expr(e.index);
    if (!isInt(t)) throw new Fail(e.line, "An array index must be a whole number.");
    this.emit("index", e.line, s.size, e.name);
    return s.type;
  }

  /** The type an expression would have, without emitting code. */
  typeOf(e: Expr): Base {
    const save = this.code.length, w = this.warnings.length, so = this.simOnly.length;
    const t = this.expr0(e);
    this.code.length = save; this.warnings.length = w; this.simOnly.length = so;
    return t;
  }

  call(e: Extract<Expr, { k: "call" }>): Base {
    if (e.name === "F" && e.args.length === 1 && e.args[0].k === "str") throw new Fail(e.line, "F(\"...\") can only be printed, for example Serial.println(F(\"hello\")).");
    const user = this.fnInfo.get(e.name);
    if (user) {
      const fn = user.fn;
      if (e.args.length !== fn.params.length) throw new Fail(e.line, `${e.name}() takes ${fn.params.length} argument${fn.params.length === 1 ? "" : "s"}, not ${e.args.length}.`);
      e.args.forEach((a, i) => this.expr(a, fn.params[i].type));
      if (this.curFn) { const set = this.calls.get(this.curFn.name) ?? new Set(); set.add(e.name); this.calls.set(this.curFn.name, set); }
      if (e.name === "setup" || e.name === "loop") this.warnings.push({ line: e.line, message: `Calling ${e.name}() yourself is unusual; the board already calls it.` });
      this.emit("call", e.line, user.idx, e.args.length);
      return fn.ret;
    }
    const b = BUILTINS[e.name];
    if (!b) throw new Fail(e.line, `"${e.name}" was not declared in this scope.${/^(Serial|serial)/.test(e.name) ? " Did you mean Serial.println()?" : ""}`);
    if (b.lib && !this.p.includes.some((x) => x.name === b.lib)) throw new Fail(e.line, `${e.name}() comes from ${b.lib}. Add #include <${b.lib}> at the top.`);
    if (b.lib) this.simOnly.push({ line: e.line, what: `${e.name}()` });
    if (e.args.length < b.min || e.args.length > b.max) throw new Fail(e.line, `${e.name}() takes ${b.min === b.max ? b.min : `${b.min} to ${b.max}`} arguments, not ${e.args.length}.`);
    let ret: Base = b.ret === "arg" ? "int16" : b.ret;
    if (b.ret === "arg") {
      const ts = e.args.map((a) => this.typeOf(a));
      ret = e.name === "constrain" ? ts.slice(1).reduce((x, y) => common(x, y), ts[0]) : ts.reduce((x, y) => common(x, y), ts[0]);
      if (e.name === "abs" || e.name === "sq") ret = promote(ts[0]);
      e.args.forEach((a) => this.expr(a, ret));
    } else if (["sqrt", "sin", "cos", "tan", "atan2", "atan", "pow", "fabs", "floor", "ceil", "round"].includes(e.name)) e.args.forEach((a) => this.expr(a, "float"));
    else if (e.name === "map") e.args.forEach((a) => this.expr(a, "int32"));
    else if (e.name === "random") e.args.forEach((a) => this.expr(a, "int32"));
    else if (e.name === "pulseIn") { this.expr(e.args[0], "uint8"); this.expr(e.args[1], "uint8"); if (e.args[2]) this.expr(e.args[2], "uint32"); else this.emit("push", e.line, 1000000); }
    else if (e.name === "delay" || e.name === "delayMicroseconds" || e.name === "randomSeed") this.expr(e.args[0], "uint32");
    else if (e.name === "tone") { this.expr(e.args[0], "uint8"); this.expr(e.args[1], "uint16"); if (e.args[2]) this.expr(e.args[2], "uint32"); else this.emit("push", e.line, 0); }
    else e.args.forEach((a) => this.expr(a, "int16"));
    const n = e.name === "pulseIn" || e.name === "tone" ? b.max : e.args.length;
    this.emit("builtin", e.line, e.name, n, ret);
    return ret;
  }

  mcall(e: Extract<Expr, { k: "mcall" }>): Base {
    if (e.obj === "Serial") {
      const m = SERIAL[e.method];
      if (!m) throw new Fail(e.line, `Serial has no method ${e.method}() here. Available: ${Object.keys(SERIAL).join(", ")}.`);
      if (e.args.length < m.min || e.args.length > m.max) throw new Fail(e.line, `Serial.${e.method}() takes ${m.min === m.max ? m.min : `${m.min} to ${m.max}`} arguments.`);
      if (e.method === "print" || e.method === "println") {
        const a = e.args[0];
        if (!a) { this.emit("serial", e.line, e.method, ""); return m.ret; }
        const text = a.k === "str" ? a.v : a.k === "call" && a.name === "F" && a.args.length === 1 && a.args[0].k === "str" ? a.args[0].v : null;
        if (text !== null) { if (e.args[1]) throw new Fail(e.line, "Text takes no second argument."); this.emit("serial", e.line, e.method, text); return m.ret; }
        const t = this.expr(a);
        if (t === "void") throw new Fail(e.line, "This has nothing to print.");
        if (e.args[1]) this.expr(e.args[1], "int16"); else this.emit("push", e.line, t === "float" ? 2 : 10);
        this.emit("serialv", e.line, e.method, t === "float" ? "f" : isUnsigned(t) ? "u" : "i");
        return m.ret;
      }
      if (e.method === "begin") { this.expr(e.args[0], "uint32"); this.emit("builtin", e.line, "Serial.begin", 1, "void"); return "void"; }
      this.emit("builtin", e.line, `Serial.${e.method}`, 0, m.ret);
      return m.ret;
    }
    if (this.p.objects.has(e.obj)) {
      if (!this.p.includes.some((x) => x.name === "Servo.h")) throw new Fail(e.line, "Servo needs #include <Servo.h> at the top.");
      const m = SERVO[e.method];
      if (!m) throw new Fail(e.line, `Servo has no method ${e.method}(). Available: ${Object.keys(SERVO).join(", ")}.`);
      if (e.args.length < m.min || e.args.length > m.max) throw new Fail(e.line, `${e.obj}.${e.method}() takes ${m.min === m.max ? m.min : `${m.min} to ${m.max}`} argument${m.max === 1 ? "" : "s"}.`);
      const o = this.p.objects.get(e.obj)!;
      if (o.count !== null && !e.index) throw new Fail(e.line, `${e.obj} is an array of Servos; use an element such as ${e.obj}[0].${e.method}().`);
      if (o.count === null && e.index) throw new Fail(e.line, `${e.obj} is a single Servo, not an array.`);
      for (let i = 0; i < m.max; i++) { if (e.args[i]) this.expr(e.args[i], "int16"); else this.emit("push", e.line, i === 1 ? 544 : 2400); }
      if (e.index) {
        if (!isInt(this.expr(e.index))) throw new Fail(e.line, "An array index must be a whole number.");
        this.emit("servo", e.line, e.method, `${o.base}:${o.count}:${e.obj}`, m.ret);
      } else this.emit("servo", e.line, e.method, o.base, m.ret);
      return m.ret;
    }
    throw new Fail(e.line, `"${e.obj}" was not declared in this scope.`);
  }
}
