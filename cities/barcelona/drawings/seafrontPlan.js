import { H, land, lower } from '../../../src/shared/land.js';
/* The two promenades of the Barceloneta, from Carrer de Pepe Rubianes to the Hotel Arts: where the wall between them runs, and where stairs,
   ramps and the footbridge at the Espigó del Gas join them. No drawing here (see seafront.js). The places come from public/world/seafront.json,
   which tools/passes/seafront.py makes. `s` counts metres along the wall from south to north, `d` metres from it towards the sea. */
const PAVED = .15, HALF = .5;
export const plan = { line: [], at: [], length: 0, pieces: [], rails: [], edge: [], bench: [], decks: [], slabs: {}, reefs: [], tables: [], box: null };
/** Who serves food on the lower promenade, from south to north: the places and their order from Overture Maps (2026-12), Pacha under its
    name since 2025, KU. `s`: metres along the wall; `fronts`: how many of FRONT metres; `deck`: its terrace is a platform on the sand;
    `lounge`: sofas instead of tables before the second front. `rooms`: what is behind
    the three bays of a front (ROOMS in shopRooms.js); `window`: which bay beside the door has glass, the rest is wall of `clad`.
    Fabri wants few windows here. Colors are estimates. */
export const FRONT = 13.4;
export const EATS = [
  { name: 'XUP XUP', s: 157, fronts: 1, deck: true, shade: '#f1ead8', back: '#ece6d6', frame: '#2d4f6b', board: '#2d4f6b', ink: '#f7f2e4', clad: '#d9cdb4', window: 2, rooms: [2, 0, 6] },
  { name: 'SAL MAR', s: 331, fronts: 1, deck: true, shade: '#e9dfc6', back: '#e4ddcd', frame: '#6d5a44', board: '#f3eee2', ink: '#39636b', clad: '#a98d6a', window: 0, rooms: [34, 32, 1] },
  { name: 'ARENAL', s: 462, fronts: 1, deck: true, shade: '#2f5277', back: '#efe9da', frame: '#3a4650', board: '#23405f', ink: '#f2e7cb', clad: '#b79a72', window: 2, rooms: [0, 1, 2] },
  { name: 'PLATJA CA LA NURI', s: 599, fronts: 1, deck: true, shade: '#b5382c', back: '#f1ece0', frame: '#a13a2d', board: '#f3eee2', ink: '#a8322a', clad: '#d8cbb2', window: 0, rooms: [34, 0, 32] },
  { name: 'AGUA', s: 820.9, fronts: 2, shade: '#f1ead8', back: '#e6dfcf', frame: '#7a6047', board: '#efe8d8', ink: '#2f6478', clad: '#a98a66', window: 2, rooms: [32, 34, 32] },
  { name: 'CDLC', s: 849.9, fronts: 2, lounge: true, shade: '#efe6d2', back: '#e9e3d4', frame: '#4a3a2c', board: '#4a3a2c', ink: '#f0e7d4', clad: '#7b6048', window: 0, rooms: [1, 0, 6] },
  { name: 'OPIUM', s: 878.9, fronts: 2, shade: '#2e2a28', back: '#d8d3c8', frame: '#1f1c1a', board: '#1f1c1a', ink: '#d9b26a', clad: '#3a322d', window: 2, rooms: [6, 33, 32] },
  { name: 'SHÔKO', s: 907.9, fronts: 2, lounge: true, shade: '#c9b28c', back: '#4a433c', frame: '#191715', board: '#2b2724', ink: '#e8ddc8', clad: '#5d4a39', window: 0, rooms: [0, 33, 6] },
  { name: 'KU', s: 936.8, fronts: 2, shade: '#efe6d2', back: '#f0ece2', frame: '#2a2a2c', board: '#17171a', ink: '#f4f1ea', clad: '#d6d0c4', window: 2, rooms: [32, 1, 33] },
  { name: 'BESTIAL', s: 1001, fronts: 1, shade: '#e2b458', back: '#8b745a', frame: '#33291f', board: '#33291f', ink: '#f0dfb8', clad: '#6d5136', window: 0, rooms: [35, 3, 6] },
];
const OUT = 8.6, BIG = .25; // how far a terrace on the sand reaches, and what is left between two fronts
/** The middle of each front, in metres from the middle of the place. */
export const fronts = e => e.fronts > 1 ? [-(FRONT + BIG) / 2, (FRONT + BIG) / 2] : [0];
const wide = e => (e.fronts * FRONT + (e.fronts - 1) * BIG) / 2;
/** Tables in rows, clear of the doors and of the long bench: [s, d]. */
const seats = e => fronts(e).flatMap((m, i) => e.lounge && i ? [] : (e.deck ? [3.1, 5.2, 7.3] : [4.6, 6.7]).flatMap(d => [-5.8, -3.68, -1.55, 1.55, 3.68, 5.8].map(u => [e.s + m + u, d])));
/** Sofas round a low table. */
export const sofas = e => e.lounge ? [-4.8, -1.7, 1.7, 4.8].map(u => [e.s + fronts(e)[1] + u, 5.6]) : [];
/** Tubs with greenery close a terrace at its sides: [s, d]. */
export const tubs = e => [-1, 1].flatMap(k => (e.deck ? [2.6, 4.7, 6.8] : [4.6, 6.6]).map(d => [e.s + k * (wide(e) + .3), d]));
/** A place by the wall: the point itself, the direction of the wall (north) and that of the sea. */
export function by(s, d = 0) {
  const { line, at } = plan; let i = 0; while (i < line.length - 2 && at[i + 1] < s) i++;
  const [a, b] = line[i], [c, e] = line[i + 1], l = at[i + 1] - at[i], ux = (c - a) / l, uz = (e - b) / l, t = s - at[i]; return { x: a + ux * t - uz * d, z: b + uz * t + ux * d, ux, uz, nx: -uz, nz: ux };
}
/** How far along the wall a place lies. */
export function along(x, z) { let best = 1e9, s = 0; plan.line.slice(1).forEach(([c, e], i) => { const [a, b] = plan.line[i], l = plan.at[i + 1] - plan.at[i], t = Math.min(l, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / l)), d = Math.hypot(x - a - (c - a) * t / l, z - b - (e - b) * t / l); if (d < best) { best = d; s = plan.at[i] + t; } }); return [s, best]; }
/** A strip from a to b, `w` wide, from height y0 to y1. `e`, `f`: how far it runs on, level, beyond its ends. */
const strip = (kind, a, b, w, y0, y1, e = 0, f = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { kind, x: a[0], z: a[1], ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, l, w, y0, y1, e, f }; };
const on = (p, x, z) => { const X = x - p.x, Z = z - p.z, t = X * p.ux + Z * p.uz; if (t < -p.e || t > p.l + p.f || Math.abs(Z * p.ux - X * p.uz) > p.w / 2) return -Infinity; return p.y0 + (p.y1 - p.y0) * Math.min(1, Math.max(0, t / p.l)); };
/** Height of the stairs and ramps at a place, or -Infinity beside them. */
export function seafront(x, z) { const b = plan.box; if (!b || x < b[0] || x > b[1] || z < b[2] || z > b[3]) return -Infinity; let y = -Infinity; for (const p of plan.pieces) y = Math.max(y, on(p, x, z)); return y; }
/** From afar, too, a breakwater is no row of houses. */
export const reef = (x, z) => { const r = plan.reefs; for (let i = 0; i < r.length; i += 2) if (Math.abs(r[i] - x) < 1 && Math.abs(r[i + 1] - z) < 1) return true; return false; };
/** Where trees, lamps and benches have to make room. */
export function cleared(x, z) { const b = plan.box; return !!b && x > b[0] && x < b[1] && z > b[2] && z < b[3] && (plan.pieces.some(p => on({ ...p, w: p.w + 1, e: p.e + .5, f: p.f + .5 }, x, z) > -1e9) || along(x, z)[1] < .7 || plan.decks.some(d => Math.hypot(d.x - x, d.z - z) < 5) || EATS.some(e => { const q = by(e.s), a = (x - q.x) * q.ux + (z - q.z) * q.uz, d = (x - q.x) * q.nx + (z - q.z) * q.nz; return Math.abs(a) < wide(e) + 1 && d > 0 && d < OUT + .4; }) || plan.bench.some(q => Math.abs((x - q[0]) * (q[3] - q[1]) - (z - q[1]) * (q[2] - q[0])) / Math.hypot(q[2] - q[0], q[3] - q[1]) < 1 && (x - q[0]) * (x - q[2]) + (z - q[1]) * (z - q[3]) < 0)); }
/** The city's tall lamps along the wall: their masts are drawn with it. */
export const onWall = (x, z) => { const b = plan.box; if (!b || x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; const [s, d] = along(x, z); return d < 2.4 && s > plan.at[1] - 25 && s < plan.at[7]; };
export function setSeafront(d) {
  Object.assign(plan, { line: d.line, at: [0], pieces: [], rails: [], edge: [], slabs: d.slabs, reefs: d.reefs }); d.line.slice(1).forEach(([x, z], i) => plan.at.push(plan.at[i] + Math.hypot(x - d.line[i][0], z - d.line[i][1]))); plan.length = plan.at.at(-1);
  const up = (x, z) => H(x, z, false) + PAVED, low = (x, z) => H(x, z, true) + PAVED, P = q => [q.x, q.z];
  for (const [s, way, l, w] of d.stairs) { // a landing before the gap in the railing, and the flight along the wall
    const m = w / 2 + .05, y = up(...P(by(s))), a = by(s + way * 1.1, m), b = by(s + way * (1.1 + l), m); plan.pieces.push(strip('landing', P(by(s - way * 1.1, m)), P(a), w, y, y), strip('steps', P(a), P(b), w, y, low(...P(b)))); }
  for (const [x, z, X, Z, w, k] of d.flights) plan.pieces.push(strip(k ? 'steps' : 'ramp', [x, z], [X, Z], w, up(x, z), low(X, Z)));
  { const p = d.bridge, y0 = up(...p[0]), y1 = low(...p.at(-1)), L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = L.slice(1).reduce((a, b) => a + b); let t = 0; // level as far as its first corner, then evenly down
    L.forEach((l, i) => { const a = i ? y0 + (y1 - y0) * t / all : y0; if (i) t += l; plan.pieces.push(strip('bridge', p[i], p[i + 1], 2.2, a, i ? y0 + (y1 - y0) * t / all : y0, i ? 1.1 : 0, i < L.length - 1 ? 1.1 : 0)); }); }
  // the terraces on the sand are level, and one step up
  EATS.forEach(e => { if (!e.deck) return; let y = -1e9; for (const u of [-1, 0, 1]) for (const v of [.4, OUT / 2, OUT]) y = Math.max(y, low(...P(by(e.s + u * (wide(e) + .55), v)))); plan.pieces.push(e.floor = strip('terrace', P(by(e.s, .1)), P(by(e.s, OUT)), wide(e) * 2 + 1.1, y + .05, y + .05));
    let foot = 1e9; for (const u of [-1, 0, 1]) foot = Math.min(foot, low(...P(by(e.s + u * (wide(e) + .55), OUT + .5)))); const n = Math.round((y + .05 - foot) / .17); if (n > 1) plan.pieces.push(e.steps = strip('steps', P(by(e.s, OUT)), P(by(e.s, OUT + n * .34)), wide(e) * 2 + 1.1, y + .05, foot)); });
  plan.tables = EATS.flatMap((e, i) => seats(e).map(([s, v]) => { const q = by(s, v); return [q.x, q.z, Math.atan2(q.uz, q.ux), 90001 + i, 1, e.shade]; }));
  const X = d.ring.filter((_, i) => !(i % 2)), Z = d.ring.filter((_, i) => i % 2); plan.box = [Math.min(...X) - 9, Math.max(...X) + 9, Math.min(...Z) - 9, Math.max(...Z) + 9];
  // railings: wherever one could fall more than half a metre
  const joined = (x, z, y) => { const q = seafront(x, z), g = H(x, z) + PAVED; return Math.abs(q - y) < .42 || g > y - .45; };
  const run = (list, n, f) => { let r = null; for (let i = 0; i <= n; i++) { const q = f(i); if (q) r ? r.push(q) : r = [q]; if (r && (!q || i === n)) { if (r.length > 1) list.push(r); r = null; } } };
  for (const p of plan.pieces) {
    const side = (t, a, n) => { const x = p.x + p.ux * t - p.uz * a, z = p.z + p.uz * t + p.ux * a, y = p.y0 + (p.y1 - p.y0) * Math.min(1, Math.max(0, t / p.l)); return joined(x + n[0] * .2, z + n[1] * .2, y) ? null : [x, z, y]; }, T = p.l + p.e + p.f, n = Math.ceil(T / HALF), m = Math.max(2, Math.ceil(p.w / HALF));
    for (const s of [-1, 1]) run(plan.rails, n, i => side(-p.e + T * i / n, s * p.w / 2, [-p.uz * s, p.ux * s]));
    for (const [t, s] of [[-p.e, -1], [p.l + p.f, 1]]) run(plan.rails, m, i => side(t, p.w * (i / m - .5), [p.ux * s, p.uz * s]));
  }
  for (let i = 0; i + 1 < plan.line.length; i++) { const a = plan.at[i], l = plan.at[i + 1] - a, n = Math.ceil(l / .2); run(plan.edge, n, k => { const s = Math.min(a + l * k / n, a + l - 1e-4), q = by(s), y = up(q.x, q.z), o = by(s, .3); return y - low(q.x, q.z) < .5 || Math.abs(seafront(o.x, o.z) - y) < .42 ? null : [q.x, q.z, y]; }); }
  plan.decks = d.decks.map(([x, z]) => { const [s] = along(x, z), q = by(s); return { x, z, yaw: Math.atan2(q.nx, q.nz) }; });
  // the long bench down the middle of the lower promenade, with gaps to pass
  plan.bench = []; for (let s = along(2935.5, -295.2)[0] + 8, e = along(3042, -401)[0] - 6; s + 12 < e; s += 25) { const a = by(s, 9.5), b = by(Math.min(e, s + 21), 9.5); plan.bench.push([a.x, a.z, b.x, b.z]); }
}
/** What stops a wheel: rows of [x, z, x, z], with the height of the ground that they guard. */
export function guards() {
  const out = [], add = (a, b, top) => out.push(Object.assign([a[0], a[1], b[0], b[1]], { top }));
  for (const [l, step] of [[plan.rails, 10], [plan.edge, 25]]) for (const r of l) for (let i = 0; i + 1 < r.length;) { const k = Math.min(r.length - 1, i + step); add(r[i], r[k], Math.min(r[i][2], r[k][2])); i = k; }
  for (const [a, b, c, d] of plan.bench) { const l = Math.hypot(c - a, d - b), nx = -(d - b) / l * .4, nz = (c - a) / l * .4, q = [[a + nx, b + nz], [c + nx, d + nz], [c - nx, d - nz], [a - nx, b - nz]]; q.forEach((p, i) => { const e = q[(i + 1) % 4]; for (let k = 0; k < (i % 2 ? 1 : 4); k++) { const n = i % 2 ? 1 : 4, f = t => [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t]; add(f(k / n), f((k + 1) / n), H(p[0], p[1]) + .1); } }); }
  for (const e of EATS) for (const [s, d] of tubs(e)) { const a = by(s, d - .8), b = by(s, d + .8); add([a.x, a.z], [b.x, b.z], H(a.x, a.z) + .2); }
  return out;
}
export { lower, land };
