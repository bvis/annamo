import { Sheet, GLASS, THREE, box, ball, rod, tint, drum } from '../../../src/landmarks/kit.js';
import { frame } from './steps.js';
import { once, walls } from '../../../src/landmarks/shapes.js';
import { SEBASTIA, JAUME, MIRAMAR, JAUME_FOOT } from './skylinePlan.js';
import { ROPE, ROPES, cable, rope, trip } from './cable.js';
/* The port cable car of 1931: two lattice towers of steel, the ropes over the harbor, and the two red cabins that pass each other halfway.
   After photographs of Jaume I, a cabin and, from afar, Sant Sebastià (eix.mnactec.cat, used as reference only) and the published plan and levels:
   Sant Sebastià 15 m square, station at 60 m, 78 m in all; Jaume I 19 m square at the foot, station at 91 m, 107 m to its roof. The line is 1,300 m long. */
const STEEL = '#666b6c', DARK = '#4b4f50', DECK = '#8f908a', CONC = '#b8b0a0', RED = '#b3231d', WHITE = '#d5d6d1', ZINC = '#aaa79a', CREAM = '#cfc7ac';
const YAW = Math.atan2(MIRAMAR[0] - SEBASTIA[0], MIRAMAR[1] - SEBASTIA[1]); // local z runs down the line to Montjuïc
const ACROSS = -.562; // Jaume I stands with a corner toward the line
const bar = (a, b, t, c = STEEL) => rod(a, b, t, c, t, 4);
/** Four legs at half(y) from the middle. Between two of the heights `ys` every side has one great cross, tied in its middle and stiffened by small struts. */
function lattice(half, ys, t) {
  const P = [], c = (k, y, u = 1) => { const h = half(y), [x, z] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k % 4], [X, Z] = [[-1, 1], [-1, -1], [1, -1], [1, 1]][k % 4], m = (1 + u) / 2; return [(x * m + X * (1 - m)) * h, y, (z * m + Z * (1 - m)) * h]; }; // u: 1 on this leg, -1 on the next, along the side between them
  for (let i = 0; i < ys.length - 1; i++) { const a = ys[i], b = ys[i + 1], q = f => a + (b - a) * f; for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 4; j++) P.push(bar(c(k, q(j / 4)), c(k, q((j + 1) / 4)), t));
    P.push(bar(c(k, a), c(k, b, -1), t * .62), bar(c(k, a, -1), c(k, b), t * .62), bar(c(k, b), c(k, b, -1), t * .6), bar(c(k, b - t * 2.4), c(k, b - t * 2.4, -1), t * .3, DARK), bar(c(k, q(.5)), c(k, q(.5), -1), t * .3));
    for (const e of [1, -1]) P.push(bar(c(k, q(.25), e), c(k, q(.25), e * .5), t * .26, DARK), bar(c(k, q(.75), e), c(k, q(.75), e * .5), t * .26, DARK), bar(c(k, q(.5), e), c(k, q(.25), e * .5), t * .26, DARK), bar(c(k, q(.5), e), c(k, q(.75), e * .5), t * .26, DARK));
    for (let j = 0; j < 14; j++) P.push(bar(c(k, b - (j % 2 ? 0 : t * 2.4), 1 - j / 7), c(k, b - (j % 2 ? t * 2.4 : 0), 1 - (j + 1) / 7), t * .16, DARK)); } }
  return P;
}
/** A square piece from half-width a at y to half-width b, h higher. */
const sq = (a, b, h, y, c) => drum(a * Math.SQRT2, b * Math.SQRT2, h, 0, y, 0, c, 4, Math.PI / 4);
const rails = (r, y, open = []) => { const P = []; for (let k = 0; k < 4; k++) if (!open.includes(k)) { const Q = [box(r * 2, .06, .06, 0, y + 1.1, r, STEEL), box(r * 2, .06, .06, 0, y + .55, r, STEEL)]; for (let i = 0; i <= 8; i++) Q.push(box(.06, 1.1, .06, -r + r * i / 4, y + .55, r, STEEL)); P.push(...Q.map(p => p.rotateY(k * Math.PI / 2))); } return P; };
/** The shaft in the middle with the lift and the stairs winding round it. */
const core = (h, y0, half) => { const P = []; for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(bar([a * half, y0, b * half], [a * half, h, b * half], .2, DARK)); let n = 0; for (let y = y0; y + 3 < h; y += 3) { for (const e of [-1, 1]) P.push(box(half * 2, .16, .16, 0, y, e * half, DARK), box(.16, .16, half * 2, e * half, y, 0, DARK)); const s = n++ % 2 ? 1 : -1; P.push(bar([-s * half, y, half + .7], [s * half, y + 3, half + .7], .22, DARK), bar([-s * half, y + 1, half + 1.1], [s * half, y + 4, half + 1.1], .06, STEEL), box(1.2, .12, 1.5, s * half, y + 3, half + .5, DARK)); } P.push(box(half * 1.5, h - y0, half * 1.1, 0, (h + y0) / 2, -.2, '#3b4042')); return P; };
const glazing = once(() => { const s = new Sheet(8, 5, 70); s.r(0, 0, 8, 5, '#5a5e5d').r(0, 0, 8, 1.35, WHITE).r(0, 1.3, 8, .1, '#3a3d3d'); for (let i = 0; i < 8; i++) { s.r(i + .12, 1.75, .76, 1.9, '#26292a').r(i + .17, 1.8, .66, 1.8, GLASS).r(i + .12, 3.85, .76, .75, '#4a4e4d'); if (i % 2) s.r(i - .04, 1.4, .08, 3.6, '#3a3d3d'); } return s; });
const brown = once(() => { const s = new Sheet(8, 4.4, 60); s.r(0, 0, 8, 4.4, '#77684f'); for (let i = 0; i < 8; i++) s.r(i + .1, 1.5, .8, 1.7, '#3a342b').r(i + .15, 1.55, .7, 1.6, GLASS); return s.r(0, 1.1, 8, .12, '#5b4f3c').r(0, 4, 8, .4, '#8b7c62'); });
/** Four glazed sides that lean outward. */
const lean = (w, F, sheet, a, b, y0, y1) => { for (let k = 0; k < 4; k++) { const yaw = F.yaw + k * Math.PI / 2, c = Math.cos(yaw), s = Math.sin(yaw), p = (u, d, y) => [F.x + u * c + d * s, y, F.z - u * s + d * c], n = Math.round(b * 2 / sheet.W); w.tri(sheet, [p(-a, a, y0), p(a, a, y0), p(b, b, y1), p(-b, b, y1)], [[0, 0], [n, 0], [n, 1], [0, 1]], [s, 0, c]); } };
/** The tower on the beach. The station takes the whole width under one low roof, open toward the harbor, with the restaurant over it. */
export function sebastia(w) {
  const F = { x: SEBASTIA[0], z: SEBASTIA[1], yaw: YAW }, half = y => 7.4 - .9 * y / 60, P = [...lattice(half, [0, 14, 36.5, 58.6], .78), ...core(59, 0, 2)], a = 9.6, open = 6.7;
  P.push(sq(7, a, 1.3, 58.6, DARK), sq(a, a, .4, 59.9, DECK), ...rails(a, 60.3, [0]), sq(a, a, .45, 68.4, WHITE), sq(a + .3, a + .3, .35, 73.4, STEEL), sq(a + 1.8, 3, 2.1, 73.75, ZINC), sq(2.6, 2.6, 1.4, 75.8, STEEL), sq(3, 1.2, .7, 77.2, ZINC), rod([0, 77.8, 0], [0, 82.5, 0], .12, STEEL, .05, 5), ball(.22, 0, 82.5, 0, '#c23a2c'));
  for (const x of [-1, 1]) for (const z of [-1, 1]) P.push(bar([x * a * .97, 60, z * a * .97], [x * a * .97, 73.6, z * a * .97], .3), bar([x * open, 60, z * a * .97], [x * open, 68.4, z * a * .97], .22)); // corner posts, and those beside the openings
  for (let k = 0; k < 4; k++) { const Q = []; for (const e of [-1, 1]) Q.push(box(a - open, 4.6, .16, e * (a + open) / 2, 65.9, a, CREAM), box(a - open, .16, .2, e * (a + open) / 2, 63.5, a, STEEL)); if (k) Q.push(box(open * 2, 3.4, .16, 0, 66.6, a, k === 2 ? CREAM : '#5b6061'), ...[-4, -2, 0, 2, 4].map(x => box(.12, 4.6, .16, x, 62.6, a, STEEL))); P.push(...Q.map(p => p.rotateY(k * Math.PI / 2))); }
  P.push(box(5, 6.6, 5, 0, 63.6, -2, '#4d5253')); for (const e of [-1, 1]) P.push(box(.5, .6, 13, e * ROPE, ROPES[0] + .3, 2, DARK), tint(new THREE.CylinderGeometry(1.5, 1.5, .3, 22).rotateZ(Math.PI / 2).translate(e * ROPE, ROPES[0] - 1.4, -3.4), DARK)); w.put(F, P);
  for (let k = 0; k < 4; k++) w.hang({ ...F, yaw: F.yaw + k * Math.PI / 2 }, glazing(), -a, a, 68.8, 73.5, a + .05, [0, .05, 2.4, 1]);
}
/** The tower on the quay: a brown deck low down, once a restaurant, a glazed one leaning outward on top, and over it the open lantern where the cabins pass. */
export function jaume(w) {
  const F = { x: JAUME[0], z: JAUME[1], yaw: ACROSS }, L = { ...F, yaw: YAW }, half = y => y < 36 ? 9.5 - 3.4 * (y / 36) ** .85 : 6.1 - .6 * (y - 36) / 50, P = [...lattice(half, [0, 9, 34.5, 39, 62.5, 85.4], .82), ...core(92, 9, 1.7)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(drum(2.6, 2.1, 1.6, a * 9.5, -.3, b * 9.5, CONC, 14)); // the feet stand on four sunken piers
  P.push(sq(6.4, 7.1, 1.1, 33.6, DARK), sq(8.6, 8.6, .3, 39.1, '#6d6049'), sq(8.7, 6, .8, 39.4, '#80735d'), sq(6, 6.7, .8, 84.8, DARK), sq(8.1, 5.9, .75, 90.4, ZINC), sq(5.75, 5.75, .3, 91, DECK));
  const l = 5.55; for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(box(.62, 11, .62, a * l, 96.6, b * l, STEEL), bar([a * l, 99.6, b * l], [a * (l - 2), 101.8, b * l], .2), bar([a * l, 99.6, b * l], [a * l, 101.8, b * (l - 2)], .2)); P.push(sq(l + .3, l + .3, .7, 101.7, STEEL), sq(l + .55, 2.9, 4.6, 102.4, ZINC), sq(3, 3, .25, 107, DARK), ...rails(2.95, 107.2), ...rails(l, 91.3));
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(bar([a * 2.6, 107.2, b * 2.6], [0, 114.4, 0], .13)); P.push(rod([0, 107, 0], [0, 115, 0], .24, STEEL, .2, 6), box(1.3, .12, 1.3, 0, 114.4, 0, DARK), rod([0, 115, 0], [0, 123, 0], .13, STEEL, .04, 5), ball(.2, 0, 123, 0, '#c23a2c')); w.put(F, P);
  lean(w, F, brown(), 7.1, 8.6, 34.7, 39.1); lean(w, F, glazing(), 6.7, 8, 85.6, 90.5);
  const Q = [drum(1.9, 1.9, 1.1, 0, 92.3, 0, WHITE, 8, Math.PI / 8), drum(1.75, 1.75, 1.6, 0, 93.4, 0, '#2b3438', 8, Math.PI / 8), drum(2.1, 2.1, .25, 0, 95, 0, WHITE, 8, Math.PI / 8), box(ROPE * 2 + 1, .45, .45, 0, 99.6, 0, DARK)]; for (const e of [-1, 1]) Q.push(box(.4, .5, 5.4, e * ROPE, ROPES[1] - .32, 0, DARK), box(.35, 2.2, .35, e * (ROPE - .8), ROPES[1] + 1, 0, DARK), bar([e * ROPE, ROPES[1], 0], [e * (ROPE - .8), 99.6, 0], .2, DARK)); w.put(L, Q); // the driver's stand between the two ropes
  walls(w, JAUME_FOOT, foot(), -1, 6.4); w.cap(JAUME_FOOT, 6.4, '#a9a496'); // the house at its feet
}
const foot = once(() => { const s = new Sheet(5, 7.4, 60); s.r(0, 0, 5, 7.4, '#cfc6b3').r(0, 0, 5, 1.7, '#a89f8d').win(.9, 2.6, 3.2, 3, { edge: '#ddd6c5', rim: .2, cols: 4, rows: 2, bar: '#5a6166' }); return s.band(6.7, .5, '#ddd6c5').stains(10, .06); });
/** The concrete house between the legs of Sant Sebastià. */
export function seaFoot(w, units) { for (const u of units) { const top = u.h > 9 ? 13.6 : 6.4; walls(w, u.ring, foot(), -2, 0); walls(w, u.ring, top > 9 ? high() : foot(), 0, top); w.cap(u.ring, top, '#a9a496', u.holes); } }
const high = once(() => { const s = new Sheet(5, 13.6, 60); s.r(0, 0, 5, 13.6, '#cfc6b3').r(0, 0, 5, 1.2, '#a89f8d').win(1.1, 1.8, 2.8, 3.4, { edge: '#ddd6c5', rim: .2, cols: 3, rows: 3, bar: '#5a6166' }).win(1.3, 8, 2.4, 3, { edge: '#ddd6c5', rim: .2, cols: 3, rows: 2, bar: '#5a6166' }); return s.band(6.7, .35, '#ddd6c5').band(12.9, .5, '#ddd6c5').stains(14, .06); });

// ---- the line.
const ENDS = [8, cable.length - 5];
let cabins = [], heights = ROPES;
export function line(scene, ground, stand) {
  const zero = ground(...SEBASTIA); heights = [ROPES[0] + zero, ROPES[1] + ground(...JAUME), ROPES[2]]; const F = { x: SEBASTIA[0], z: SEBASTIA[1], yaw: YAW };
  stand(w => { const P = []; for (const e of [-1, 1]) for (const [o, dy, r] of [[0, 0, .045], [.3, -.35, .025]]) for (const [a, b] of [[4, cable.mid], [cable.mid, cable.length]]) for (let i = 0; i < 24; i++) { const p = a + (b - a) * i / 24, q = a + (b - a) * (i + 1) / 24; P.push(rod([e * ROPE + o, rope(p, heights) + dy, p], [e * ROPE + o, rope(q, heights) + dy, q], r, '#3b3f42', r, 4)); } w.put(F, P); });
  // red with a white head, eight-sided, on a dark arm that leans over the rope
  cabins = [1, -1].map(e => { const g = stand(w => { const P = [drum(.7, 1.5, .28, 0, -.28, 0, '#5d1512', 8, Math.PI / 8), drum(1.55, 1.55, 1.15, 0, 0, 0, RED, 8, Math.PI / 8), drum(1.46, 1.46, 1.05, 0, 1.15, 0, '#1a2329', 8, Math.PI / 8), drum(1.66, 1.66, .56, 0, 2.2, 0, '#e2e3df', 8, Math.PI / 8), drum(1.6, 1.1, .16, 0, 2.76, 0, '#8d8f8c', 8, Math.PI / 8), box(1.5, .3, .7, 0, 3, 0, '#2c2f30'), rod([0, 3, 0], [-.05, 5, 0], .2, '#2c2f30', .14, 5), rod([.3, 3, .3], [.12, 5, .25], .08, '#2c2f30', .08, 5), box(.3, .55, 2.3, 0, 5.1, 0, '#2c2f30'), ...[-.8, 0, .8].map(d => tint(new THREE.CylinderGeometry(.24, .24, .16, 12).rotateZ(Math.PI / 2).translate(0, 5.24, d), '#1d1f20')), ball(.13, .5, 2.95, 1.2, '#e0b91c')]; for (let k = 0; k < 8; k++) P.push(box(.13, 1.1, .1, 0, 1.68, 1.5, RED).rotateY(k * Math.PI / 4 + Math.PI / 8)); for (const k of [0, 1]) for (let q = 0; q <= (e > 0 ? 0 : 1); q++) P.push(box(.07, .42, .03, q * .16 - (e > 0 ? 0 : .08), .62, 1.445, '#f0efe9').rotateY(k * Math.PI)); w.add(...P); }); g.rotation.y = YAW; g.userData.side = e; return g; }); ride(0);
}
/** Moves the two cabins; `t` in seconds. `gone`: they are taken off the rope. */
export function ride(t, gone = false) { const p = trip(t); for (const g of cabins) { g.visible = !gone; const e = g.userData.side, d = ENDS[0] + (ENDS[1] - ENDS[0]) * (e > 0 ? p : 1 - p), q = frame({ x: SEBASTIA[0], z: SEBASTIA[1], yaw: YAW }, e * ROPE, d); g.position.set(q.x, rope(d, heights) - 5.35, q.z); g.updateMatrixWorld(true); } }
export const PIECE = { moving: ride };
