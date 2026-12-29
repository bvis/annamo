import { Sheet, GLASS, box, flat, hash } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/shapes.js';
import { PALE, kit, plain, shops } from './badalonaKit.js';
/* Badalona between the Tres Xemeneies and the marina, after photographs taken from the street in December 2026: the wholesalers' halls with
   their blue glass and leaning eaves, the flats across the railway, the boat shed and the row of shops under rust-coloured panels. Outlines
   and most heights are the map's; how each front is shared out, the shops and the sides the photographs do not show are estimates. */
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), out = (a, b) => { const l = len(a, b) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], off = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
/** Axes along the longest wall of a house, x towards the sea; heights count from its own foot. */
const own = (w, units) => { let best = [0]; for (const u of units) for (const [x0, z0, x1, z1] of u.walls) { const l = Math.hypot(x1 - x0, z1 - z0); if (l > best[0]) best = [l, x1 - x0, z1 - z0]; } let [l, X, Z] = best; if (X < 0) { X = -X; Z = -Z; } return kit(w, { x: units[0].ring[0][0], z: units[0].ring[0][1], yaw: Math.atan2(-Z / l, X / l), y: Math.min(...units.map(u => u.base)) }); };
/** Every wall in its own axes: from a to b, looking left, between two heights. */
const faces = (K, units) => units.flatMap(u => u.walls.map(([x0, z0, x1, z1, lo]) => ({ a: K.back(x0, z0), b: K.back(x1, z1), lo: lo < .3 ? 0 : lo + K.height(u) - u.h, hi: K.height(u), u })).filter(f => len(f.a, f.b) > .08));
/** A face with its four corners in any order round, seen from the side of n. */
const quad = (w, K, pts, n, color) => { const P = pts.map(([x, h, z]) => { const [X, Z] = K.at([x, z]); return [X, K.up(h), Z]; }), e = P[1].map((v, i) => v - P[0][i]), f = P[2].map((v, i) => v - P[0][i]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], [ox, oz] = K.at([0, 0]), [nx, nz] = K.at([n[0], n[2]]), N = [nx - ox, n[1], nz - oz], s = c[0] * N[0] + c[1] * N[1] + c[2] * N[2] < 0 ? -1 : 1, l = Math.hypot(...c) || 1; w.add(flat(s < 0 ? [...P].reverse() : P, c.map(v => v * s / l), color)); };
/** The same sheets all round, one over the other: [up to which height, sheet, its rows for the whole height]. */
const strata = list => (w, units) => { const K = own(w, units), roof = list.roof ?? '#a9a59b'; for (const f of faces(K, units)) { let h = 0; for (const [top, sheet] of list) { const a = Math.max(h, f.lo), b = Math.min(top, f.hi), s = (typeof sheet === 'function' && sheet.length ? sheet(f, out(f.a, f.b)) : sheet)(); if (b > a) K.wall(f.a, f.b, a, b, s, { rows: top < 90 ? (b - a) / (top - h) : undefined }); h = top; } if (!f.lo) K.wall(f.a, f.b, -3, 0, footing()); } K.roofs(units, roof); list.more?.(w, K, units); };
const footing = plain('#a8a49a');

/* ---- the halls */
const EAVE = '#878f97', SOFFIT = '#96a1ad', FIN = '#8d9397', BLUE = '#5f9cc9', BLOCK = '#bdb6a5', FOOT = 4.7;
const curtain = once(() => { const s = new Sheet(12, 6.2, 60).r(0, 0, 12, 6.2, '#25405f'); s.floors = 1; for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) s.r(i * 1.2 + .03, j * 1.24 + .03, 1.14, 1.2, ['#24405f', '#2a4a6e', '#1f3753', GLASS][Math.floor(hash(i, j, 31) * 4)]); return s; });
const metal = once(() => { const s = new Sheet(14, 6.2, 60).r(0, 0, 14, 6.2, '#7d868e'); s.floors = 1; for (let x = 0; x < 14; x += 3.5) s.r(x, 0, .04, 6.2, '#676f77'); s.r(0, 2.55, 14, .04, '#676f77'); for (const [y, h] of [[.1, .75], [2.7, 1.25]]) { s.r(0, y, 14, h, '#d3d7d9'); for (let i = 0; i < 14; i++) s.r(i + .05, y + .06, .9, h - .12, hash(i, y, 5) < .25 ? '#9fb0bd' : '#34506c'); } return s; });
const SIGNS = ['#b9322f', '#f0efea', '#2e4f86', '#77b5a0', '#23262b', '#e9e6dc'];
const street = once(() => { const s = new Sheet(36, FOOT, 56); s.floors = 1; s.stone(BLOCK, 1.5, .78, 'rgba(90,84,72,.35)', 0, 0, 36, FOOT, .05).stains(24, .05);
  for (let i = 0; i < 6; i++) { const x = i * 6, k = [0, 1, 2, 0, 1, 1][i]; s.r(x, 0, .35, FOOT, '#aca595');
    if (k === 0) { s.r(x + .7, 0, 3.6, 4.1, BLUE); for (let y = .3; y < 4.1; y += .5) s.r(x + .7, y, 3.6, .03, '#4b86b2'); for (let j = 0; j < 4; j++) s.r(x + 1 + j * .8, 1.6, .5, .32, '#2c3f52'); }
    else { s.r(x + .7, 0, 3.6, 4.1, BLUE).r(x + .75, .05, 3.5, 3, '#2b2e33').r(x + .85, .3, 1.6, 2.65, GLASS).r(x + 2.55, .1, 1.6, 2.85, GLASS); if (k === 2) s.r(x + .7, 3.05, 3.6, 1.05, SIGNS[i % 6]); }
    s.r(x + 4.75, 0, 1, 2.2, '#3a3f45').r(x + 4.85, .1, .8, 2, GLASS).r(x + 4.55, 3.15, 1.35, .8, SIGNS[(i * 5 + 1) % 6]); } return s; });
