/**
 * Parametric geometry for the Proving Ground. Pure data in, typed arrays out: no three.js and no DOM, so it runs in
 * Node tests and workers. Units are voxel units (1 unit = VOXEL = 0.1 m in the game), the same grid the nano-voxel
 * models use, so sculpted shapes and voxel models mix freely.
 *
 * This geometry is VISUAL only. Collision and physics come from the simulation, never from these meshes, and nothing
 * here changes when the graphics detail level changes (only the vertex count does).
 */
export interface MeshData { positions: number[]; normals: number[]; indices: number[] }
export type Axis = "x" | "y" | "z";
export type Vec3 = [number, number, number];

export interface Detail { /** corner / arc segments */ arc: number; /** segments around a round part */ radial: number; /** decorative parts allowed (0 none, 1 some, 2 all) */ deco: 0 | 1 | 2 }
export const DETAIL: Record<1 | 2 | 3, Detail> = {
  1: { arc: 1, radial: 10, deco: 0 },
  2: { arc: 2, radial: 16, deco: 1 },
  3: { arc: 3, radial: 28, deco: 2 },
};

export type ShapeSpec =
  | { type: "box"; size: Vec3; radius?: number }
  | { type: "cylinder"; radius: number; height: number; radiusTop?: number; inner?: number; axis?: Axis }
  | { type: "sphere"; radius: number; hemisphere?: boolean; axis?: Axis }
  | { type: "capsule"; radius: number; length: number; axis?: Axis }
  | { type: "torus"; radius: number; tube: number; axis?: Axis }
  | { type: "wedge"; size: Vec3; /** slope up toward +x instead of -x */ flip?: boolean };

const empty = (): MeshData => ({ positions: [], normals: [], indices: [] });

/** Rounded box centred on the origin. radius 0 is a plain box; arc segments 1 gives a chamfer. */
function roundedBox(size: Vec3, radius: number, seg: number): MeshData {
  const m = empty();
  const h: Vec3 = [size[0] / 2, size[1] / 2, size[2] / 2];
  const r = Math.max(0, Math.min(radius, Math.min(h[0], h[1], h[2]) * 0.999));
  const axisVals = (hh: number): number[] => {
    if (r <= 0) return [-1, 1];
    const f = r / hh, a: number[] = [], b: number[] = [];
    for (let i = 0; i <= seg; i++) { a.push(-1 + (f * i) / seg); b.push(1 - (f * (seg - i)) / seg); }
    return [...a, ...b];
  };
  const faces: [number, number, number][] = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
  // Each face fixes one axis (w) at +/-1 and sweeps the other two (u, v).
  for (const [w, u, v] of faces) for (const sgn of [1, -1]) {
    const us = axisVals(h[u]), vs = axisVals(h[v]);
    const base = m.positions.length / 3;
    for (const pv of vs) for (const pu of us) {
      const p: Vec3 = [0, 0, 0]; p[w] = sgn; p[u] = pu; p[v] = pv;
      const q: Vec3 = [p[0] * h[0], p[1] * h[1], p[2] * h[2]];
      const inner: Vec3 = [0, 1, 2].map((a) => Math.max(-(h[a] - r), Math.min(h[a] - r, q[a]))) as Vec3;
      let n: Vec3 = [q[0] - inner[0], q[1] - inner[1], q[2] - inner[2]];
      const len = Math.hypot(n[0], n[1], n[2]);
      if (len < 1e-9) { n = [0, 0, 0]; n[w] = sgn; } else n = [n[0] / len, n[1] / len, n[2] / len];
      m.positions.push(inner[0] + n[0] * r, inner[1] + n[1] * r, inner[2] + n[2] * r);
      m.normals.push(n[0], n[1], n[2]);
    }
    const nu = us.length;
    // (u, v, w) is right-handed when the cyclic order holds; flip otherwise so triangles face outward.
    const cyc = (u - w + 3) % 3 === 1;
    const flip = (sgn > 0) !== cyc;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = base + j * nu + i, b = a + 1, c = a + nu, d = c + 1;
      if (flip) m.indices.push(a, c, b, b, c, d); else m.indices.push(a, b, c, b, d, c);
    }
  }
  return m;
}

