import { handleRequest, type SimRequest, type SimResponse } from "./protocol";

type Job = Omit<Extract<SimRequest, { kind: "run" }>, "id"> | Omit<Extract<SimRequest, { kind: "stress" }>, "id"> | Omit<Extract<SimRequest, { kind: "trial" }>, "id">;
type Pending = { resolve: (r: SimResponse) => void; reject: (e: unknown) => void };

let worker: Worker | null = null;
let broken = false;
let nextId = 1;
const pending = new Map<number, Pending>();

function getWorker(): Worker | null {
  if (broken || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<SimResponse>) => {
      const p = pending.get(e.data.id);
      if (p) { pending.delete(e.data.id); p.resolve(e.data); }
    };
    worker.onerror = () => {
      broken = true;
      worker?.terminate(); worker = null;
      for (const [, p] of pending) p.reject(new Error("worker failed"));
      pending.clear();
    };
    return worker;
  } catch {
    broken = true;
    return null;
  }
}

/** Runs a simulation in a Web Worker so the interface stays responsive; falls back to the main thread if workers are unavailable. */
export async function simulate(req: Job): Promise<SimResponse> {
  const id = nextId++;
  const full = { ...req, id } as SimRequest;
  const w = getWorker();
  if (w) {
    try {
      return await new Promise<SimResponse>((resolve, reject) => { pending.set(id, { resolve, reject }); w.postMessage(full); });
    } catch { /* fall through to the main thread */ }
  }
  return handleRequest(full);
}
