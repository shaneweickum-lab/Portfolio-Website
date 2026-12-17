/**
 * A simulated Arduino Uno R3 running a compiled sketch, wired to robot hardware. Time is simulated in microseconds:
 * every instruction costs an ESTIMATED amount of time (see COST), and delay(), delayMicroseconds() and pulseIn() wait
 * the way they do on a board. This is not cycle-accurate AVR emulation; the costs are rough figures chosen to teach the
 * right instincts (floats and analogRead are slow on an 8-bit chip, digital pins are fast). They are listed as
 * estimates in docs/component-fidelity-audit.md and are open to calibration against a real board.
 */
import { conv, SIZE, type Base, type Ins, type Program } from "./compiler";
import { makeRng } from "../../robotics/rng";

/** Where each device is plugged in. Pin numbers are Arduino Uno pin numbers (A0 = 14). */
export interface Wiring {
  /** L298N dual H-bridge: motor A is the left side, motor B the right. ENA and ENB must be PWM pins for speed control. */
  l298n?: { ena: number; in1: number; in2: number; enb: number; in3: number; in4: number };
  /** HC-SR04 ultrasonic ranger: 10 µs pulse on TRIG starts a measurement; ECHO stays HIGH for the round-trip time. */
  hcsr04?: { trig: number; echo: number };
  /** A normally open bump switch between the pin and GND: use INPUT_PULLUP, and it reads LOW when pressed. */
  bump?: { pin: number };
}
export const DEFAULT_WIRING: Required<Wiring> = {
  l298n: { ena: 5, in1: 7, in2: 8, enb: 6, in3: 9, in4: 10 },
  hcsr04: { trig: 12, echo: 11 },
  bump: { pin: 2 },
};
export const PWM_PINS = [3, 5, 6, 9, 10, 11];
export const SRAM_BYTES = 2048;
/** Estimated RAM the Arduino core itself uses (Serial buffers, millis counters and so on) before your variables. */
export const CORE_RAM = 184;

/** What the board can ask of the simulated world at the moment it asks. Distances in centimetres. */
export interface WorldPort {
  /** Distance from the ultrasonic transducer to the first echoing surface inside its beam, or null for no echo. */
  echoCm(): number | null;
  bumped(): boolean;
  beacon(): { bearing: number; distCm: number } | null;
  dock(): { bearing: number; distCm: number } | null;
}

/** Estimated time per instruction or call, in microseconds (16 MHz ATmega328P). Estimates, not measurements. */
const COST = {
  op: 0.25, floatAdd: 8, floatMul: 10, floatDiv: 30, longMul: 2, longDiv: 40, intDiv: 14, math: 120,
  digitalWrite: 4, digitalRead: 4, pinMode: 4, analogWrite: 6, analogRead: 112, timeRead: 2, call: 1.5, loopOverhead: 2,
};
const SPEED_OF_SOUND = 343; // m/s in air at about 20 °C
const ECHO_DELAY_US = 450; // estimate: time from the trigger falling to ECHO rising (module dependent)
const HC_MIN_CM = 2, HC_MAX_CM = 400; // provisional, pending a cited datasheet
/** Below this PWM duty a small geared DC motor typically will not overcome friction (estimate). */
export const MOTOR_DEADBAND = 0.25;

export interface SerialLine { t: number; text: string }
export interface BoardStatus { crashed: string | null; ramPeak: number; approxTicks: number; notes: string[] }

interface Frame { retPc: number; fp: number; sp: number; size: number; bytes: number }