/** A chain is a polyline in (radius, y); normals are smooth along a chain and sharp between chains. */
type Chain = [number, number][];
function lathe(chains: Chain[], radial: number, closed = false): MeshData {
  const m = empty();
  for (const ch of chains) {
    if (ch.length < 2) continue;
    const edgeN = (i: number): [number, number] => { const dr = ch[i + 1][0] - ch[i][0], dy = ch[i + 1][1] - ch[i][1]; const l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; };
    const nrm = ch.map((_, i): [number, number] => {
      const a = i > 0 || closed ? edgeN(i > 0 ? i - 1 : ch.length - 2) : null;
      const b = i < ch.length - 1 ? edgeN(i) : (closed ? edgeN(0) : null);
      const x = (a?.[0] ?? 0) + (b?.[0] ?? 0), y = (a?.[1] ?? 0) + (b?.[1] ?? 0);
      const l = Math.hypot(x, y) || 1; return [x / l, y / l];
    });
    const base = m.positions.length / 3;
    for (let i = 0; i < ch.length; i++) for (let j = 0; j <= radial; j++) {
      const t = (j / radial) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      m.positions.push(ch[i][0] * c, ch[i][1], ch[i][0] * s);
      m.normals.push(nrm[i][0] * c, nrm[i][1], nrm[i][0] * s);
    }
    const row = radial + 1;
    for (let i = 0; i < ch.length - 1; i++) for (let j = 0; j < radial; j++) {
      const a = base + i * row + j, b = a + 1, c = a + row, d = c + 1;
      m.indices.push(a, c, b, b, c, d);
    }
  }
  return m;
}

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Chain =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number]; });

function cylinder(radius: number, height: number, radiusTop: number, inner: number, radial: number): MeshData {
  const h = height / 2;
  const chains: Chain[] = [[[radius, -h], [radiusTop, h]]];
  if (inner > 0) {
    const ri = Math.min(inner, Math.min(radius, radiusTop || radius) * 0.95);
    // The inner wall is traversed top to bottom so its normal points at the axis; the rims close the gap.
    chains.push([[ri, h], [ri, -h]], [[radiusTop, h], [ri, h]], [[ri, -h], [radius, -h]]);
  } else {
    if (radiusTop > 0) chains.push([[radiusTop, h], [0, h]]);
    chains.push([[0, -h], [radius, -h]]);
  }
  return lathe(chains, radial);
}
function sphere(radius: number, hemi: boolean, radial: number): MeshData {
  const n = Math.max(3, Math.round(radial / 2));
  const chains: Chain[] = [arc(0, 0, radius, hemi ? 0 : -Math.PI / 2, Math.PI / 2, hemi ? n : n * 2)];
  if (hemi) chains.push([[0, 0], [radius, 0]]);
  return lathe(chains.map((c) => c.map(([r, y]) => [Math.max(0, r), y] as [number, number])), radial);
}
function capsule(radius: number, length: number, radial: number): MeshData {
  const n = Math.max(2, Math.round(radial / 4)), h = Math.max(0, length / 2 - radius);
  const ch: Chain = [...arc(0, -h, radius, -Math.PI / 2, 0, n), ...arc(0, h, radius, 0, Math.PI / 2, n)];
  return lathe([ch.map(([r, y]) => [Math.max(0, r), y] as [number, number])], radial);
}
function torus(radius: number, tube: number, radial: number): MeshData {
  const n = Math.max(6, Math.round(radial / 2));
  const ch = arc(radius, 0, tube, 0, Math.PI * 2, n);
  return lathe([ch], radial, true);
}

