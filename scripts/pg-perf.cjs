/* eslint-disable @typescript-eslint/no-require-imports */
// Dev tool: measures what the arena actually submits to the GPU, per quality level, using the ?perf hook.
// Needs a running production server with NEXT_PUBLIC_WORKSHOP_ENABLED=true and Playwright installed:
//   node scripts/pg-perf.cjs http://localhost:3180 [challengeId]
// Numbers from software GL (swiftshader) are RELATIVE only: they show draw calls and triangles, and a CPU-side
// render cost, but they are not frame times on any real phone. Run on real devices to establish budgets.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
(async () => {
  const base = process.argv[2] || "http://localhost:3180", challenge = process.argv[3] || "lift-lobby";
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
  for (const q of ["low", "medium", "high"]) {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await c.newPage();
    await p.addInitScript(([q, ch]) => { sessionStorage.setItem("sw-entered", "1"); sessionStorage.setItem("sw-entered-ai", "1"); localStorage.setItem("pg-session-v2", JSON.stringify({ challengeId: ch, started: true, quality: q, camera: "iso", library: [], graph: "" })); }, [q, challenge]);
    await p.goto(`${base}/proving-ground?perf`, { waitUntil: "networkidle" });
    await p.getByText(/Continue/).first().click().catch(() => {});
    await p.getByRole("button", { name: /Launch/ }).first().click();
    await p.waitForTimeout(6000);
    const r = await p.evaluate(() => window.__pgPerf || null);
    console.log(q.padEnd(6), r ? `draw calls ${r.calls}, triangles ${r.triangles}, ${r.frames} renders, avg CPU ${(r.cpuMs / Math.max(1, r.frames)).toFixed(2)} ms` : "no data (is the flag on, did the run launch?)");
    await c.close();
  }
  await b.close();
})();