export class Uno {
  private mem: number[];
  private memType: Base[];
  private stack: number[] = [];
  private frames: Frame[] = [];
  private pc = 0;
  private phase: "init" | "setup" | "loop" = "init";
  /** Simulated time in microseconds since power-on. */
  clock = 0;
  private stackBytes = 0;
  private fp = 0;
  private globalsEnd: number;
  private fnByStart = new Map<number, Program["functions"][number]>();
  // Pins.
  readonly mode = new Array<number>(20).fill(0); // 0 INPUT, 1 OUTPUT, 2 INPUT_PULLUP
  readonly level = new Array<number>(20).fill(0);
  readonly duty = new Array<number | null>(20).fill(null);
  private servos: { pin: number | null; us: number; min: number; max: number }[];
  // HC-SR04 state.
  private trigRise = -1;
  private echo: { start: number; end: number } | null = null;
  private busyUntil = -1;
  // Serial.
  private serialBaud = 0;
  private lineBuf = "";
  readonly serial: SerialLine[] = [];
  private rng;
  readonly status: BoardStatus = { crashed: null, ramPeak: 0, approxTicks: 0, notes: [] };
  private noted = new Set<string>();

  constructor(private prog: Program, readonly wiring: Wiring, seed: number, private world: WorldPort) {
    this.mem = prog.memory.slice();
    this.memType = prog.types.slice();
    this.globalsEnd = this.mem.length;
    for (const f of prog.functions) this.fnByStart.set(f.start, f);
    this.servos = prog.objects.map(() => ({ pin: null, us: 1500, min: 544, max: 2400 }));
    this.rng = makeRng(seed ^ 0x51ab);
    this.status.ramPeak = CORE_RAM + prog.globalsBytes;
    if (this.status.ramPeak > SRAM_BYTES) this.crash(`Out of SRAM: your global variables need ${prog.globalsBytes} bytes, and the Uno has ${SRAM_BYTES} bytes in total (about ${SRAM_BYTES - CORE_RAM} free for your sketch).`);
  }

  private note(key: string, text: string) { if (!this.noted.has(key)) { this.noted.add(key); this.status.notes.push(text); } }
  private crash(why: string) {
    if (this.status.crashed) return;
    this.status.crashed = why;
    // A crashed board resets: every pin goes back to an input, so the motor driver sees nothing.
    this.mode.fill(0); this.level.fill(0); this.duty.fill(null);
  }

  /** Runs the sketch until `untilUs` of simulated time. Returns false once the board has crashed. */
  run(untilUs: number, opBudget = 20000): boolean {
    if (this.status.crashed) return false;
    let ops = 0;
    try {
      while (this.clock < untilUs) {
        if (++ops > opBudget) {
          // The sketch is running flat out (no delay, no pulseIn). The simulator samples the robot 20 times a second,
          // so it fast-forwards the rest of this slice with the outputs held. Real timing between samples is lost.
          this.status.approxTicks++;
          this.clock = untilUs;
          break;
        }
        this.step();
        if (this.status.crashed) return false;
      }
    } catch (e) {
      if (e instanceof BoardFault) { this.crash(e.message); return false; }
      throw e;
    }
    return true;
  }

  private callFn(start: number) {
    const f = this.fnByStart.get(start)!;
    this.frames.push({ retPc: -1, fp: this.fp, sp: this.stack.length, size: 0, bytes: f.bytes });
    this.pc = start;
  }

