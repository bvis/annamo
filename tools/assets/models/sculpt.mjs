/* Sculpts a smooth body from a distance field, for our own vehicles. A field says how far a point is from the surface
   (negative inside). The surface is found on a fine grid, painted by regions with crisp edges, then thinned to each level
   of detail; normals come from the field, so what is left still shades as a curve. Needs `meshoptimizer`. */
import * as T from 'three';
import {MeshoptSimplifier as simplifier} from 'meshoptimizer';
await simplifier.ready;

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Both fields at once, the edge where they meet rounded to radius r. */
export const meet = (a, b, r) => Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r;
/** A rounded rectangle about (0, 0). */
export const roundRect = (u, v, hu, hv, r) => meet(Math.abs(u) - hu, Math.abs(v) - hv, r);
/** An outline with its corners cut round (Chaikin). */
export function soften(points, turns = 2, cut = .2) {
  let p = points;
  for (let t = 0; t < turns; t++) p = p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length];
    return [[a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut], [b[0] + (a[0] - b[0]) * cut, b[1] + (a[1] - b[1]) * cut]];
  });
  return p;
}
export function polygon(points) {
  return (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * ex / ey) inside = !inside;
    }
    return inside ? -Math.sqrt(d) : Math.sqrt(d);
  };
}

export function slope(f, p, e = .004) {
  const g = [0, 1, 2].map(k => {
    const a = [...p], b = [...p];
    a[k] += e; b[k] -= e;
    return f(...a) - f(...b);
  });
  const l = Math.hypot(...g) || 1;
  return g.map(v => v / l);
}

/* Surface nets: one corner in every cell the surface crosses, a quad across every grid edge it crosses. */
function nets(f, lo, hi, step) {
  const n = lo.map((v, k) => Math.ceil((hi[k] - v) / step) + 1), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    v[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const cell = new Int32Array(nx * ny * nz).fill(-1), points = [], tris = [];
  const edges = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) edges.push([a, a | bit]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map(a => v[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]);
    const inside = c.filter(x => x < 0).length;
    if (!inside || inside === 8) continue;
    const sum = [0, 0, 0];
    let count = 0;
    for (const [a, b] of edges) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      [1, 2, 4].forEach((bit, d) => sum[d] += (a & bit ? 1 : 0) + t * ((b & bit ? 1 : 0) - (a & bit ? 1 : 0)));
      count++;
    }
    cell[at(i, j, k)] = points.length;
    const p = [i, j, k].map((q, d) => lo[d] + (q + sum[d] / count) * step);
    const g = slope(f, p), off = clamp(f(...p), -step / 2, step / 2);
    points.push(p.map((q, d) => q - g[d] * off));
  }
  const stride = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    for (let d = 0; d < 3; d++) {
      const a = at(i, j, k), b = a + stride[d];
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const s = stride[(d + 1) % 3], t = stride[(d + 2) % 3];
      const q = [cell[a - s - t], cell[a - t], cell[a], cell[a - s]];
      if (q.includes(-1)) continue;
      if (v[a] >= 0) q.reverse();
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
  }
  return {points, tris};
}

/* Every region in turn takes what lies inside its field, cutting the triangles its edge runs through. */
function paint(f, {points, tris}, regions) {
  let list = tris.map(t => ({t, m: 0}));
  const normals = points.map(p => slope(f, p));
  regions.forEach((region, r) => {
    const value = [], of = i => value[i] ??= region.where(points[i], normals[i]) || -1e-9;
    const cuts = new Map(), cut = (a, b) => {
      const key = a < b ? a + ',' + b : b + ',' + a;
      let j = cuts.get(key);
      if (j === undefined) {
        const s = of(a) / (of(a) - of(b)), p = points[a].map((v, d) => v + (points[b][d] - v) * s);
        cuts.set(key, j = points.length);
        points.push(p); normals.push(slope(f, p)); value[j] = 0;
      }
      return j;
    };
    const next = [];
    for (const {t, m} of list) {
      const inside = t.map(i => of(i) < 0), count = inside.filter(Boolean).length;
      if (count === 0 || count === 3) { next.push({t, m: count ? r + 1 : m}); continue; }
      const k = inside.findIndex((v, i) => v !== inside[(i + 1) % 3] && v !== inside[(i + 2) % 3]);
      const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], ab = cut(a, b), ac = cut(a, c);
      next.push({t: [a, ab, ac], m: inside[k] ? r + 1 : m});
      next.push({t: [ab, b, c], m: inside[k] ? m : r + 1}, {t: [ab, c, ac], m: inside[k] ? m : r + 1});
    }
    list = next;
  });
  return {points, normals, list};
}

