// Re-creates the draw-call-friendly copies of the two heavy 3D models in public/models/proving-ground/.
// The originals (src/game/proving-ground/*.glb) have hundreds of separate meshes; this joins them by material.
// Needs: npm i --no-save @gltf-transform/core @gltf-transform/functions meshoptimizer   Run: node scripts/optimize-models.mjs
// The simplify step removes few triangles on these files; the saving is mostly in draw calls (Uno: 635 meshes to 16).
import { NodeIO } from "@gltf-transform/core";
import { flatten, join, weld, simplify, prune, dedup } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready;
const io = new NodeIO();
const src = "src/game/proving-ground/", out = "public/models/proving-ground/";
const tris = (d) => d.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0), 0);
const jobs = { "TPG_Uno_R3.glb": 0.12, "TPG_AA_Battery_Optimized.glb": 0.12, "TPG_Pan_Tilt_Assembly.glb": 0.12 };
for (const [f, ratio] of Object.entries(jobs)) {
  const d = await io.read(src + f); const before = tris(d);
  await d.transform(flatten(), join({ keepMeshes: false, keepNamed: false }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.02, lockBorder: false }), dedup(), prune());
  await io.write(out + f, d); console.log(f, Math.round(before), "->", Math.round(tris(d)), "meshes", d.getRoot().listMeshes().length);
}