  private step() {
    if (this.frames.length === 0 && this.phase !== "init") {
      // The Arduino core's main(): setup() once, then loop() forever.
      if (this.phase === "setup") { this.callFn(this.prog.setup); this.phase = "loop"; }
      else { this.clock += COST.loopOverhead; this.callFn(this.prog.loop); }
      this.enterFrameBytes(this.frames[this.frames.length - 1].bytes);
      return;
    }
    const ins: Ins = this.prog.code[this.pc++];
    this.clock += COST.op;
    const S = this.stack;
    switch (ins.op) {
      case "halt": this.phase = "setup"; return;
      case "push": S.push(ins.a as number); return;
      case "pop": S.pop(); return;
      case "dup": S.push(S[S.length - 1]); return;
      case "laddr": S.push(this.fp + (ins.a as number)); return;
      case "load": { const a = S.pop()!; S.push(this.mem[a]); return; }
      case "store": { const v = conv(S.pop()!, ins.ty!); const a = S.pop()!; this.mem[a] = v; S.push(v); return; }
      case "index": {
        const i = S.pop()!, base = S.pop()!, n = ins.a as number;
        if (i < 0 || i >= n) throw new BoardFault(`Line ${ins.line}: ${ins.b}[${i}] is outside the array (it has ${n} elements, 0 to ${n - 1}). On a real Uno this silently overwrites other memory; the simulator stops instead.`);
        S.push(base + i); return;
      }
      case "inc": {
        const a = S.pop()!, old = this.mem[a], nv = conv(old + (ins.a as number), ins.ty!);
        this.mem[a] = nv; S.push(ins.b ? nv : old); if (ins.ty === "float") this.clock += COST.floatAdd; return;
      }
      case "conv": { const v = S.pop()!; S.push(conv(v, ins.ty!)); return; }
      case "not": S.push(S.pop()! ? 0 : 1); return;
      case "un": { const v = S.pop()!; S.push(conv(ins.a === "~" ? ~v : -v, ins.ty!)); return; }
      case "bin": { const r = S.pop()!, l = S.pop()!; S.push(this.bin(ins, l, r)); return; }
      case "jmp": this.pc = ins.a as number; return;
      case "popjmp": S.pop(); this.pc = ins.a as number; return;
      case "jz": if (!S.pop()) this.pc = ins.a as number; return;
      case "jnz": if (S.pop()) this.pc = ins.a as number; return;
      case "tick": return;
      case "call": {
        const n = ins.b as number;
        const args = S.splice(S.length - n, n);
        this.frames.push({ retPc: this.pc, fp: this.fp, sp: S.length, size: 0, bytes: this.fnByStart.get(ins.a as number)!.bytes });
        S.push(...args);
        this.pc = ins.a as number;
        this.clock += COST.call;
        this.enterFrameBytes(this.frames[this.frames.length - 1].bytes);
        return;
      }
      case "enter": {
        const size = ins.a as number, np = ins.b as number;
        const fr = this.frames[this.frames.length - 1];
        const args = np ? S.splice(S.length - np, np) : [];
        this.fp = this.mem.length;
        fr.size = size;
        const f = this.fnByStart.get(this.pc - 1);
        for (let i = 0; i < size; i++) { this.mem.push(i < np ? args[i] : 0); this.memType.push(f?.params[i] ?? "int16"); }
        return;
      }
      case "ret": {
        const v = ins.a ? S.pop()! : undefined;
        const fr = this.frames.pop()!;
        this.mem.length -= fr.size; this.memType.length = this.mem.length;
        this.stackBytes -= fr.bytes;
        S.length = fr.sp;
        this.fp = fr.fp;
        if (v !== undefined) S.push(v);
        if (fr.retPc < 0) { S.length = 0; return; } // setup() or loop() returned to the core
        this.pc = fr.retPc;
        return;
      }
      case "builtin": return this.builtin(ins);
      case "serial": { this.print(ins.a === "println" ? `${ins.b}\n` : String(ins.b), ins); S.push(String(ins.b).length); return; }
      case "serialv": {
        const digits = S.pop()!, v = S.pop()!;
        let text: string;
        if (ins.b === "f") text = Number.isFinite(v) ? v.toFixed(Math.max(0, Math.min(7, digits))) : Number.isNaN(v) ? "nan" : "inf";
        else text = digits === 16 ? (v >>> 0).toString(16).toUpperCase() : digits === 2 ? (v >>> 0).toString(2) : digits === 8 ? (v >>> 0).toString(8) : String(v);
        if (ins.b === "u" && digits === 10) text = String(v);
        this.print(ins.a === "println" ? `${text}\n` : text, ins);
        S.push(text.length); return;
      }
      case "servo": return this.servo(ins);
      default: throw new Error(`Unknown instruction ${ins.op}`);
    }
  }

  private enterFrameBytes(b: number) {
    this.stackBytes += b;
    const used = CORE_RAM + this.prog.globalsBytes + this.stackBytes;
    if (used > this.status.ramPeak) this.status.ramPeak = used;
    if (used > SRAM_BYTES) throw new BoardFault(`Stack overflow: the sketch needed about ${used} bytes of SRAM and the Uno has ${SRAM_BYTES}. Deep or endless recursion, or big local arrays, cause this. A real board crashes or resets.`);
    if (this.frames.length > 400) throw new BoardFault("Stack overflow: functions called too deeply (endless recursion?).");
  }

