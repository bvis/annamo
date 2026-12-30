/* What is drawn by hand from the Quadraro to Anagnina: the tall arches of the Aqua Claudia, the basilica of Don Bosco, the gate and stages of Cinecittà, the towers that
   watched the fields, and the church of the Jubilee with its three sails. Where things stand and how high the houses are comes from the regional map and OpenStreetMap; ruins,
   fronts and all detail are by eye. */
import { THREE, Sheet, box, cap, drum, rod, tint } from '../../src/landmarks/kit.js';
import { BRONZE, PALE, TRAVERTINE, clad, facing, figure, once, place, street } from './centro.js';
import { aqueduct, footings, grouped, pierced, ruined, slab, spansOf } from './east.js';
import RIVER from './river.json';
import { circle, sidesOf } from '../../src/shared/ring.js';

// ---- the Aqua Claudia, of the year 52, stands three times as high as the aqueducts nearer the city
const CLAUDIA = spansOf(RIVER.claudia.map(l => [l, 22, 8.6])), THICK = 3.2;

// ---- the basilica of Don Bosco: a dome on a drum of tall windows over a block of brick and travertine
const BOSCO = facing(8275.5, 5515, -.884, -.468), LONG = 80, LEAD = '#8b9490';
const windows = once(() => { const s = new Sheet(10, 27, 30); s.stone('#d9c9ab', 1.6, .8, 'rgba(80,60,35,.13)', 0, 0, 10, 27, .05); s.r(0, 0, 10, 1.4, PALE); for (const x of [2, 6.2]) s.win(x, 9, 1.8, 11, { edge: PALE, rim: .25 }); s.tall = true; return s.r(0, 26, 10, 1, PALE); });
const bosco = { build(w, units) {
  const T = u => Math.min(u.h, 27); w.clad(units, windows(), T).roofs(units, T, '#c3bda9');
} };
/** Seen from far down the Tuscolana, so it stands for good. */
function dome(w) {
  const { x, z } = BOSCO, y = street(x, z) + 26, r = 16, P = [drum(r, r, 11, x, y, z, '#e2d8c2', 40), drum(r + 1, r + 1, 1, x, y + 11, z, PALE, 40), cap(r + .2, 14.6, x, y + 12, z, LEAD, 36), drum(2.4, 2.1, 4, x, y + 26, z, PALE, 12), cap(2.2, 1.8, x, y + 30, z, LEAD, 12), rod([x, y + 31.6, z], [x, y + 35, z], .12, BRONZE, .08, 5), box(1.5, .2, .2, x, y + 34, z, BRONZE)];
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * Math.PI * 2; P.push(box(1.9, 7.6, .4, 0, 0, r - .02, '#46525a').rotateY(a).translate(x, y + 5.4, z), box(.5, 10.6, .7, 0, 0, r + .15, PALE).rotateY(a + Math.PI / 24).translate(x, y + 5.4, z)); }
  w.add(...P); const G = street(...place(BOSCO, [0, LONG / 2 + 6])), Q = [pierced(slab(46, 31), [-15, 0, 15].map(m => [m, 4, 15]), 2, LONG / 2 - .6, '#e0d4bb'), box(47, 1, 3, 0, 31.2, LONG / 2 + .3, PALE), box(50, 1.4, 12, 0, 0, LONG / 2 + 5, TRAVERTINE)]; for (const m of [-15, 0, 15]) Q.push(box(5, 9, .3, m, 4.6, LONG / 2 - .7, '#4b3a28')); for (const m of [-22, -7.5, 7.5, 22]) Q.push(...figure(m, 31.6, LONG / 2 + .4, 2.6, PALE)); w.put(BOSCO, Q, G);
}
// The white-stone arcades round its square
const square = once(() => { const s = new Sheet(7.2, 32, 34); s.stone('#e6e0d2', 1.6, .8, 'rgba(80,70,50,.1)', 0, 0, 7.2, 32, .05).r(1, 0, 5.2, 7.2, '#3d4143').r(1, 5.8, 5.2, 1.4, '#e9e4d8'); for (let y = 8.6; y < 31; y += 3.4) for (const x of [.8, 4.2]) s.r(x, y, 2.2, 2.2, '#f1ede2').r(x + .15, y + .1, 1.9, 1.9, '#4a5964').r(x + 1.05, y + .1, .08, 1.9, '#e9e4d8'); s.tall = true; return s; });

