// Renders the animated share image (MP4 + GIF) from scene.html.
//   node scripts/og-animation/render.mjs            (needs Playwright + ffmpeg on the machine)
// Writes public/share/shane-weickum-reveal.{mp4,gif} and a PNG of the final frame.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Playwright is not a project dependency; fall back to the globally installed copy.
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  const root = execFileSync("npm", ["root", "-g"]).toString().trim();
  ({ chromium } = await import(join(root, "playwright/index.mjs")));
}

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../public/share");
mkdirSync(out, { recursive: true });
const FPS = 30;

async function font(weight, italic) {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Cormorant+Garamond:${italic ? "ital," : ""}wght@${italic ? "1," : ""}${weight}&display=swap`,
    { headers: { "User-Agent": "Mozilla/5.0" } }
  ).then((r) => r.text());
  const url = css.match(/src: url\((.+?)\) format/)[1];
  const data = Buffer.from(await fetch(url).then((r) => r.arrayBuffer())).toString("base64");
  return `@font-face{font-family:"Cormorant";font-weight:${weight};font-style:${italic ? "italic" : "normal"};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
}

const dir = mkdtempSync(join(tmpdir(), "og-frames-"));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto("file://" + join(here, "scene.html"));
await page.addStyleTag({ content: (await Promise.all([font(500, false), font(600, false), font(500, true)])).join("\n") });
await page.evaluate(() => document.fonts.ready);

const duration = await page.evaluate(() => window.DURATION);
const total = Math.round(duration * FPS);
for (let i = 0; i <= total; i++) {
  await page.evaluate((t) => window.renderAt(t), Math.min(i / FPS, duration));
  await page.screenshot({ path: join(dir, `f${String(i).padStart(4, "0")}.png`) });
}
await page.evaluate((t) => window.renderAt(t), duration);
await page.screenshot({ path: join(out, "shane-weickum-reveal-final.png") });
await browser.close();

const input = ["-y", "-framerate", String(FPS), "-i", join(dir, "f%04d.png")];
// Hold the last frame for 1.5s so it ends on the finished card
const hold = ["-vf", "tpad=stop_mode=clone:stop_duration=1.5"];
execFileSync("ffmpeg", [...input, ...hold, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", join(out, "shane-weickum-reveal.mp4")], { stdio: "ignore" });
execFileSync("ffmpeg", [...input, "-vf",
  "tpad=stop_mode=clone:stop_duration=2.5,fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
  "-loop", "0", join(out, "shane-weickum-reveal.gif")], { stdio: "ignore" });
rmSync(dir, { recursive: true, force: true });
console.log("done");