/** `full`: the side along the railway has glass from end to end. `tall`: for the hall the map takes to be lower than its neighbours. */
const hall = ({ full = false, tall = 0 } = {}) => (w, units) => {
  const K = own(w, units), big = units.filter(u => K.height(u) > 6.2), H = tall || big.map(u => [K.height(u), u.area]).sort((p, q) => p[0] - q[0]).reduce((m, [h, a], _, l) => m.sum < l.reduce((s, q) => s + q[1], 0) / 2 ? { sum: m.sum + a, h } : m, { sum: 0, h: 12 }).h, G = H - 2.1;
  // the outline as whole fronts: walls that follow one another in a straight line are one
  const left = faces(K, big).filter(f => !f.lo).map(f => [f.a, f.b]), runs = [];
  while (left.length) { const run = [left.pop()]; for (let go = true; go;) { go = false; const i = left.findIndex(f => len(f[0], run.at(-1)[1]) < .5); if (i >= 0) { run.push(left.splice(i, 1)[0]); go = true; } const j = left.findIndex(f => len(f[1], run[0][0]) < .5); if (j >= 0) { run.unshift(left.splice(j, 1)[0]); go = true; } }
    const m = []; for (const [a, b] of run) { const q = m.at(-1), n = out(a, b), o = q && out(...q); if (q && n[0] * o[0] + n[1] * o[1] > .993) q[1] = b; else m.push([a, b]); } runs.push([m, len(m[0][0], m.at(-1)[1]) < .6]); }
  for (const [m, closed] of runs) {
    const edge = (i, d) => { const n = out(...m[i]), p = m[i - 1] ?? (closed ? m.at(-1) : null), q = m[i + 1] ?? (closed ? m[0] : null), turn = o => { if (!o) return n; const e = out(...o), k = 1 + n[0] * e[0] + n[1] * e[1]; return k < .35 ? n : [(n[0] + e[0]) / k, (n[1] + e[1]) / k]; }; return [off(m[i][0], turn(p), d), off(m[i][1], turn(q), d)]; };
    m.forEach(([a, b], i) => {
      const L = len(a, b), n = out(a, b), at = s => mix(a, b, s / L), [p, q] = edge(i, 2.2), yaw = Math.atan2(n[0], n[1]);
      K.wall(a, b, -3, 0, footing()); K.wall(a, b, 0, FOOT, street(), { rows: 1, shift: Math.floor(hash(a[0], a[1], 3) * 6) / 6 }); K.wall(a, b, G, H, footing());
      quad(w, K, [[a[0], G, a[1]], [b[0], G, b[1]], [q[0], H, q[1]], [p[0], H, p[1]]], [n[0], -1, n[1]], SOFFIT); quad(w, K, [[p[0], H, p[1]], [q[0], H, q[1]], [q[0], H + .32, q[1]], [p[0], H + .32, p[1]]], [n[0], 0, n[1]], EAVE); quad(w, K, [[a[0], H + .3, a[1]], [b[0], H + .3, b[1]], [q[0], H + .32, q[1]], [p[0], H + .32, p[1]]], [0, 1, 0], EAVE);
      const piece = (s, h, wide, high, deep, d, color, tilt = 0) => { const [x, z] = off(at(s), n, d); K.put(box(wide, high, deep, 0, 0, 0, color).rotateX(tilt).rotateY(yaw).translate(x, h, z)); };
      const glass = (s0, s1) => { K.wall(at(s0), at(s1), FOOT, G, curtain(), { rows: 1 }); for (let k = 0; k < 6; k++) piece((s0 + s1) / 2, FOOT + .12 + k * (G - FOOT - .1) / 5.4, s1 - s0, .09, .42, .2, FIN); }, cuts = [0];
      if (L < 20 || (full && n[1] * full[1] + n[0] * full[0] > .8)) { glass(0, L); for (let s = 24; s < L - 6; s += 24) cuts.push(s); }
      else { const c = Math.max(1, Math.round((L - 8) / 23)), step = (L - 8) / c; for (let k = 0; k < c; k++) { glass(k * step, k * step + 8); K.wall(at(k * step + 8), at((k + 1) * step), FOOT, G, metal(), { rows: 1 }); if (k) cuts.push(k * step); cuts.push(k * step + 8); } glass(L - 8, L); }
      if (L > 5) for (const s of [...cuts, L]) { const [x, z] = off(at(Math.min(L - .4, Math.max(.4, s))), n, 1.5); K.pole(BLUE, x, z, -1, FOOT + .4, .3); K.pole('#e6e8e8', x, z, FOOT + .4, H + 2.6, .13, .1, 8); }
      if (L > 12) for (let s = 3, k = 0; s < L - 3; s += 6, k++) { const r = hash(Math.round(a[0]) + k, Math.round(a[1]), 7); if (r < .22) piece(s, 3.05, 4, .05, 1.7, .85, r < .16 ? '#d6c7a6' : '#a8332f', .38); else if (r < .6) piece(s + 2, 3, 2.2, .07, 1.1, .6, '#6e747a', -.12); }
    });
  }
  for (const u of units) w.cap(u.ring, K.up(big.includes(u) ? H + .3 : K.height(u)), '#a9aaa5', u.holes);
  const low = units.filter(u => !big.includes(u)); K.clad(low, () => footing(), { floor: 6 });
};
export const halls = hall(), railHalls = (w, units) => { const K = own(w, units), [x, z] = K.back(6300, -5400), [X, Z] = K.back(6300 + 85, -5400 + 52); hall({ full: [(X - x) / 100, (Z - z) / 100] })(w, units); }, midHall = (w, units) => hall({ tall: 13 })(w, units);

