/* What is drawn by hand from the Circus Maximus to Testaccio: the city's walls and their gates, the Pyramid, the Baths of Caracalla,
   the Acqua Paola fountain and the churches of the Aventine and Trastevere. Where things stand comes from the regional map and
   OpenStreetMap; heights of walls and ruins, and all their detail, are by eye. */
import { THREE, Sheet, drum, box, rod, tint, flat } from '../../src/landmarks/kit.js';
import { BRONZE, GRANITE, MARBLE, PALE, TRAVERTINE, church, column, facing, figure, fountain, gable, later, once, place, street, tower, triumph } from './centro.js';
import RIVER from './river.json';

const BRICK = '#a87458', DARK = '#8f6049';
const masonry = once(() => { const s = new Sheet(12, 9, 44); s.stone(BRICK, .5, .16, 'rgba(70,35,20,.22)', 0, 0, 12, 9, .2); for (const [x, y, w, h] of [[1, 1.2, 3, 1.6], [6.4, 4.8, 3.6, 1.4], [9.4, .8, 1.8, 2.2]]) s.r(x, y, w, h, 'rgba(206,180,142,.4)'); for (const x of [2.6, 8.4]) s.r(x, 5.8, .3, 1.1, '#3b2a21'); s.tall = true; return s.r(0, 0, 12, 1, 'rgba(70,64,44,.3)').band(8.3, .3, '#c2a07e', .3).stains(40, .16); });

// middle, the way it looks, length of the wall between the towers, their radius, heights, and the archway
const GATES = [
  [1289, 3522, -.2, .98, { L: 15, r: 4.6, H: 13, top: 17, holes: [[0, 2.7, 7.4]] }],                    // Porta San Paolo
  [2953, 3879, .22, .975, { L: 14, r: 6.4, H: 16, top: 26, holes: [[0, 2.4, 7]], stone: '#e2d9c4' }],    // Porta San Sebastiano, marble below
  [3545, 2523, .4, .917, { L: 15, r: 5, H: 13, top: 19, holes: [[0, 2.2, 6]] }],                       // Porta Asinaria
  [3679, 1215, .995, -.1, { L: 13, r: 4, H: 13, top: 16, holes: [[0, 2.4, 6.4]] }],                   // Porta Tiburtina
];

// ---- the walls: the lines of river.json's `rampart`, each with its height, in pieces that follow the ground
const THICK = 1.3, PIECE = 12;
/** Porta Maggiore, in east.js, stands in the line of the wall. */
const MAGGIORE = [4083.5, 1884.6, 19];
const RUNS = RIVER.rampart.flatMap(([h, l]) => { const o = []; for (let i = 0, d = 0; i + 3 < l.length; i += 2) { const [a, b, c, e] = l.slice(i, i + 4), L = Math.hypot(c - a, e - b), n = Math.ceil(L / PIECE); if (L < .3) continue; for (let k = 0; k < n; k++) { const at = t => [a + (c - a) * t, b + (e - b) * t]; d += L / n; const post = h > 8 && d > 30; if (post) d = 0; o.push({ h, a: at(k / n), b: at((k + 1) / n), nx: (e - b) / L, nz: -(c - a) / L, w: L / n, post }); } } return o; }).filter(({ a, b }) => !GATES.some(([x, z, , , o]) => Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z) < o.L / 2 + o.r * 2.4) && Math.hypot((a[0] + b[0]) / 2 - MAGGIORE[0], (a[1] + b[1]) / 2 - MAGGIORE[1]) > MAGGIORE[2]);
function rampart(w, runs) {
  for (const { h, a, b, nx, nz, w: L, post } of runs) {
    const y0 = street(...a), y1 = street(...b), P = s => [a, b].map(([x, z]) => [x + nx * THICK * s, z + nz * THICK * s]);
    for (const s of [1, -1]) { let [p, q] = P(s), [f, g] = [y0, y1]; if (s > 0) { [p, q] = [q, p]; [f, g] = [g, f]; } w.tri(masonry(), [[p[0], f - 1.5, p[1]], [q[0], g - 1.5, q[1]], [q[0], g + h, q[1]], [p[0], f + h, p[1]]], [[0, 0], [L / 12, 0], [L / 12, 1], [0, 1]], [nx * s, 0, nz * s]); }
    const [p, q] = P(1), [r, s] = P(-1); w.add(flat([[p[0], y0 + h, p[1]], [q[0], y1 + h, q[1]], [s[0], y1 + h, s[1]], [r[0], y0 + h, r[1]]], [0, 1, 0], '#9c8a68'));
    for (const [e, y, k] of [[a, y0, -1], [b, y1, 1]]) { const u = [-nz * k, 0, nx * k], c = [e[0] + nx * THICK, e[1] + nz * THICK], d = [e[0] - nx * THICK, e[1] - nz * THICK], m = k > 0 ? [c, d] : [d, c]; w.add(flat([[...m[0], -1.5], [...m[1], -1.5], [...m[1], h], [...m[0], h]].map(([x, z, v]) => [x, y + v, z]), u, DARK)); }
    if (post) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = street(x, z); w.block([[-3.4, -2.2], [3.4, -2.2], [3.4, 2.2], [-3.4, 2.2]].map(p => place(facing(x, z, nx, nz), p)), y - 1.5, y + h + 3, '#9c8a68', masonry()); }
  }
}