  private bin(ins: Ins, l: number, r: number): number {
    const t = ins.b as Base, op = ins.a as string, out = ins.ty!;
    const fl = t === "float";
    switch (op) {
      case "+": case "-": this.clock += fl ? COST.floatAdd : 0; return conv(op === "+" ? l + r : l - r, out);
      case "*": this.clock += fl ? COST.floatMul : SIZE[t] === 4 ? COST.longMul : 0; return conv(fl ? Math.fround(l) * Math.fround(r) : bigMul(l, r, out), out);
      case "/": case "%": {
        if (!fl && r === 0) throw new BoardFault(`Line ${ins.line}: division by zero. On a real Uno this gives a meaningless number and the robot carries on with it.`);
        this.clock += fl ? COST.floatDiv : SIZE[t] === 4 ? COST.longDiv : COST.intDiv;
        if (op === "%") return conv(l % r, out);
        return conv(fl ? l / r : Math.trunc(l / r), out);
      }
      case "==": return l === r ? 1 : 0; case "!=": return l !== r ? 1 : 0;
      case "<": return l < r ? 1 : 0; case ">": return l > r ? 1 : 0; case "<=": return l <= r ? 1 : 0; case ">=": return l >= r ? 1 : 0;
      case "&": return conv(Number(BigInt.asUintN(32, BigInt(l)) & BigInt.asUintN(32, BigInt(r))), out);
      case "|": return conv(Number(BigInt.asUintN(32, BigInt(l)) | BigInt.asUintN(32, BigInt(r))), out);
      case "^": return conv(Number(BigInt.asUintN(32, BigInt(l)) ^ BigInt.asUintN(32, BigInt(r))), out);
      case "<<": return conv(r >= 32 ? 0 : Number(BigInt.asUintN(32, BigInt(l) << BigInt(r))), out);
      case ">>": return conv(r >= 32 ? (l < 0 ? -1 : 0) : Math.floor(l / 2 ** r), out);
    }
    throw new Error(`Unknown operator ${op}`);
  }

  private print(text: string, ins: Ins) {
    if (!this.serialBaud) { this.note("nobegin", `Line ${ins.line}: Serial.print() before Serial.begin(). On a real board nothing would appear in the Serial Monitor.`); return; }
    // Sending takes time: about 10 bits per character at the chosen baud rate (the 64-byte buffer is ignored here).
    this.clock += (text.length * 10 * 1e6) / this.serialBaud;
    for (const ch of text) {
      if (ch === "\n") { if (this.serial.length < 2000) this.serial.push({ t: this.clock / 1e6, text: this.lineBuf.replace(/\r/g, "") }); this.lineBuf = ""; }
      else if (this.lineBuf.length < 200) this.lineBuf += ch;
    }
  }

  private pinCheck(p: number, ins: Ins, what: string) {
    if (!Number.isInteger(p) || p < 0 || p > 19) throw new BoardFault(`Line ${ins.line}: ${what}(${p}): the Uno has pins 0 to 13 and A0 to A5 (14 to 19).`);
    if (p <= 1) this.note(`serialpin${p}`, `Line ${ins.line}: pins 0 and 1 are the Uno's USB serial lines. Using them for other things clashes with Serial and uploading.`);
  }

