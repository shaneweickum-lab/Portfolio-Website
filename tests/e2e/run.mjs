// Starts the already-built site, runs the e2e suites against it, stops only its own server.
// Usage: npm run build && npm run test:e2e   (needs the env vars listed in tests/e2e/README.md)
import { spawn } from "node:child_process";

const PORT = process.env.E2E_PORT || "3190";
const base = process.env.E2E_BASE_URL || `http://localhost:${PORT}`;
const env = {
  ...process.env,
  E2E_BASE_URL: base,
  STRIPE_ENABLED: "true",
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_testsecret",
  VAPID_PRIVATE_KEY: "", // no real push notifications from tests
};

let server;
if (!process.env.E2E_BASE_URL) {
  server = spawn("npx", ["next", "start", "-p", PORT], { env, stdio: ["ignore", "inherit", "inherit"] });
  server.on("exit", (code) => { if (code) console.error("server exited early:", code); });
}
const stop = () => { if (server && !server.killed) server.kill("SIGTERM"); };
process.on("SIGINT", () => { stop(); process.exit(130); });

let up = false;
for (let i = 0; i < 90 && !up; i++) {
  try { up = (await fetch(base + "/robots.txt")).ok; } catch { /* not yet */ }
  if (!up) await new Promise((r) => setTimeout(r, 1000));
}
if (!up) { console.error("site did not start"); stop(); process.exit(1); }

const t = spawn(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", "tests/e2e/*.e2e.ts"], { env, stdio: "inherit" });
t.on("exit", (code) => { stop(); process.exit(code ?? 1); });