/* ---- the old halls by the roundabouts: ribbed sheet, rust and crimson */
const ribbed = (color, dark) => once(() => { const s = new Sheet(14, 7.2, 56).r(0, 0, 14, 7.2, color); s.floors = 1; for (let x = 0; x < 14; x += .28) s.r(x, 0, .07, 7.2, dark); s.r(0, 6.95, 14, .25, '#33363a').r(0, 0, 14, .9, '#a98a5e'); s.r(1, 0, 3.4, 3.7, '#23262a').r(1.15, .1, 3.1, 2.7, GLASS).r(1, 2.9, 3.4, .8, '#ecebe6').r(6.2, 4.1, 5.2, 1.15, '#1f2328').r(6.3, 4.2, 5, .95, GLASS).r(7.4, 0, 2.6, 2.9, '#8b8f92').r(11.2, 0, 1.4, 2.4, '#2c3036'); return s; });
export const rustHall = strata([[99, ribbed('#a4543a', '#8a432d')]]), redHall = strata([[99, ribbed('#b32c40', '#952134')]]);

/* ---- a silver box over a pale foot, with a floor of ribbed concrete on top */
const silver = once(() => { const s = new Sheet(30, 7.2, 50).r(0, 0, 30, 7.2, '#aab4bd'); s.floors = 1; for (let y = 0; y < 7.2; y += .9) s.r(0, y, 30, .04, '#8f99a3'); for (let x = 0; x < 30; x += 5) s.r(x, 0, .06, 7.2, '#c8cfd5'); s.r(10, 1.2, 15, 4.5, '#cfd5d9').r(10.1, 1.3, 14.8, 4.3, '#28496f'); for (let x = 11.6; x < 25; x += 1.5) s.r(x, 1.3, .05, 4.3, '#1d3652'); return s; });
const board = once(() => { const s = new Sheet(12, 7, 50).r(0, 0, 12, 7, '#8f8a7f').stains(20, .12); s.floors = 1; for (let x = 0; x < 12; x += .3) s.r(x, 0, .04, 7, '#7d786e'); s.r(4, 3.2, 3.2, 1.7, '#c9ccca').r(4.1, 3.3, 3, 1.5, GLASS); return s; });
export const silverBox = strata([[4.2, plain('#c3c2ba', 12, 4.2)], [11.4, silver], [99, board]]);