// ---- Cinecittà: the red gatehouse of 1937 along the Tuscolana, behind it stages like barns with their number on the wall
const RED = '#b9583f', stage = once(() => { const s = new Sheet(24, 14, 26); s.stone('#d79a63', 8, 14, 'rgba(90,50,20,.12)', 0, 0, 24, 14, .05); s.r(0, 0, 24, 1, '#b5794b').r(3, 0, 5, 6, '#7a6f62').r(3.2, 0, 2.2, 5.8, '#8e8375').r(5.6, 0, 2.2, 5.8, '#8e8375').r(12, 9.6, 9, .3, '#b5794b'); s.tall = true; return s.stains(30, .1); });
const office = once(() => { const s = new Sheet(7, 9, 34); s.r(0, 0, 7, 9, RED).r(0, 0, 7, 1, '#d9cdb6').r(0, 8.4, 7, .6, '#e6dcc8'); for (const y of [1.6, 5.2]) for (const x of [.9, 4.4]) s.r(x - .15, y - .15, 1.9, 2.4, '#e6dcc8').r(x, y, 1.6, 2.1, '#43525c').r(x + .75, y, .1, 2.1, '#e6dcc8'); s.tall = true; return s.stains(12, .08); });
const letters = once(() => { const s = new Sheet(30, 3.4, 40); s.r(0, 0, 30, 3.4, RED); s.text('CINECITTÀ', 15, .75, 2.5, '#f3ecdc', '600 1px "Arial Narrow", Arial, sans-serif', 26); return s; });
const GATE = facing(9010, 6462, -.6, .8);
function gate(w) {
  const y = street(GATE.x, GATE.z); w.put(GATE, [pierced(slab(34, 7.6), [-9, -3, 3, 9].map(m => [m, 2.3, 3.4]), 6, -3, RED), box(35, .6, 7, 0, 7.8, 0, '#e6dcc8'), box(31, 3.8, .5, 0, 9.9, 2.4, RED)], y); w.hang(GATE, letters(), -15, 15, y + 8.2, y + 11.6, 2.7);
}

// ---- the church of the Jubilee, by Richard Meier: three sails of white concrete, each higher than the last, with glass between them
const JUBILEE = facing(9906, 2886, .1, -.995), WHITE = '#f2f1ec';
const plain = once(() => { const s = new Sheet(8, 8, 30); s.r(0, 0, 8, 8, WHITE); for (let i = 0; i < 8; i += 2) s.r(i, 0, .05, 8, '#dad8d0').r(0, i, 8, .05, '#dad8d0'); s.tall = true; return s; });
/** A piece of a sphere, `out` metres to the side: `high` at its peak. */
const sail = (out, high, long) => { const R = 38, g = new THREE.SphereGeometry(R, 22, 14, 0, long / R, Math.PI / 2 - high / R * 1.12, high / R * 1.12).toNonIndexed(), b = g.clone().scale(.985, 1, .985), i = b.getAttribute('position').array, n = b.getAttribute('normal').array;
  for (let k = 0; k < i.length; k += 9) for (let c = 0; c < 3; c++) { [i[k + c], i[k + 3 + c]] = [i[k + 3 + c], i[k + c]]; } for (let k = 0; k < n.length; k++) n[k] *= -1;
  return [g, b].map(q => tint(q.rotateY(long / R / 2 - Math.PI / 2 + Math.PI / 2).translate(R - out, 0, 0), WHITE)); };
const jubilee = { build(w, units) {
  const T = u => Math.min(u.h, 11); w.clad(units, plain(), T).roofs(units, T, '#dcdad2');
} };
function sails(w) { const y = street(JUBILEE.x, JUBILEE.z); w.put(JUBILEE, [...sail(20, 17, 24), ...sail(14.5, 22, 30), ...sail(9, 27, 34), box(5, 22, 21, 12.6, 11, 0, WHITE), box(16, .4, 26, -1, 15, 0, '#7c919b')], y); }