// ---- gates: two round towers with a wall between them
const curtain = once(() => { const s = new Sheet(10, 12, 40); s.stone('#b98c68', .6, .22, 'rgba(70,40,22,.24)', 0, 0, 10, 12, .16); for (const x of [2, 6.6]) s.fill(x, 7.4, 1.2, 2.2, 'round', '#33251d'); s.tall = true; return s.band(6.2, .4, TRAVERTINE, .4).stains(30, .14); });
function gate(w, x, z, nx, nz, { L, r, H, top, holes, stone = TRAVERTINE }) {
  const F = facing(x, z, nx, nz), y = street(x, z), S = new THREE.Shape([[-L / 2, -1], [L / 2, -1], [L / 2, H], [-L / 2, H]].map(p => new THREE.Vector2(...p)));
  for (const [c, a, h] of holes) { const p = new THREE.Path(); p.moveTo(c - a, -.99); p.lineTo(c - a, h - a); p.absarc(c, h - a, a, Math.PI, 0, true); p.lineTo(c + a, -.99); p.closePath(); S.holes.push(p); }
  const P = [tint(new THREE.ExtrudeGeometry(S, { depth: 5, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -2.5), stone), box(L, .5, 5.6, 0, H * .62, 0, PALE)];
  for (let i = 0, n = Math.floor(L / 2.2); i < n; i++) P.push(box(1.2, 1.2, .7, (i + .5 - n / 2) * L / n, H + .6, 2.1, BRICK));
  for (const s of [-1, 1]) { const X = s * (L / 2 + r * .55); P.push(drum(r * 1.05, r, top * .42, X, -1, 2, stone, 16), drum(r * 1.12, r * 1.12, .7, X, top * .42 - 1, 2, PALE, 16)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; P.push(box(1.3, 1.3, .7, 0, top + .6, r - .4, BRICK).rotateY(a).translate(X, 0, 2)); } }
  w.put(F, P, y);
  for (const s of [-1, 1]) w.block(Array.from({ length: 14 }, (_, i) => place(F, [s * (L / 2 + r * .55) + r * Math.cos(i / 14 * 6.2832), 2 + r * Math.sin(i / 14 * 6.2832)])), y + top * .42 - 1, y + top, '#9c8a68', curtain());
}
const doorway = ([x, z, nx, nz, { L, r, holes }]) => { const F = facing(x, z, nx, nz), a = holes[0][1], e = L / 2 + r * 1.6; return [-1, 1].flatMap(s => [[s * a, -2.5, s * a, 2.5], [s * a, 2.5, s * e, r + 2], [s * a, -2.5, s * e, -2.5]].map(([a, b, c, d]) => [...place(F, [a, b]), ...place(F, [c, d])])); };

// ---- the Pyramid of Cestius: 36 m of brick under marble that is white again since 2015
const cestius = once(() => { const s = new Sheet(30, 38, 26); s.stone('#e9e5da', 1.7, .8, 'rgba(90,88,78,.3)', 0, 0, 30, 38, .07); s.text('C·CESTIVS·L·F·POB·EPVLO·PR·TR·PL', 15, 20, 1.5, '#6d675a', '600 1px Georgia, serif', 15); return s.stains(40, .1); });
const pyramid = { open: true, build(w, units) {
  const u = units[0], r = u.ring, T = [u.x, 36.4, u.z]; let A = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; });
  r.forEach((p, i) => { let q = r[(i + 1) % r.length]; if (A < 0) [p, q] = [q, p]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) return; const n = new THREE.Vector3((q[1] - p[1]) / l, .4, -(q[0] - p[0]) / l).normalize().toArray(); w.tri(cestius(), [[q[0], -.5, q[1]], [p[0], -.5, p[1]], T], [[0, 0], [l / 30, 0], [l / 60, 1]], n); });
} };