  private builtin(ins: Ins) {
    const name = ins.a as string, n = ins.b as number, S = this.stack;
    const args = n ? S.splice(S.length - n, n) : [];
    const ret = (v: number) => { if (ins.ty !== "void") S.push(conv(v, ins.ty!)); };
    switch (name) {
      case "pinMode": { this.pinCheck(args[0], ins, name); this.clock += COST.pinMode; this.mode[args[0]] = args[1] === 1 ? 1 : args[1] === 2 ? 2 : 0; if (args[1] !== 1) this.duty[args[0]] = null; return ret(0); }
      case "digitalWrite": {
        const p = args[0]; this.pinCheck(p, ins, name); this.clock += COST.digitalWrite;
        if (this.mode[p] !== 1) {
          // On an AVR, writing HIGH to an input turns on its pull-up; it does not drive the pin.
          this.note(`nomode${p}`, `Line ${ins.line}: digitalWrite(${p}, ...) but pin ${p} was never set with pinMode(${p}, OUTPUT). It is not driving anything.`);
          if (this.mode[p] === 0 && args[1]) this.mode[p] = 2; else if (this.mode[p] === 2 && !args[1]) this.mode[p] = 0;
          return ret(0);
        }
        this.duty[p] = null;
        this.setLevel(p, args[1] ? 1 : 0);
        return ret(0);
      }
      case "digitalRead": { const p = args[0]; this.pinCheck(p, ins, name); this.clock += COST.digitalRead; return ret(this.readPin(p)); }
      case "analogWrite": {
        const p = args[0]; this.pinCheck(p, ins, name); this.clock += COST.analogWrite;
        this.mode[p] = 1; // analogWrite sets the pin to OUTPUT itself
        const v = Math.max(0, Math.min(255, args[1]));
        const timer1Lost = (p === 9 || p === 10) && this.servos.some((s) => s.pin !== null);
        if (!PWM_PINS.includes(p) || timer1Lost) {
          if (timer1Lost) this.note("timer1", `Line ${ins.line}: the Servo library uses Timer1, so analogWrite() on pins 9 and 10 stops working once a servo is attached.`);
          else this.note(`nopwm${p}`, `Line ${ins.line}: pin ${p} cannot do PWM (on an Uno only 3, 5, 6, 9, 10 and 11 can). analogWrite() just switches it fully on (128 and up) or off.`);
          this.duty[p] = null; this.setLevel(p, v >= 128 ? 1 : 0); return ret(0);
        }
        this.duty[p] = v === 0 || v === 255 ? null : v; this.setLevel(p, v >= 128 ? 1 : 0); if (v === 0) this.setLevel(p, 0); if (v === 255) this.setLevel(p, 1);
        return ret(0);
      }
      case "analogRead": {
        const p = args[0] < 14 && args[0] >= 0 && args[0] <= 5 ? args[0] + 14 : args[0];
        if (p < 14 || p > 19) throw new BoardFault(`Line ${ins.line}: analogRead(${args[0]}) needs an analog pin, A0 to A5.`);
        this.clock += COST.analogRead;
        this.note(`float${p}`, `Line ${ins.line}: nothing is connected to A${p - 14}, so analogRead() returns electrical noise, as a floating pin does on a real board.`);
        return ret(Math.round(250 + this.rng.next() * 300));
      }
      case "pulseIn": return ret(this.pulseIn(args[0], args[1], args[2], ins));
      case "delay": { this.clock += Math.max(0, args[0]) * 1000; return ret(0); }
      case "delayMicroseconds": { const us = args[0] & 0xffff; this.clock += us; return ret(0); }
      case "millis": { this.clock += COST.timeRead; return ret(Math.floor(this.clock / 1000)); }
      case "micros": { this.clock += COST.timeRead; return ret(Math.floor(this.clock / 4) * 4); } // 4 µs resolution on a 16 MHz Uno
      case "min": return ret(Math.min(args[0], args[1]));
      case "max": return ret(Math.max(args[0], args[1]));
      case "abs": return ret(Math.abs(args[0]));
      case "sq": return ret(args[0] * args[0]);
      case "constrain": return ret(Math.min(Math.max(args[0], args[1]), args[2]));
      case "map": { if (args[2] === args[1]) throw new BoardFault(`Line ${ins.line}: map() with fromLow equal to fromHigh divides by zero.`); this.clock += COST.longDiv; return ret(Math.trunc(((args[0] - args[1]) * (args[4] - args[3])) / (args[2] - args[1])) + args[3]); }
      case "sqrt": case "sin": case "cos": case "tan": case "atan": case "fabs": case "floor": case "ceil": case "round": {
        this.clock += COST.math; const f = (Math as unknown as Record<string, (x: number) => number>)[name === "fabs" ? "abs" : name]; return ret(f(args[0]));
      }
      case "atan2": this.clock += COST.math; return ret(Math.atan2(args[0], args[1]));
      case "pow": this.clock += COST.math * 2; return ret(Math.pow(args[0], args[1]));
      case "random": { const [lo, hi] = n === 1 ? [0, args[0]] : [args[0], args[1]]; return ret(hi <= lo ? lo : lo + Math.floor(this.rng.next() * (hi - lo))); }
      case "randomSeed": return ret(0);
      case "tone": case "noTone": return ret(0);
      case "Serial.begin": { this.serialBaud = args[0] > 0 ? args[0] : 9600; return ret(0); }
      case "Serial.available": case "Serial.read": return ret(name === "Serial.read" ? -1 : 0);
      case "Serial.flush": return ret(0);
      case "beaconBearing": { const b = this.world.beacon(); return ret(b ? b.bearing : 0); }
      case "beaconDistance": { const b = this.world.beacon(); return ret(b ? b.distCm : 0); }
      case "dockBearing": { const b = this.world.dock(); return ret(b ? b.bearing : 0); }
      case "dockDistance": { const b = this.world.dock(); return ret(b ? b.distCm : 9999); }
    }
    throw new Error(`Unknown built-in ${name}`);
  }