// ---- the towers of the Campagna
const TOWERS = [[8687, 4059, 7.6, 14], [10013, 5874, 8.4, 9], [7556, 5030, 8, 12]];
function tower(w, [x, z, a, h]) { const y = street(x, z), r = [[-a, -a], [a, -a], [a, a], [-a, a]].map(([p, q]) => [x + p / 2, z + q / 2]); w.block(r, y - 1, y + h, '#8b6f55', ruined(), '#7d6a55'); w.add(box(a * .5, 1.8, a, x - a * .25, y + h + .8, z, '#9a7253'), box(1, 2.2, .2, x, y + h * .6, z + a / 2 + .02, '#2e2a26'), box(.2, 2.2, 1, x + a / 2 + .02, y + h * .45, z, '#2e2a26')); }

/** Stages in a row, each with its number. */
const number = n => once(() => { const s = new Sheet(6, 5, 40); s.r(0, 0, 6, 5, '#d79a63'); s.text(String(n), 3, .9, 3.6, '#5a3a24', '600 1px "Arial Narrow", Arial, sans-serif', 5.6); return s; });
const studio = n => { const num = number(n); return { build(w, units) {
  w.clad(units, stage(), u => u.h).roofs(units, u => u.h, '#b56a48'); const u = units.reduce((a, b) => b.area > a.area ? b : a); let best = null;
  for (const [x0, z0, x1, z1] of u.walls) { const L = Math.hypot(x1 - x0, z1 - z0); if (!best || L > best.L) best = { L, x0, z0, x1, z1 }; }
  const { L, x0, z0, x1, z1 } = best, nx = (z1 - z0) / L, nz = -(x1 - x0) / L, side = (x0 - u.x) * nx + (z0 - u.z) * nz > 0 ? 1 : -1, F = facing((x0 + x1) / 2, (z0 + z1) / 2, nx * side, nz * side), y = u.base - w.base + Math.min(u.h, 12);
  w.hang(F, num(), -3, 3, y - 5.6, y - .6, .12);
} }; };
/** Cinema offices and the school of film, red with stone frames. */
const red = clad(office, '#b56a48');
const nothing = { open: true, build() {} };
export const TUSCOLANA = Object.fromEntries([
  [199225, bosco], [6839002, jubilee],
  [4821712, nothing], [1849556, nothing], // two of the towers, which stand by themselves, see `towers`
  ...[1414532, 40166, 2548189, 7968367, 7052365, 5768155, 5391038].map(b => [b, clad(square, '#c3bda9')]),
  ...[[6670558, 1], [6605936, 2], [1048381, 3], [5632587, 4], [973792, 5], [6320624, 6], [3202416, 7], [2928509, 8], [8883392, 9], [6092102, 10], [7808817, 11], [8014215, 12], [2114238, 13], [5156012, 14], [2954353, 15], [534828, 18]].map(([b, n]) => [b, studio(n)]),
  ...[4771947, 519718, 1572301, 5790181, 4829111, 4803972, 5864341, 4549463, 3606646, 4439483, 3947640].map(b => [b, red]),
]);
export const BARRIERS = [...CLAUDIA.flatMap(({ F, L, arches }) => footings(F, L, arches, THICK / 2)), ...TOWERS.flatMap(([x, z, a]) => sidesOf(circle(x, z, a * .6, 6))), ...footings(GATE, 34, [-9, -3, 3, 9].map(m => [m, 2.3]), 3)];

export function tuscolana(stand) {
  for (const l of grouped(CLAUDIA, s => [s.F.x, s.F.z])) stand(w => aqueduct(w, l, THICK), 1400);
  stand(dome, 4000); stand(gate, 700); stand(sails, 1200); for (const t of TOWERS) stand(w => tower(w, t), 900);
}
/** Where it goes: see src/landmarks/pieces.js. */
export const PIECE = { walls: BARRIERS, houses: TUSCOLANA, stands: tuscolana };