// ---- the Baths of Caracalla: high walls of brick with torn tops, roofless
const BATHS = { ...facing(2280, 3203, .702, -.712) }, FLOOR = [[-102, -55], [102, -55], [102, 55], [-102, 55]];
/** Walls in the axes of the block: from, to, height, and its arches as [how far along, half width, height]. */
const row = (n, l, a, h, from = 0) => Array.from({ length: n }, (_, i) => [from + (i + .5) * l / n, a, h]);
const RUINS = [
  [-102, 55, 102, 55, 21, row(12, 204, 3.4, 9)], [-102, -55, -38, -55, 25, row(4, 64, 4, 11)], [38, -55, 102, -55, 25, row(4, 64, 4, 11)], [-102, -55, -102, 55, 19, row(6, 110, 4, 10)], [102, -55, 102, 55, 22, row(6, 110, 4, 10)],
  [-60, -55, -60, 55, 27, row(5, 110, 5, 13)], [60, -55, 60, 55, 28, row(5, 110, 5, 13)], [-60, 22, 60, 22, 30, row(5, 120, 7.5, 18)], [-60, -24, 60, -24, 29, row(5, 120, 7.5, 17)], [-28, -24, -28, 22, 31, row(2, 46, 6, 16)], [28, -24, 28, 22, 31, row(2, 46, 6, 16)], [-82, -40, -82, 40, 12, row(5, 80, 4, 8)], [82, -40, 82, 40, 14, row(5, 80, 4, 8)],
];
const CALDARIUM = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * Math.PI * 1.5 + Math.PI * .75; return [17.5 * Math.cos(a), -66 + 17.5 * Math.sin(a), [27, 11, 8, 30, 28, 7, 13, 24][i]]; });
const torn = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
function baths(w) {
  const y = Math.min(...FLOOR.map(p => street(...place(BATHS, p)))), P = [];
  RUINS.forEach(([a, b, c, d, h, arches], k) => {
    const L = Math.hypot(c - a, d - b), n = Math.max(4, Math.round(L / 7)), S = new THREE.Shape(); S.moveTo(0, -2); S.lineTo(L, -2);
    for (let i = n; i > 0; i--) { const v = h * (1 - .4 * torn(i, k) ** 3); S.lineTo(L * i / n, v); S.lineTo(L * (i - .55 - .3 * torn(i, k + 40)) / n, v - torn(i, k + 20) * 1.3); } S.closePath(); // worn, with gaps
    for (const [m, r, q] of arches) { const t = Math.min(q, h * .6), p = new THREE.Path(); p.moveTo(m - r, -1.99); p.lineTo(m - r, t - r); p.absarc(m, t - r, r, Math.PI, 0, true); p.lineTo(m + r, -1.99); p.closePath(); S.holes.push(p); if (h > 20 && t + 6.5 < h * .6 + 2) { const q = new THREE.Path(), e = t + 2.4; q.moveTo(m - 1.6, e); q.lineTo(m - 1.6, e + 1.8); q.absarc(m, e + 1.8, 1.6, Math.PI, 0, true); q.lineTo(m + 1.6, e); q.closePath(); S.holes.push(q); } }
    P.push(tint(new THREE.ExtrudeGeometry(S, { depth: 3.6, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -1.8), ['#b98a6c', '#c09373', '#b08163'][k % 3]).rotateY(-Math.atan2(d - b, c - a)).translate(a, 0, b));
  });
  for (const [x, z, h] of CALDARIUM) P.push(box(5.4, h + 2, 5.4, 0, h / 2 - 1, 0, '#b98a6c').rotateY(-Math.atan2(z + 66, x)).translate(x, 0, z));
  w.put(BATHS, P, y); w.cap(FLOOR.map(p => place(BATHS, p)), y + .12, '#b7a688');
}
/** A wall stops wheels between its arches. */
const piers = RUINS.flatMap(([a, b, c, d, , arches]) => { const L = Math.hypot(c - a, d - b), at = t => place(BATHS, [a + (c - a) * t / L, b + (d - b) * t / L]); let from = 0; return [...arches, [L, 0]].map(([m, r]) => { const s = [...at(from), ...at(m - r)]; from = m + r; return s; }); });

// ---- the great fountain on the Janiculum: five arches like a triumphal arch, water from Lake Bracciano
const PAOLA = facing(-139.5, 2178, .72, -.69), PAOLA_POOL = [[-13, 1.6], [13, 1.6], [13, 6], [8, 11], [-8, 11], [-13, 6]];
function acquaPaola(w) {
  const y = street(...place(PAOLA, [0, 6])), S = new THREE.Shape([[-14.5, 0], [14.5, 0], [14.5, 13], [-14.5, 13]].map(p => new THREE.Vector2(...p))), P = [];
  for (const [c, r, h] of [[0, 2.5, 10.4], [-6, 2.3, 10.2], [6, 2.3, 10.2], [-11.6, 1.4, 6.4], [11.6, 1.4, 6.4]]) { const p = new THREE.Path(); p.moveTo(c - r, .01); p.lineTo(c - r, h - r); p.absarc(c, h - r, r, Math.PI, 0, true); p.lineTo(c + r, .01); p.closePath(); S.holes.push(p); }
  P.push(tint(new THREE.ExtrudeGeometry(S, { depth: 2, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -2), MARBLE), box(30, 1.2, 3.2, 0, 13.4, -.8, PALE), box(19, 5.4, 2, 0, 16.6, -1, MARBLE), box(20, .8, 2.8, 0, 19.6, -1, PALE), gable(9, 3, 2, 20, 0, MARBLE), box(1.6, 3, .5, 0, 21.8, .1, PALE), box(28.6, 11, .3, 0, 5.5, -2.2, '#8d8778'));
  for (const x of [-9.2, -3.2, 3.2, 9.2]) P.push(...column(x, .8, 1, 11.6, .62, GRANITE, 10)); for (const x of [-13.8, 13.8]) P.push(...column(x, .8, 1, 11.6, .62, '#b98d7c', 10)); for (const x of [-13, 13]) P.push(rod([x, 14, -1], [x, 18.6, -1], .8, PALE, .15, 6));
  for (const x of [-6, 0, 6]) P.push(box(2.6, 6, .1, x, 3.4, -1.2, '#c3dadb')); w.put(PAOLA, P, y); w.block(PAOLA_POOL.map(p => place(PAOLA, p)), y - 1, y + .8, PALE); w.cap(PAOLA_POOL.map(([u, v]) => place(PAOLA, [u * .95, 6 + (v - 6) * .93])), y + .84, '#5fb0b4');
}

/** The Palatine's south side: the arches that carried the palace of Septimius Severus. */
function severan(w) {
  const F = facing(1812, 2459, -.6, .8), y = street(1802, 2472) - 1, P = [];
  for (const [z, base, H, n] of [[-4, 0, 13, 7], [-14, 11, 14, 6]]) { const L = n * 11, S = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, H], [L * .2, H - 1.6], [-L * .1, H], [-L / 2, H - 2.4]].map(p => new THREE.Vector2(...p))); for (let i = 0; i < n; i++) { const c = (i + .5 - n / 2) * 11, p = new THREE.Path(); p.moveTo(c - 3.6, .01); p.lineTo(c - 3.6, 6); p.absarc(c, 6, 3.6, Math.PI, 0, true); p.lineTo(c + 3.6, .01); p.closePath(); S.holes.push(p); } P.push(tint(new THREE.ExtrudeGeometry(S, { depth: 9, bevelEnabled: false, curveSegments: 8 }).translate(0, base, z - 9), z < -9 ? '#b07c5e' : '#a87256')); }
  w.put(F, P, y);
}

