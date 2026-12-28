import { THREE } from '../shared/util.js';
import { Kit, pair } from './light.js';
import { ESC, PASS, PIT } from './plan.js';
import { escalator, treads } from './fittings.js';
import { arch } from './tracks.js';
/* The two ends of the platforms: the mouth of the tunnel, and beside it the ways up to the halls. `e` is the end, 1 or -1. */
const D = [1, -1], PI = Math.PI, BACK = [0, 1, 0];
const arc = (z, w) => 2.3 + 1.75 * Math.sqrt(Math.max(0, 1 - (z / w) ** 2));
/** Half the width of the tunnel: wider than its mouth, for the trains to clear it. */
export const boreOf = p => p.edge + .34;
/** The tunnel cut across. */
export function tubeOf(p) {
  const B = boreOf(p), tube = [[-B, -PIT - .2]]; for (let i = 0; i <= 20; i++) { const z = -B * Math.cos(PI * i / 20); tube.push([z, arc(z, B)]); }
  tube.push([B, -PIT - .2]); return tube;
}
export function endWall(c, e) {
  const { K, M, p, rows, tiles } = c, { half, edge, lane, shut } = p, X = e * half; K.under(rows, .05);
  K.sweep(M.dark, tubeOf(p), ...pair(X, e * (half + 45)), { to: [0, 0], color: '#6d675c', step: 3 }); K.sheet(M.cap, [e * (half + 44), -2, -edge - 1], [0, 0, 2 * edge + 2], [0, 7, 0], { to: BACK, color: '#000' });
  const cols = columns(c, X); K.under(rows, tiles ? .34 : .1);
  if (tiles || c.style) for (const col of cols) if (col.m > edge && !(col.m > lane && col.m < shut)) dado(c, col);
  for (const { A, B, m } of cols) aboveDoors(c, A, B, m > edge && m < lane);
  if (tiles) for (const d of D) besideTunnel(c, e, d);
}
/** The wall in pieces from side to side, each with the points of its lower edge A, those of its upper edge B, and how far out its middle lies. */
function columns({ p: { edge, lane, shut }, V, W }, X) {
  const cols = [];
  for (const [a, b, n] of [[-W, -shut, 1], [-shut, -lane, 3], [-lane, -edge, 2], [-edge, edge, 24], [edge, lane, 2], [lane, shut, 3], [shut, W, 1]]) {
    if (b - a < .01) continue;
    const A = [], B = [], m = Math.abs((a + b) / 2), foot = z => m < edge ? arc(z, edge) : m > lane && m < shut ? PASS.high : 0;
    for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; A.push([X, foot(z), z]); B.push([X, Math.max(arch(V, W, z), PASS.high), z]); }
    cols.push({ A, B, m });
  }
  return cols;
}
/** Tiles as high as the openings. The rest of the wall then begins over them. */
function dado({ K, M, p, tiles }, col) {
  const top = col.A.map(q => [q[0], PASS.high, q[2]]), own = tiles && col.m < p.lane;
  K.web(own ? M.relief : M.tile, col.A, top, 5, { to: BACK, uv: (i, j, q) => own ? [q[2] / tiles.size / 4, q[1] / tiles.size / 4] : [q[2], q[1]] }); col.A = top;
}
function aboveDoors({ K, M, V, spec, tiles }, A, B, narrow) {
  const even = V.concrete || V.plain, color = !narrow ? '#b9b7b0' : tiles ? V.concrete : spec.ends ?? '#cfcdc4';
  K.web(narrow ? M.plain : M.vault, A, B, 5, { to: BACK, uv: (i, j, q) => [q[2] / V.pitch, even ? q[1] / V.pitch : q[1]], color });
}
/** A lamp, the number of the track, a hoop to hold. */
function besideTunnel({ K, M, S, p: { half, edge, lane } }, e, d) {
  const X = e * half, c = d * (edge + lane) / 2, h = X - e * .4, foot = d * (edge + .3), [x0, x1] = pair(X, X - e * .1);
  K.block(M.glow, x0, 2.36, c - .3, x1, 2.41, c + .3, { glow: .7, step: 9 }); K.sheet(M.signs, [X - e * .02, 1.86, c - e * .19], [0, 0, e * .38], [0, .2, 0], { to: BACK, uv: S.at['via' + (d > 0 ? 0 : 1)] });
  const hoop = Array.from({ length: 11 }, (_, i) => { const a = PI * i / 10; return [h, .78 + .16 * Math.sin(a), foot - .16 * Math.cos(a)]; });
  K.tube(M.plain, [[h, 0, foot - .16], ...hoop, [h, 0, foot + .16]], .022, { color: '#b4b8ba' });
}
/** The way up on side d: a short passage, then stairs with an escalator along the outer wall. */
export function wayUp(c, e, d) {
  const { K, p: { half, far, lane, shut, top } } = c, x0 = e * half, x1 = e * (half + PASS.flat), x2 = e * far, a = d * lane, b = d * shut, m = (a + b) / 2;
  const ramp = x => (Math.abs(x) - half - PASS.flat) / PASS.run * top, [f0, f1] = pair(x0, x1), [z0, z1] = pair(a, b);
  const lamps = [{ along: 'x', a: f0, b: f1, y: PASS.high - .1, c: m, power: .75 }]; for (let i = 0; i < 4; i++) { const x = x1 + (x2 - x1) * (i + .5) / 4; lamps.push({ along: 'z', a: z0, b: z1, y: ramp(x) + PASS.high - .1, c: x, power: .55 }); }
  const way = { e, d, x0, x1, x2, a, b, m, lamps, ramp, st: b - d * (ESC.wide + .02) }; // st: where the stairs end and the escalator begins
  K.under(lamps, .42); passage(c, way); stairs(c, way); moving(c, way); lightsAndSign(c, way);
}
function passage({ K, M, p: { top }, lid, tiles }, { x0, x1, x2, a, b, m, ramp }) {
  const roof = x => Math.min(ramp(x) + PASS.high + .1, top + 2.4), steps = n => Array.from({ length: n + 1 }, (_, i) => x1 + (x2 - x1) * i / n);
  K.sheet(tiles ? M.relief : M.hall, [x0, 0, a], [x1 - x0, 0, 0], [0, 0, b - a], { to: [0, 9, 0], uv: tiles ? [0, 0, PASS.flat / tiles.size / 4, 2.6 / tiles.size / 4] : [0, 0, PASS.flat, 2.6] }); K.sheet(M.plain, [x0, PASS.high, a], [x1 - x0, 0, 0], [0, 0, b - a], { to: [0, -9, 0], color: lid });
  for (const z of [a, b]) {
    K.sheet(M.tile, [x0, 0, z], [x1 - x0, 0, 0], [0, PASS.high, 0], { to: [x0, 1, m], uv: [0, 0, 3, 2.5], step: .8 });
    K.web(M.tile, steps(10).map(x => [x, ramp(x) - .2, z]), steps(10).map(x => [x, roof(x), z]), 3, { to: [x1, 2, m], uv: (i, j, q) => [q[0], q[1]] });
  }
  K.web(M.plain, steps(8).map(x => [x, roof(x), a]), steps(8).map(x => [x, roof(x), b]), 2, { to: [x1, 0, m], color: lid });
}
function stairs({ K, M, p: { top } }, { x0, x1, x2, a, m, st }) {
  const run = Math.abs(st - a), n = Math.round(top / .175), w = (x2 - x1) / n;
  for (let i = 0; i < n; i++) {
    const x = x1 + (x2 - x1) * i / n, y = top * i / n; K.sheet(M.hall, [x, y, a], [0, 0, st - a], [0, top / n, 0], { to: [x0, 1, m], uv: [0, 0, run, .17], color: '#a9a69c' });
    K.sheet(M.hall, [x, y + top / n, a], [w, 0, 0], [0, 0, st - a], { to: [0, 99, 0], uv: [0, 0, .3, run] }); K.sheet(M.plain, [x, y + top / n + .003, a], [w * .16, 0, 0], [0, 0, st - a], { to: [0, 99, 0], color: '#d8d3c0' });
  }
}
/** The escalator, its steps apart from the rest because they move, and the handrails. */
function moving({ K, M, p: { top }, group, belts }, { e, d, x1, x2, a, b, st, lamps }) {
  K.web(M.plain, [[x1, 0, st], [x2, top, st]], [[x1, -.4, st], [x2, top - .4, st]], 6, { to: [x1, 1, a], color: '#8f9699' });
  const mid = b - d * ESC.wide / 2, steps = new Kit().under(lamps, .42), go = new THREE.Group(); escalator(K, M, x1, x2, mid, top);
  const [w, h] = treads(steps, M, x1, x2, mid, top); for (const q of steps.meshes()) go.add(q); group.add(go); belts.push({ go, w, h });
  for (const [z, s] of [[a, 1], [st, -1]]) K.tube(M.plain, [[x1 - e * .3, .92, z + s * d * .07], [x1, .95, z + s * d * .07], [x2 - e * .02, top + .95, z + s * d * .07]], .021, { color: '#a4a9ab' });
}
function lightsAndSign({ K, M, S, spec }, { e, x0, m, lamps }) {
  for (const l of lamps) if (l.along === 'x') K.block(M.glow, l.a + .3, l.y, m - .06, l.b - .3, l.y + .08, m + .06, { glow: 1, step: 9 }); else K.block(M.glow, l.c - .06, l.y + .06, l.a + .5, l.c + .06, l.y + .14, l.b - .5, { glow: 1, step: 9 });
  // over the opening: which streets these stairs lead to
  const k = spec.exits.findIndex(k => k.e === e); if (k >= 0) K.sheet(M.signs, [x0 - e * .04, PASS.high + .06, m - e * 1.25], [0, 0, e * 2.5], [0, .16, 0], { to: [0, 1, m], uv: S.at['exit' + k], glow: 1.1 });
}
