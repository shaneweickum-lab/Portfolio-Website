// Prepares the heavy 3D models for the browser: joins meshes by material (hundreds to a few dozen draw calls),
// quantizes and meshopt-compresses the geometry (about a third of the size, no triangles removed), and keeps every
// named mounting point (empty nodes) because joining would otherwise drop them.
// Needs: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
// Run:   node scripts/optimize-models.mjs TPG_Uno_R3.glb ...    (reads src/game/proving-ground/, writes public/models/proving-ground/)
// Do NOT run it on models that animate named parts (TT motor shaft, wheel): those are copied as they are.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { flatten, join, dedup, prune, quantize, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const src = "src/game/proving-ground/", out = "public/models/proving-ground/";
const files = process.argv.slice(2);
const tris = (d) => d.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
for (const f of files) {
  const d = await io.read(src + f);
  // Remember every named empty node (the mounting points) in world space.
  const anchors = d.getRoot().listNodes().filter((n) => !n.getMesh() && n.listChildren().length === 0 && n.getName()).map((n) => ({ name: n.getName(), t: n.getWorldTranslation(), r: n.getWorldRotation(), s: n.getWorldScale() }));
  const b = d.getRoot().listMeshes().length;
  await d.transform(flatten(), join({ keepMeshes: false, keepNamed: false }), dedup(), prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const scene = d.getRoot().listScenes()[0];
  for (const a of anchors) scene.addChild(d.createNode(a.name).setTranslation(a.t).setRotation(a.r).setScale(a.s));
  const o = f.replace(" (1)", "");
  await io.write(out + o, d);
  console.log(o, "meshes", b, "->", d.getRoot().listMeshes().length, "tris", Math.round(tris(d)), "anchors", anchors.length);
}
