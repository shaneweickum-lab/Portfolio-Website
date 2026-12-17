/**
 * Procedural rocks and boulders: low-poly, flat-shaded, deterministic from a seed.
 *
 * Visual vs collision (directive 40): the simulation treats a rock as a circle of radius r. The visual rock is built
 * to stay INSIDE that circle (never larger, at least MIN_FILL of it at the widest point), so a robot is never blocked
 * by an invisible bulge and never seems to clip a rock that was not hit. `ROCK_TOLERANCE` is the documented bound.
 */
export const ROCK_MIN_FILL = 0.82;
export const ROCK_TOLERANCE = 1 - ROCK_MIN_FILL;

export interface RockMesh { positions: Float32Array; normals: Float32Array; colors: Float32Array; indices: Uint32Array; vertexCount: number }

function hash(n: number): number { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }

function icosphere(sub: number): { v: [number, number, number][]; f: [number, number, number][] } {
  const t = (1 + Math.sqrt(5)) / 2;
  let v: [number, number, number][] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let f: [number, number, number][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const norm = (p: [number, number, number]): [number, number, number] => { const l = Math.hypot(...p); return [p[0] / l, p[1] / l, p[2] / l]; };
  v = v.map(norm);
  for (let s = 0; s < sub; s++) {
    const cache = new Map<string, number>();
    const mid = (a: number, b: number) => {
      const k = a < b ? `${a}_${b}` : `${b}_${a}`;
      let i = cache.get(k);
      if (i === undefined) { i = v.length; v.push(norm([(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2])); cache.set(k, i); }
      return i;
    };
    const nf: [number, number, number][] = [];
    for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    f = nf;
  }
  return { v, f };
}

/** A rock of collision radius r. `seed` varies its shape; `level` 1..3 sets the facet count. base colour 0xRRGGBB. */
export function rockMesh(r: number, seed: number, level: 1 | 2 | 3 = 2, base = 0x6b7076): RockMesh {
  const { v, f } = icosphere(level);
  // Per-vertex radius: between MIN_FILL and 1 of r, with a flattened underside (the rock sits on the floor).
  const pts = v.map((p, i) => {
    const k = ROCK_MIN_FILL + (1 - ROCK_MIN_FILL) * hash(seed * 7919 + i * 104729 + 13);
    const x = p[0] * k * r, y = Math.max(p[1] * k * r, -0.55 * r), z = p[2] * k * r;
    return [x, y, z] as [number, number, number];
  });
  const positions = new Float32Array(f.length * 9), normals = new Float32Array(f.length * 9), colors = new Float32Array(f.length * 9), indices = new Uint32Array(f.length * 3);
  f.forEach(([a, b, c], i) => {
    const A = pts[a], B = pts[b], C = pts[c];
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l);
    const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3, cz = (A[2] + B[2] + C[2]) / 3;
    const out = n[0] * cx + n[1] * cy + n[2] * cz >= 0; // faces point away from the centre
    const order = out ? [A, B, C] : [A, C, B];
    if (!out) n = n.map((x) => -x);
    const tone = 0.88 + 0.24 * hash(seed * 31 + i * 17);
    const rr = Math.min(1, ((base >> 16) & 255) / 255 * tone), gg = Math.min(1, ((base >> 8) & 255) / 255 * tone), bb = Math.min(1, (base & 255) / 255 * tone);
    order.forEach((p, j) => { const o = i * 9 + j * 3; positions.set(p, o); normals.set(n, o); colors.set([rr, gg, bb], o); indices[i * 3 + j] = i * 3 + j; });
  });
  return { positions, normals, colors, indices, vertexCount: f.length * 3 };
}