/* ---- the flats across the railway */
const FLOOR = 3.05, CHALK = '#eceae4', stonework = once(() => { const s = new Sheet(12, 6.4, 55); s.floors = 1; s.stone('#b3aea2', .9, .4, 'rgba(110,104,92,.35)', 0, 0, 12, 6.4, .05); for (const x of [1.5, 7.5]) s.r(x, 3.9, 3, 1.5, '#4a5157').r(x + .08, 3.98, 2.84, 1.34, GLASS).r(x + .3, 0, 2.4, 2.9, '#737a80'); return s; });
const stacks = once(() => { const s = new Sheet(15, FLOOR * 4, 50).r(0, 0, 15, FLOOR * 4, CHALK).stains(8, .03); s.floors = 4; for (let f = 0; f < 4; f++) for (const [g, x] of [1.5, 9].entries()) { const y = f * FLOOR + .35; s.r(x, y, 4.4, 2.3, '#8a8d8f'); for (const [i, d, c] of [[0, 0, .8], [1, 1, .8], [2, 3.5, .85]]) { s.r(x + d, y, c, 2.3, '#d8dada').r(x + d + .06, y + .06, c - .12, 2.18, GLASS).r(x + d + .06, y + .06, c - .12, .85, '#9fbdbb'); const k = hash(f * 3 + i, g, 9); if (k < .4) s.r(x + d + .06, y + 2.24 - k * 3, c - .12, k * 3, '#d9d5ca'); } } return s; });
const shade = once(() => { const s = new Sheet(12, FLOOR * 4, 50).r(0, 0, 12, FLOOR * 4, '#6b6f73'); s.floors = 4; for (let f = 0; f < 4; f++) { const y = f * FLOOR; s.r(0, y + 2.6, 12, .45, CHALK); for (let i = 0; i < 4; i++) { const x = i * 3 + .3 + hash(f, i, 12) * .7; s.r(x, y + .05, 1.7, 2.35, '#3b4046').r(x + .07, y + .1, 1.56, 2.2, GLASS); if (hash(f, i, 13) < .35) s.r(x + .07, y + 1.2, 1.56, 1.1, '#c9c9c4'); } } return s; });
const blank = plain(CHALK, 12, 12, 3), small = plain('#d5d3cc');
/** White ends, windows in stacks inland, glass balconies all along the other side. */
export function whiteFlats(w, units) {
  const K = own(w, units), main = units.reduce((m, u) => u.area > m.area ? u : m), H = K.height(main), n = Math.round((H - 6.4) / FLOOR), pl = (H - 6.4) / n, rows = (H - 6.4) / pl / 4;
  const [cx, cz] = K.back(6300, -5400), [sx, sz] = K.back(6300 - 55, -5400 + 83), s = Math.sign(sz - cz) || 1; // which way the south-west lies
  for (const f of faces(K, [main])) { const [nx, nz] = out(f.a, f.b), L = len(f.a, f.b); K.wall(f.a, f.b, -3, 0, footing()); K.wall(f.a, f.b, 0, 6.4, stonework(), { rows: 1 });
    if (Math.abs(nz) > .7) { K.wall(f.a, f.b, 6.4, H, nz * s > 0 ? stacks() : shade(), { rows }); if (nz * s < 0 && L > 8) { const x0 = Math.min(f.a[0], f.b[0]), x1 = Math.max(f.a[0], f.b[0]), z = (f.a[1] + f.b[1]) / 2; for (let i = 0; i < n; i++) K.balcony('x', z, Math.sign(nz), x0, x1, 6.4 + i * pl, 1.3, PALE(), CHALK, .34); K.box(CHALK, x0, x1, H - .3, H + .5, Math.min(z, z + Math.sign(nz) * 1.4), Math.max(z, z + Math.sign(nz) * 1.4)); } }
    else { const near = f.a[1] * s < f.b[1] * s ? f.a : f.b, far = near === f.a ? f.b : f.a, e = mix(near, far, Math.min(.4, 4.5 / L)); K.wall(near, e, 6.4, H, shade(), { n: [nx, nz], rows }); K.wall(e, far, 6.4, H, blank(), { n: [nx, nz] }); } }
  const rest = units.filter(u => u !== main); K.clad(rest, () => small(), { floor: 6 }); K.roofs(units, '#b9b6ad');
}
export const darkTower = strata([[4.6, plain('#5b6064', 12, 4.6)], [99, shade]]);
const travertine = once(() => { const s = new Sheet(12, FLOOR * 4, 50); s.floors = 4; s.stone('#cfc6b1', 1.2, .5, 'rgba(120,110,90,.3)', 0, 0, 12, s.H, .08); for (let f = 0; f < 4; f++) for (const x of [1.2, 7.4]) { const y = f * FLOOR; s.r(x, y + .05, 2.6, 2.3, '#4b5054').r(x + .07, y + .1, 2.46, 2.2, GLASS); if (hash(f, x, 4) < .4) s.r(x + .07, y + 1.1, 2.46, 1.2, '#c9c4b6'); } return s; });
const slate = once(() => { const s = new Sheet(12, FLOOR * 4, 50); s.floors = 4; s.stone('#85847f', 1.5, .6, 'rgba(60,60,58,.3)', 0, 0, 12, s.H, .09).stains(20, .08); for (let f = 0; f < 4; f++) for (const x of [1, 5.2, 8.8]) s.r(x, f * FLOOR + 1, 1.8, 1.25, '#3c4043').r(x + .06, f * FLOOR + 1.06, 1.68, 1.13, GLASS); return s; });
export const cubes = strata([[12.2, travertine], [99, slate]]);