/** `regions` are {make, where(point, normal) < 0}, the first make being the body's. Returns a draw(target) that gives [geometry, make] pairs. */
export function sculpt(field, lo, hi, make, regions, step = .022, crease = .72) {
  const {points, normals, list} = paint(field, nets(field, lo, hi, step), regions);
  const makes = [make, ...regions.map(r => r.make)];
  // Regions that look the same share corners; where the look changes there is a seam, which thinning keeps.
  const looks = makes.map(m => JSON.stringify(m)), look = looks.map(l => looks.indexOf(l));
  const key = new Map(), pos = [], nor = [], of = [], ix = [];
  for (const {t, m} of list) for (const i of t) {
    const id = i + ',' + look[m];
    let j = key.get(id);
    if (j === undefined) { key.set(id, j = of.length); of.push(look[m]); pos.push(...points[i]); nor.push(...normals[i]); }
    ix.push(j);
  }
  const P = new Float32Array(pos), N = new Float32Array(nor), I = new Uint32Array(ix);
  return target => {
    const [out] = simplifier.simplifyWithAttributes(I, P, 3, N, 3, [.6, .6, .6], null, target * 3, .08);
    const parts = new Map();
    for (let i = 0; i < out.length; i += 3) {
      const v = [out[i], out[i + 1], out[i + 2]], p = v.map(k => new T.Vector3().fromArray(P, k * 3));
      const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
      if (!face.lengthSq()) continue;
      let part = parts.get(of[v[0]]);
      if (!part) parts.set(of[v[0]], part = {p: [], n: []});
      v.forEach((k, c) => {
        const n = new T.Vector3().fromArray(N, k * 3);
        part.p.push(...p[c].toArray());
        part.n.push(...(n.dot(face) < crease ? face : n).toArray()); // a crease keeps its own sides
      });
    }
    return [...parts].map(([m, {p, n}]) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      return [g, makes[m]];
    });
  };
}

/** A thin strip lying on the surface of `field`: door gaps, rails, wipers. `points` lie across `axis`, and it comes in from `from` along it. */
export function strip(field, points, axis, from, width) {
  // Where the surface is, coming in from one side, from ahead or from behind.
  const reach = at => {
    let a = from, b = 0;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2, p = [...at]; p[axis] = m;
      if (field(...p) > 0) a = m; else b = m;
    }
    const p = [...at]; p[axis] = a;
    return p;
  };
  const at = [], way = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .09);
    for (let j = i ? 1 : 0; j <= steps; j++) at.push([a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps]);
  }
  for (let i = 0; i < at.length; i++) {
    const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    way.push([-(b[1] - a[1]) / l * width / 2, (b[0] - a[0]) / l * width / 2]);
  }
  const [u, v] = [[2, 1], [0, 2], [0, 1]][axis];
  const spot = (s, t) => {
    const p = [0, 0, 0];
    p[u] = at[s][0] + way[s][0] * t; p[v] = at[s][1] + way[s][1] * t;
    const hit = reach(p), n = slope(field, hit);
    return {p: hit.map((x, d) => x + n[d] * .004), n};
  };
  const P = [], N = [];
  for (let s = 0; s + 1 < at.length; s++) {
    const [a, b, c, d] = [spot(s, -1), spot(s, 1), spot(s + 1, -1), spot(s + 1, 1)];
    const face = new T.Vector3(...b.p).sub(new T.Vector3(...a.p)).cross(new T.Vector3(...c.p).sub(new T.Vector3(...a.p)));
    const order = face.dot(new T.Vector3(...a.n)) > 0 ? [a, b, c, c, b, d] : [a, c, b, c, d, b];
    for (const k of order) { P.push(...k.p); N.push(...k.n); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return g;
}