  private setLevel(p: number, v: number) {
    const was = this.level[p];
    this.level[p] = v;
    const hc = this.wiring.hcsr04;
    if (hc && p === hc.trig) {
      if (!was && v) this.trigRise = this.clock;
      if (was && !v && this.trigRise >= 0) {
        const width = this.clock - this.trigRise;
        this.trigRise = -1;
        if (width < 10) { this.note("shorttrig", `The HC-SR04 needs a trigger pulse of at least 10 µs; this one was about ${width.toFixed(1)} µs, so it was ignored. Use delayMicroseconds(10) between HIGH and LOW.`); return; }
        if (this.clock < this.busyUntil) return; // still ranging: a new trigger is ignored
        const cm = this.world.echoCm();
        if (cm === null || cm < HC_MIN_CM || cm > HC_MAX_CM) { this.echo = null; this.busyUntil = this.clock + 38000; return; }
        const roundTrip = (2 * (cm / 100)) / SPEED_OF_SOUND * 1e6;
        const start = this.clock + ECHO_DELAY_US;
        this.echo = { start, end: start + roundTrip };
        this.busyUntil = this.echo.end;
      }
    }
  }

  private readPin(p: number): number {
    if (this.mode[p] === 1) return this.level[p];
    const hc = this.wiring.hcsr04, bump = this.wiring.bump;
    if (hc && p === hc.echo) return this.echo && this.clock >= this.echo.start && this.clock < this.echo.end ? 1 : 0;
    if (bump && p === bump.pin) {
      if (this.mode[p] !== 2) { this.note("floatbump", `Pin ${p} reads the bump switch without INPUT_PULLUP. With nothing pulling it up, an open switch reads random HIGHs and LOWs.`); if (!this.world.bumped()) return this.rng.next() < 0.5 ? 1 : 0; }
      return this.world.bumped() ? 0 : 1;
    }
    if (this.mode[p] === 2) return 1;
    return this.rng.next() < 0.5 ? 1 : 0; // a floating input
  }

  private pulseIn(pin: number, state: number, timeout: number, ins: Ins): number {
    const hc = this.wiring.hcsr04;
    const t0 = this.clock;
    if (hc && pin === hc.echo && state === 1 && this.mode[pin] !== 1) {
      const e = this.echo;
      // pulseIn waits for the pin to go HIGH, then times how long it stays HIGH. A pulse already in progress is skipped.
      if (e && t0 <= e.start && e.start - t0 <= timeout) {
        this.clock = e.end + 3;
        this.echo = null;
        return Math.round(e.end - e.start);
      }
      if (e && t0 > e.start && t0 < e.end) this.note("latepulse", `Line ${ins.line}: pulseIn() started after the echo had begun, so it missed that pulse and timed out. Call pulseIn() straight after the trigger.`);
    } else if (hc && pin === hc.echo && this.mode[pin] === 1) this.note("echoout", `Line ${ins.line}: the ECHO pin ${pin} is set as an OUTPUT; it must be an INPUT to read the sensor.`);
    this.clock = t0 + Math.max(0, timeout);
    return 0;
  }

