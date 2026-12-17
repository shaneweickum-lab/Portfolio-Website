"use client";

import type { Blueprint } from "@/game/robotics/parts";
import { wiringTable, type SketchReport } from "@/game/proving-ground/arduino/robot";
import { PWM_PINS } from "@/game/proving-ground/arduino/board";
import { LEGGED_TIME_FACTOR } from "@/game/robotics/sim";

/** Compile status for an Arduino sketch: errors, warnings, the SRAM estimate and what will not port to a real board. */
export function SketchStatus({ report }: { report: SketchReport }) {
  return (
    <div className="mt-2 space-y-1 text-xs" role="status">
      {report.errors.length > 0 ? (
        <ul className="space-y-0.5 text-red-300">{report.errors.slice(0, 5).map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>
      ) : (
        <p className="text-signal">Compiles for an Arduino Uno R3. Runs on a simulated board in real time: delay() really waits, int is 16 bits, and nothing moves until you set pinMode.</p>
      )}
      {report.ram && (
        <div>
          <div className="flex justify-between text-muted"><span>SRAM (estimate): globals {report.ram.globals} B + core {report.ram.core} B</span><span>{report.ram.total} of {report.ram.of} bytes</span></div>
          <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-white/10"><div className={`h-full ${report.ram.total > report.ram.of * 0.75 ? "bg-amber-400" : "bg-signal"}`} style={{ width: `${Math.min(100, (report.ram.total / report.ram.of) * 100)}%` }} /></div>
        </div>
      )}
      {report.warnings.slice(0, 4).map((w, i) => <p key={i} className="text-amber-200/80">{w}</p>)}
    </div>
  );
}

/** The side panel in Arduino mode: wiring, what is real and what is simulation-only. */
export function ArduinoAside({ bp, report }: { bp: Blueprint; report: SketchReport | null }) {
  const fitted = (part: string | null) => part === null || bp.sensors.includes(part);
  return (
    <>
      <p className="eyebrow mb-2">Wiring (Arduino Uno R3)</p>
      <table className="w-full text-[0.7rem]">
        <tbody>
          {wiringTable(bp).map((r, i) => (
            <tr key={i} className={`border-b border-white/5 ${fitted(r.part) ? "" : "opacity-40"}`}>
              <td className="py-1 pr-2 text-muted">{r.device}{!fitted(r.part) && " (not fitted)"}</td>
              <td className="py-1 pr-2 text-faint">{r.pin}</td>
              <td className="py-1 font-mono text-signal">{r.arduino}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {bp.drive === "legs" ? (
        <div className="mt-2 space-y-1 text-[0.7rem] text-faint">
          <p>How this walker is assembled: legs are numbered 0 front-left, 1 front-right, 2 rear-left, 3 rear-right. All hip servos are mounted the same way up, so a larger angle swings a left leg forward but a right leg backward. Hip 90 points each leg out diagonally. Knee 90 puts the foot down; smaller angles lift it (a foot touches the ground at 80 or more).</p>
          <p>Feet on the ground stay put, so swinging a planted leg backward pushes the body forward. Keep at least three feet down, or a diagonal pair. Servo speed is an estimate for SG90-class servos (about 60° per 0.1 s).</p>
          <p className="text-amber-200/80">On a real build, power the servos from their own 5–6 V supply (a battery pack or a BEC), not the Uno&apos;s 5 V pin, and join its ground to the Uno&apos;s GND. Eight moving servos draw more current than the board can give, and the Uno browns out and resets. The simulator does not model that reset yet.</p>
          <p>A servo walker covers a few centimetres a second, so legged runs in this mode get {LEGGED_TIME_FACTOR}× the time limit, with battery drain and flood damage per second divided by the same factor.</p>
        </div>
      ) : (
        <p className="mt-2 text-[0.7rem] text-faint">PWM pins: {PWM_PINS.map((p) => `D${p}`).join(", ")}. The L298N&apos;s left motor is motor A, the right motor is motor B. A duty below about 25% will not turn a small geared motor (estimate).</p>
      )}

      <p className="eyebrow mb-2 mt-5">Real board or simulation only?</p>
      {report && report.simOnly.length > 0 ? (
        <>
          <p className="text-xs text-muted">These lines use <code className="text-signal">ProvingGround.h</code>, the mission instruments. They do not exist on a real board: replace them with real sensor code (a compass module, line sensors, GPS) before uploading to hardware.</p>
          <ul className="mt-1 space-y-0.5 text-[0.7rem] text-amber-200/80">{report.simOnly.slice(0, 8).map((s, i) => <li key={i}>Line {s.line}: {s.what}</li>)}</ul>
        </>
      ) : report?.ok ? (
        <p className="text-xs text-signal">No simulation-only calls. Every line of this sketch is ordinary Arduino code for the wiring above.</p>
      ) : (
        <p className="text-xs text-faint">Fix the compile errors to see the report.</p>
      )}

      <p className="eyebrow mb-2 mt-5">What is modelled, and what is estimated</p>
      <ul className="list-disc space-y-1 pl-4 text-[0.7rem] leading-relaxed text-muted">
        <li>Types and arithmetic follow avr-gcc on the Uno: int and unsigned int are 16 bits, long is 32, double is the same as float. Integer division truncates; overflow wraps.</li>
        <li>Time is real: delay(), delayMicroseconds(), millis() and pulseIn() wait the way they do on a board. Instruction timings are rough estimates, not cycle-accurate.</li>
        <li>HC-SR04: a 10 µs trigger starts a ping; ECHO stays HIGH for the round trip at 343 m/s. Beam width and range limits are provisional.</li>
        <li>Pins left as INPUT drive nothing. A bump switch needs INPUT_PULLUP and reads LOW when pressed. Unconnected inputs read noise.</li>
        <li>Array overruns and dividing by zero crash the board here. On a real Uno they corrupt memory silently, which is worse.</li>
        <li>Supported: the C subset of Arduino sketches (functions, arrays, globals, Serial, Servo). Not yet: String, pointers, structs, interrupts, Wire.</li>
      </ul>
      <p className="mt-2 text-[0.7rem] text-faint">This compiler has not been checked line by line against avr-gcc output. If a sketch behaves differently on your board, the board is right.</p>
    </>
  );
}