/* ---- by the water */
const louvre = once(() => { const s = new Sheet(10, 6, 60).r(0, 0, 10, 6, '#363b41'); s.floors = 1; for (let y = .3; y < 5.6; y += .3) s.r(.35, y, 9.3, .17, '#737a82'); for (const x of [3.4, 6.6]) s.r(x, .3, .06, 5.3, '#aab0b5'); return s.r(0, 5.65, 10, .35, '#4a5058'); });
export const boatShed = strata([[2.7, once(() => { const s = new Sheet(20, 2.7, 50).r(0, 0, 20, 2.7, '#8a8f93'); s.floors = 1; return s.r(1, 1.6, 7, .8, '#b1512f').r(10, 0, 6, 2.3, '#dfe1e1').r(10.1, 0, 5.8, 2.2, GLASS); })], [99, louvre]]);
const pierced = once(() => { const s = new Sheet(13.6, 2.6, 90).r(0, 0, 13.6, 2.6, '#a5472f').stains(14, .08); s.floors = 1; for (let i = 0; i < 4; i++) { const x = i * 3.4; s.r(x, 0, .08, 2.6, '#d9d5cc'); for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) if (hash(a + i * 9, b, 17) < .3) { const X = x + .3 + a * .42, Y = .25 + b * .28; s.r(X, Y, .34, .11, '#3c1d16'); if (hash(a + i * 9, b, 18) < .25) s.r(X + .11, Y - .11, .11, .33, '#3c1d16'); } } return s; });
const row = shops(2.7, '#dedcd5', 2.5, '#3a3d40', 11);
/** The shops stand on the quay, dug into the bank: their roof is level with the ground behind them. */
export function quayRow(w, units) {
  const K = own(w, units), TOP = .9, F = faces(K, units).filter(f => !f.lo); for (const u of units) w.cap(u.ring, K.up(TOP), '#a9a59b', u.holes);
  for (const f of F) { const n = out(f.a, f.b), L = len(f.a, f.b), [x, z] = K.at([0, 0]), [X, Z] = K.at(n); K.wall(f.a, f.b, -3, TOP, footing()); if (L < 30 || (X - x) * .85 + (Z - z) * .53 < .5) continue;
    const at = d => [off(f.a, n, d), off(f.b, n, d)], [a, b] = at(2.5), [p, q] = at(3), y = Math.atan2(n[0], n[1]), m = mix(p, q, .5), top = (e, g, h) => quad(w, K, [[e[0], h, e[1]], [g[0], h, g[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [0, 1, 0], '#a9a59b');
    K.wall(a, b, -3.4, -2.55, footing()); K.wall(a, b, -2.55, .15, row(), { rows: 1 }); top(f.a, f.b, TOP); for (const [e, g] of [[f.a, a], [f.b, b]]) for (const k of [n, [-n[0], -n[1]]]) K.wall(e, g, -3.4, TOP, footing(), { n: [k[1], -k[0]] });
    K.put(box(L, 2.4, .1, 0, 0, 0, '#93402a').rotateY(y).translate(m[0] - n[0] * .06, 1.3, m[1] - n[1] * .06)); K.wall(p, q, .1, 2.5, pierced(), { rows: 1 }); K.wall(p, q, .1, 2.5, pierced(), { n: [-n[0], -n[1]], rows: 1 }); }
}