/** A convex polyhedron from flat faces. Each face is wound outward by checking against the centroid. */
function polyhedron(verts: Vec3[], faces: number[][]): MeshData {
  const m = empty();
  const c: Vec3 = [0, 0, 0];
  for (const v of verts) { c[0] += v[0] / verts.length; c[1] += v[1] / verts.length; c[2] += v[2] / verts.length; }
  for (const f of faces) {
    const p = f.map((i) => verts[i]);
    const e1: Vec3 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2: Vec3 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    let n: Vec3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
    const out = n[0] * (p[0][0] - c[0]) + n[1] * (p[0][1] - c[1]) + n[2] * (p[0][2] - c[2]) > 0;
    const order = out ? p.map((_, i) => i) : p.map((_, i) => p.length - 1 - i);
    const nn: Vec3 = out ? n : [-n[0], -n[1], -n[2]];
    const base = m.positions.length / 3;
    for (const i of order) { m.positions.push(...p[i]); m.normals.push(...nn); }
    for (let i = 1; i < p.length - 1; i++) m.indices.push(base, base + i, base + i + 1);
  }
  return m;
}
function wedge(size: Vec3, flip = false): MeshData {
  const [w, h, d] = size.map((s) => s / 2);
  // High at the back (-x), sloping to zero height at the front (+x).
  const v: Vec3[] = [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d], [-w, h, -d], [-w, h, d]];
  const vv: Vec3[] = flip ? v.map(([x, y, z]) => [-x, y, z] as Vec3) : v;
  return polyhedron(vv, [[0, 1, 2, 3], [0, 3, 5, 4], [1, 4, 5, 2].reverse(), [0, 4, 1], [3, 2, 5]]);
}

/** Rotate y-up data so its axis points along the requested axis. */
function reaxis(m: MeshData, axis: Axis): MeshData {
  if (axis === "y") return m;
  const f = (a: number[]) => { for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; if (axis === "x") { a[i] = y; a[i + 1] = -x; a[i + 2] = z; } else { a[i] = x; a[i + 1] = -z; a[i + 2] = y; } } };
  f(m.positions); f(m.normals);
  // The two maps are rotations (det +1) except z, which swaps handedness: fix winding for it.
  return m;
}

export function buildShape(spec: ShapeSpec, d: Detail): MeshData {
  switch (spec.type) {
    case "box": return roundedBox(spec.size, spec.radius ?? 0, d.arc);
    case "cylinder": return reaxis(cylinder(spec.radius, spec.height, spec.radiusTop ?? spec.radius, spec.inner ?? 0, d.radial), spec.axis ?? "y");
    case "sphere": return reaxis(sphere(spec.radius, !!spec.hemisphere, d.radial), spec.axis ?? "y");
    case "capsule": return reaxis(capsule(spec.radius, spec.length, d.radial), spec.axis ?? "y");
    case "torus": return reaxis(torus(spec.radius, spec.tube, d.radial), spec.axis ?? "y");
    case "wedge": return wedge(spec.size, spec.flip);
  }
}

const cache = new Map<string, MeshData>();
/** Shapes are shared: the same spec at the same detail is generated once. Callers must not mutate the result. */
export function cachedShape(spec: ShapeSpec, level: 1 | 2 | 3): MeshData {
  const key = `${level}|${JSON.stringify(spec)}`;
  let m = cache.get(key);
  if (!m) { m = buildShape(spec, DETAIL[level]); cache.set(key, m); }
  return m;
}
export const shapeCacheSize = () => cache.size;
export const clearShapeCache = () => cache.clear();

/** Signed volume via the divergence theorem: positive when triangles face outward. */
export function signedVolume(m: MeshData): number {
  let v = 0;
  const P = m.positions;
  for (let i = 0; i < m.indices.length; i += 3) {
    const a = m.indices[i] * 3, b = m.indices[i + 1] * 3, c = m.indices[i + 2] * 3;
    v += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
  }
  return v;
}
