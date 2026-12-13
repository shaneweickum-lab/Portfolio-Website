/**
 * Finds tarot artwork and writes src/data/tarot-art.generated.json. Runs before `dev` and `build`.
 * Looks in any folder named like "tarot" under public/ and src/ (not the app's own code folders). Images found
 * under src/ are copied into public/tarot-art/ so the browser can load them.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { classify, type TarotArt } from "../src/lib/tarot-art";

const root = process.cwd();
const IMG = /\.(png|jpe?g|webp|avif)$/i;
const RANK = ["avif", "webp", "jpg", "jpeg", "png"];
const SKIP = new Set(["node_modules", "app", "components", "lib", "data", ".next", "tarot-art"]);

function walk(dir: string, inTarot: boolean, out: string[], top: boolean) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (top && SKIP.has(name)) continue;
      walk(p, inTarot || /tarot/i.test(name), out, false);
    } else if (inTarot && IMG.test(name)) out.push(p);
  }
}

const found: string[] = [];
walk(join(root, "public"), false, found, false);
walk(join(root, "src"), false, found, true);

const art: TarotArt = { back: null, cards: {}, unmatched: [] };
const rank = (f: string) => RANK.indexOf(f.split(".").pop()!.toLowerCase());
const taken = new Map<string, string>();

for (const file of found.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))) {
  const rel = relative(root, file).split(sep).join("/");
  const c = classify(file.split(sep).pop()!);
  if (c.kind === "unknown") { art.unmatched.push(rel); continue; } // never copy or guess at files we cannot place
  let url: string;
  if (rel.startsWith("public/")) url = "/" + rel.slice("public/".length);
  else {
    const dest = join(root, "public", "tarot-art", rel.replace(/^src\//, "").replace(/[^a-zA-Z0-9._/-]+/g, "_"));
    mkdirSync(join(dest, ".."), { recursive: true });
    copyFileSync(file, dest);
    url = "/" + relative(join(root, "public"), dest).split(sep).join("/");
  }
  if (c.kind === "back") { if (!art.back) art.back = url; }
  else if (!art.cards[c.key]) { art.cards[c.key] = url; taken.set(c.key, rel); }
}

writeFileSync(join(root, "src/data/tarot-art.generated.json"), JSON.stringify(art, null, 2) + "\n");
console.log(`tarot art: ${Object.keys(art.cards).length} cards, back ${art.back ? "found" : "not found"}${art.unmatched.length ? `, ${art.unmatched.length} source files ignored (names not recognised)` : ""}`);