const RINGS = [[925, 3206, 5.6], [632, 2349, 5.3], [1443, 3645, 7.6]];
export const BARRIERS = [...RUNS.flatMap(({ a, b, nx, nz }) => [1, -1].map(s => [a[0] + nx * THICK * s, a[1] + nz * THICK * s, b[0] + nx * THICK * s, b[1] + nz * THICK * s])), ...GATES.flatMap(doorway), ...piers, ...PAOLA_POOL.map((p, i, l) => [...place(PAOLA, p), ...place(PAOLA, l[(i + 1) % l.length])]),
  ...RINGS.flatMap(([x, z, r]) => Array.from({ length: 8 }, (_, i) => [i, i + 1].flatMap(k => [x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)])))];

const plain = (b, color) => [b, church(b, { plain: true, color })];
export const SOUTH = Object.fromEntries([
  [6388235, pyramid], [2090227, church(2090227, { look: [.89, .46], color: 1, wide: 24 })], [3823240, church(3823240, { look: [-.66, -.75], wide: 20 })], [1296765, church(1296765, { look: [-.42, .91], wide: 14 })], [3552202, church(3552202, { look: [.7, -.7], color: 1, wide: 34 })], [3983711, church(3983711, { look: [-1, -.3], color: 1, wide: 26 })], [1207715, church(1207715, { look: [.91, .41], color: 2, wide: 20 })],
  plain(668729, 2), plain(4527606, 0), plain(4050314, 1), plain(585638, 2), plain(1320201, 2), plain(3150208, 2), plain(6249116, 1), plain(3272566, 2), plain(5676832, 0), plain(6411049, 0), plain(171944, 1), plain(2084457, 2), plain(2989716, 0), plain(3497899, 1), plain(7120518, 2), plain(3573903, 1),
  ...[2206657, 1411832, 3041705, 3602327, 6757862].map(b => [b, tower]), ...[7697772, 5297015].map(b => [b, later]),
]);

export function south(stand) {
  const at = new Map(); for (const r of RUNS) { const k = `${Math.floor(r.a[0] / 400)}_${Math.floor(r.a[1] / 400)}`; (at.get(k) ?? at.set(k, []).get(k)).push(r); }
  for (const l of at.values()) stand(w => rampart(w, l), 450);
  for (const [x, z, nx, nz, o] of GATES) stand(w => gate(w, x, z, nx, nz, o), 700);
  stand(baths, 1100); stand(acquaPaola, 800); stand(severan, 1000);
  stand(w => { triumph(w, 670.6, 2718, -.707, 13, 5, 14, false, street(670.6, 2718)); triumph(w, 2946, 3848, .22, 10, 5, 9, false, street(2946, 3848)); }, 400);
  stand(w => { for (const [x, z, r] of RINGS) fountain(w, x, z, r, x === 925 ? 'gods' : 'bowl'); const y = street(1527, 2577); w.add(box(14, 3, 9, 1527, y + 1.5, 2577, TRAVERTINE), box(4, 5, 4, 1527, y + 5.5, 2577, PALE), ...figure(1527, y + 8, 2577, 2.6, BRONZE)); }, 700);
}