  private servo(ins: Ins) {
    const method = ins.a as string, S = this.stack;
    let idx: number;
    if (typeof ins.b === "string") {
      const [base, count, name] = ins.b.split(":"), i = S.pop()!;
      if (i < 0 || i >= Number(count)) throw new BoardFault(`Line ${ins.line}: ${name}[${i}] is outside the array (it has ${count} servos, 0 to ${Number(count) - 1}). On a real Uno this calls a method on random memory; the simulator stops instead.`);
      idx = Number(base) + i;
    } else idx = ins.b as number;
    const counts: Record<string, number> = { attach: 3, write: 1, writeMicroseconds: 1, read: 0, attached: 0, detach: 0 };
    const args = counts[method] ? S.splice(S.length - counts[method], counts[method]) : [];
    const s = this.servos[idx];
    const ret = (v: number) => { if (ins.ty !== "void") S.push(conv(v, ins.ty!)); };
    switch (method) {
      case "attach": s.pin = args[0]; s.min = args[1]; s.max = args[2]; this.mode[args[0]] = 1; return ret(idx);
      case "write": { const a = args[0]; s.us = a < s.min ? Math.round(s.min + (Math.max(0, Math.min(180, a)) * (s.max - s.min)) / 180) : a; return ret(0); }
      case "writeMicroseconds": s.us = Math.max(s.min, Math.min(s.max, args[0])); return ret(0);
      case "read": return ret(Math.round(((s.us - s.min) * 180) / (s.max - s.min)));
      case "attached": return ret(s.pin !== null ? 1 : 0);
      case "detach": s.pin = null; return ret(0);
    }
  }

  /** The left and right motor commands the L298N would deliver, each -1 to 1, after the motors' deadband. */
  motors(): { left: number; right: number } {
    const w = this.wiring.l298n;
    if (!w || this.status.crashed) return { left: 0, right: 0 };
    const side = (en: number, a: number, b: number) => {
      const drv = (p: number) => (this.mode[p] === 1 ? this.level[p] : 0);
      const duty = this.mode[en] === 1 ? (this.duty[en] ?? (this.level[en] ? 255 : 0)) / 255 : 0;
      const dir = drv(a) && !drv(b) ? 1 : !drv(a) && drv(b) ? -1 : 0;
      return duty < MOTOR_DEADBAND ? 0 : dir * duty;
    };
    return { left: side(w.ena, w.in1, w.in2), right: side(w.enb, w.in3, w.in4) };
  }

  /** The pulse width (µs) a servo on `pin` is receiving, or null when no attached servo drives that pin. */
  servoPulse(pin: number): number | null {
    if (this.status.crashed) return null;
    for (let i = this.servos.length - 1; i >= 0; i--) if (this.servos[i].pin === pin) return this.servos[i].us;
    return null;
  }

  /** Servo angles in degrees, one per Servo object, or null when not attached. */
  servoAngles(): (number | null)[] { return this.servos.map((s) => (s.pin === null ? null : ((s.us - s.min) * 180) / (s.max - s.min))); }
}

class BoardFault extends Error {}

/** Integer multiply that stays exact beyond 2^53 before wrapping (needed for 32-bit longs). */
function bigMul(a: number, b: number, t: Base): number {
  const p = a * b;
  if (Math.abs(p) < 2 ** 53) return p;
  const bits = BigInt(SIZE[t] * 8);
  return Number(BigInt.asIntN(Number(bits), BigInt(Math.trunc(a)) * BigInt(Math.trunc(b))));
}
