// Renders the animated share image (MP4 + GIF) from scene.html.
//   node scripts/og-animation/render.mjs            (needs Playwright + ffmpeg on the machine)
// The GIF is the site-wide link-preview image (served by src/app/opengraph-image.tsx).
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
await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))));

const duration = await page.evaluate(() => window.DURATION);
const total = Math.round(duration * FPS);
const shot = async (t, name) => {
  await page.evaluate((x) => window.renderAt(x), t);
  await page.screenshot({ path: join(dir, name) });
};
// f0000 is the finished card: link previews that show a GIF's first frame (iMessage, Facebook, X…) get the real
// image. The animation itself is f0001 onward, so the MP4 starts there.
await shot(duration, "f0000.png");
for (let i = 0; i <= total; i++) await shot(Math.min(i / FPS, duration), `f${String(i + 1).padStart(4, "0")}.png`);
await page.evaluate((t) => window.renderAt(t), duration);
await page.screenshot({ path: join(out, "shane-weickum-reveal-final.png") });
await browser.close();

const mp4Input = ["-y", "-framerate", String(FPS), "-start_number", "1", "-i", join(dir, "f%04d.png")];
// Hold the last frame for 1.5s so it ends on the finished card
const hold = ["-vf", "tpad=stop_mode=clone:stop_duration=1.5"];
execFileSync("ffmpeg", [...mp4Input, ...hold, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", join(out, "shane-weickum-reveal.mp4")], { stdio: "ignore" });
// GIF: finished card first (0.2s), then the animation, ending on a held final frame.
execFileSync("ffmpeg", [
  "-y",
  "-loop", "1", "-t", "0.2", "-framerate", String(FPS), "-i", join(dir, "f0000.png"),
  "-framerate", String(FPS), "-start_number", "1", "-i", join(dir, "f%04d.png"),
  "-filter_complex",
  "[0:v]fps=12[a];[1:v]tpad=stop_mode=clone:stop_duration=2.5,fps=12[b];[a][b]concat=n=2:v=1:a=0,scale=800:-1:flags=lanczos,split[x][y];[x]palettegen=max_colors=96:stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
  "-loop", "0", join(out, "shane-weickum-reveal.gif"),
], { stdio: "ignore" });
rmSync(dir, { recursive: true, force: true });
console.log("done");
