import { THREE, merge, rod, box, ball, tint } from '../shared/util.js';
import { H } from '../shared/land.js';
import { SIZES, bows, unpackPlay, walls } from './playPlaces.js';
/* Swings, slides, rockers and what else stands in the play areas. How many of each an area has comes from the city's list; the shapes and colors are
   estimates, after the steel, timber and bright board that such things are made of. Everything reaches some way into the ground, for slopes. */
const STEEL = '#a9afb1', DARK = '#2c3033', ROPE = '#a63a30', FOOT = -.45, sides = f => [-1, 1].flatMap(f);
/** Posts, roofs and boards, second color, third color, planks. */
const PAINT = [['#c8372d', '#e9b824', '#2a6fae', '#a77c4e'], ['#8a6644', '#7fae3a', '#e07b28', '#b08a5c'], ['#2f8f8a', '#ef8a2e', '#7a4a8c', '#98754c']];
const post = (x, z, h, c, r = .055) => rod([x, FOOT, z], [x, h, z], r, c, r, 8);
/** A flat board cut to an outline [x, y, ...], standing across z. */
function board(outline, z, c, thick = .035, holes = []) {
  const path = (S, r) => { for (let i = 0; i < r.length; i += 2) i ? S.lineTo(r[i], r[i + 1]) : S.moveTo(r[i], r[i + 1]); S.closePath(); return S; }, s = path(new THREE.Shape(), outline);
  for (const [x, y, r] of holes) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
  return tint(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z - thick / 2), c);
}
const beam = (a, b, w, h, c) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return box(d, h, w, 0, 0, 0, c).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] ?? 0); };
/** A steel chute between two boards, from [x, y] down to [x1, .3], with a short run-out. */
function chute(x, y, x1, z, c, w = .5) {
  const s = Math.sign(x1 - x), pts = [[x - s * .02, y], [x + s * .25, y - .03], [x1 - s * .75, .42], [x1 - s * .4, .3], [x1, .27]], out = [];
  for (let i = 0; i + 1 < pts.length; i++) { out.push(beam([...pts[i], z], [...pts[i + 1], z], w, .035, STEEL)); for (const e of [-1, 1]) out.push(beam([pts[i][0], pts[i][1] + .1, z + e * (w / 2 + .02)], [pts[i + 1][0], pts[i + 1][1] + .1, z + e * (w / 2 + .02)], .04, .2, c)); }
  return [...out, post(x1 - s * .2, z, .26, DARK, .04)];
}
/** Steps between two rails, from the ground up to [x, y]. */
const ladder = (x0, x, y, z, c, w = .5) => { const n = Math.round(y / .28), out = sides(e => [rod([x0, FOOT * .5, z + e * w / 2], [x, y, z + e * w / 2], .035, c, .035, 6), rod([x0, .75, z + e * w / 2], [x, y + .75, z + e * w / 2], .02, c, .02, 6), rod([x0, 0, z + e * w / 2], [x0, .75, z + e * w / 2], .02, c, .02, 6)]); for (let i = 1; i <= n; i++) { const k = i / n - .08; out.push(box(.16, .035, w, x0 + (x - x0) * k, y * k, z, DARK)); } return out; };
/** Ropes knotted into a net, between the ground at x0 and a height y at x. */
const net = (x0, x, y, z, w, c = ROPE) => { const out = [], n = 4, m = Math.round(y / .3); for (let i = 0; i <= n; i++) out.push(rod([x0, 0, z + (i / n - .5) * w], [x, y, z + (i / n - .5) * w], .014, c, .014, 4)); for (let j = 1; j <= m; j++) out.push(rod([x0 + (x - x0) * j / m, y * j / m, z - w / 2], [x0 + (x - x0) * j / m, y * j / m, z + w / 2], .014, c, .014, 4)); return out; };
/** A platform on four posts under a pointed roof, with boards at its open sides. */
function deck(x, z, w, y, [frame, a, b, plank], { roof = true, front = true, back = true } = {}) {
  const h = w / 2 - .05, top = y + (roof ? 1.75 : .95), out = [box(w, .08, w, x, y - .04, z, plank), ...sides(i => sides(j => [post(x + i * h, z + j * h, top, frame), ball(.065, x + i * h, top, z + j * h, frame, 1, 1, 1, 6)]))];
  for (const [on, e] of [[front, 1], [back, -1]]) if (on) out.push(board([-h, 0, h, 0, h, .72, h * .4, .84, -h * .4, .84, -h, .72], 0, e > 0 ? a : b, .035, [[0, .44, .2]]).translate(x, y + .02, z + e * h));
  if (roof) { out.push(tint(new THREE.ConeGeometry(w * .82, .62, 4).rotateY(Math.PI / 4).translate(x, top + .26, z), a), box(w + .1, .05, w + .1, x, top - .03, z, b)); }
  return out;
}
/** An A-frame: two legs at each end, a bar on top, and what hangs from it. */
const gallows = (l, h, c, at = [-1, 1]) => [rod([-l, h, 0], [l, h, 0], .055, c, .055, 8), ...at.flatMap(k => sides(e => rod([k * l + (k < 0 ? .05 : k > 0 ? -.05 : 0), FOOT, e * (.76 - FOOT * .3)], [k * l, h, 0], .05, c, .05, 8)))];
const seat = (x, h) => [box(.46, .045, .2, x, .48, 0, DARK), ...sides(e => rod([x + e * .22, h, 0], [x + e * .22, .5, 0], .009, STEEL, .009, 4))];
const RIDERS = [ // outlines of the boards, seen from the side: a horse, a duck, a small car
  [-.42, .42, -.3, .36, .22, .36, .3, .5, .36, .74, .5, .72, .52, .84, .36, 1.0, .22, .98, .12, .72, -.22, .68, -.36, .74, -.46, .62],
  [-.48, .66, -.3, .42, .2, .38, .38, .52, .36, .76, .5, .82, .36, .92, .28, 1.02, .14, .96, .14, .78, .02, .68, -.24, .7],
  [-.5, .44, .5, .44, .5, .64, .3, .7, .16, .94, -.2, .94, -.3, .7, -.5, .68]];
const hoop = (r, x, y, z, c, t = .03, arc = Math.PI * 2, n = 18) => tint(new THREE.TorusGeometry(r, t, 6, n, arc).translate(x, y, z), c);

const BUILD = {
  tower: ([f, a, b, p]) => [...deck(-.35, 0, 1.35, 1.35, [f, a, b, p]), ...chute(.33, 1.35, 2.42, 0, b), ...ladder(-2.0, -1.03, 1.33, 0, f), box(1.2, .04, .3, -.35, .5, -.55, p), hoop(.45, -.35, .72, .64, a, .025),
    rod([-.35, FOOT, 1.2], [-.35, 2.3, 1.2], .025, STEEL, .025, 8), rod([-.35, 2.3, 1.2], [-.35, 2.3, .6], .025, STEEL, .025, 8)],
  bridge: ([f, a, b, p]) => [...deck(-1.75, 0, 1.3, 1.1, [f, a, b, p]), ...deck(1.35, 0, 1.3, 1.45, [f, b, a, p]), ...chute(2.0, 1.45, 3.45, 0, b), ...net(-3.35, -2.4, 1.1, 0, 1.1),
    ...Array.from({ length: 9 }, (_, i) => { const k = (i + .5) / 9; return box(.17, .05, .95, -1.1 + k * 1.8, 1.08 + k * .33 - Math.sin(k * Math.PI) * .1, 0, p); }), ...sides(e => [.0, .45, .85].map(y => rod([-1.1, 1.1 + y, e * .52], [.7, 1.45 + y, e * .52], .016, ROPE, .016, 4))),
    ...Array.from({ length: 5 }, (_, i) => rod([1.05, .25 + i * .27, -.72], [1.65, .25 + i * .27, -.72], .02, STEEL, .02, 6)), rod([-1.75, FOOT, 1.25], [-1.75, 2.1, 1.25], .025, STEEL, .025, 8), rod([-1.75, 2.1, 1.25], [-1.75, 2.1, .6], .025, STEEL, .025, 8)],
  toddler: ([f, a, b, p]) => [...deck(-.3, 0, 1.1, .75, [f, a, b, p]), ...chute(.25, .75, 1.8, 0, b, .46), ...[0, 1, 2].map(i => box(.3, .05, .8, -1.65 + i * .3, .19 + i * .19, 0, p)), ...sides(e => [beam([-1.8, .1, e * .43], [-.85, .7, e * .43], .04, .22, a), rod([-1.75, .1, e * .43], [-1.75, .7, e * .43], .02, f, .02, 6), rod([-1.75, .7, e * .43], [-.85, 1.3, e * .43], .02, f, .02, 6)])],
  rider: ([f, a, b], t) => [box(.3, .05, .3, 0, .02, 0, DARK), rod([0, FOOT, 0], [0, .03, 0], .13, DARK, .13, 8), ...Array.from({ length: 5 }, (_, i) => tint(new THREE.TorusGeometry(.085, .017, 5, 12).rotateX(Math.PI / 2 + .12).translate(0, .08 + i * .06, 0), DARK)), box(.3, .04, .26, 0, .37, 0, DARK),
    ...sides(e => board(RIDERS[t], e * .13, [a, a, f][t])), box(.36, .04, .3, -.06, .66, 0, b), rod([.24, .8, -.26], [.24, .8, .26], .018, DARK, .018, 6), rod([.1, .47, -.25], [.1, .47, .25], .018, DARK, .018, 6), ...sides(e => ball(.03, .38, .88, e * .15, DARK, 1, 1, 1, 6))],
  swing: ([f]) => [...gallows(1.72, 2.3, f), ...seat(-.72, 2.3), ...seat(.72, 2.3)],
  swings: ([f]) => [...gallows(3.35, 2.4, f, [-1, 0, 1]), ...[-2.4, -1.0, 1.0, 2.4].flatMap(x => seat(x, 2.4))],
  basket: ([f, a]) => [...gallows(1.48, 2.3, f), tint(new THREE.TorusGeometry(.55, .055, 6, 18).rotateX(Math.PI / 2).translate(0, .52, 0), a), ...[-.36, -.18, 0, .18, .36].flatMap(k => { const w = Math.sqrt(.3 - k * k); return [rod([k, .5, -w], [k, .5, w], .012, DARK, .012, 4), rod([-w, .5, k], [w, .5, k], .012, DARK, .012, 4)]; }), ...sides(e => sides(s => rod([e * .6, 2.3, 0], [e * .42, .54, s * .36], .011, STEEL, .011, 4)))],
  seesaw: ([f, a, b]) => [beam([-1.55, .38, 0], [1.55, .82, 0], .14, .1, f), box(.3, .62, .3, 0, .28, 0, DARK), rod([0, FOOT, 0], [0, .1, 0], .12, DARK, .12, 8), ...sides(e => { const x = e * 1.3, y = .6 + e * .185; return [box(.36, .05, .28, x, y + .09, 0, e < 0 ? a : b), rod([x - e * .32, y, 0], [x - e * .32, y + .34, 0], .02, STEEL, .02, 6), rod([x - e * .32, y + .34, -.2], [x - e * .32, y + .34, .2], .018, DARK, .018, 6)]; }), rod([-1.45, .0, 0], [-1.45, .16, 0], .12, DARK, .12, 10)],
  slide: ([f, a, b]) => [...ladder(-1.8, -.85, 1.4, 0, f), box(.55, .06, .55, -.6, 1.38, 0, DARK), ...sides(e => [post(-.36, e * .28, 1.4, f, .035), board([-.9, 1.4, -.34, 1.4, -.34, 1.85, -.5, 2.0, -.76, 2.0, -.9, 1.85], e * .3, a)]), ...chute(-.35, 1.4, 1.92, 0, b)],
  highslide: ([f, a, b, p]) => [...deck(-1.0, 0, 1.35, 1.95, [f, a, b, p]), ...chute(-.32, 1.95, 2.58, 0, b, .55), ...ladder(-2.5, -1.68, 1.93, 0, f), ...[.6, 1.2].map(y => box(1.2, .06, .06, -1.0, y, -.62, f))],
  dome: ([f], t) => { const R = 1.55, out = [], P = (k, a) => [Math.cos(a) * Math.cos(k) * R, Math.sin(k) * R * 1.08, Math.sin(a) * Math.cos(k) * R], c = t ? f : ROPE, rows = [0, .45, .9, 1.3]; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const a = (i + j / 2) * Math.PI / 4, b = a + Math.PI / 4; if (j) out.push(rod(P(rows[j], a), P(rows[j], b), .026, c, .026, 5)); if (j < 3) out.push(rod(P(rows[j], a), P(rows[j + 1], a + Math.PI / 8), .026, c, .026, 5), rod(P(rows[j], a), P(rows[j + 1], a - Math.PI / 8), .026, c, .026, 5)); else out.push(rod(P(rows[j], a), [0, R * 1.08, 0], .026, c, .026, 5)); if (!j) out.push(rod([P(0, a)[0], FOOT, P(0, a)[2]], P(0, a), .03, c, .03, 5)); } return out; },
  beams: ([f, a, , p]) => [box(1.9, .14, .16, -1.2, .36, -.3, p), ...[-2.0, -.4].map(x => post(x, -.3, .3, f)), ...[0, .5, 1.0, 1.5, 2.0].map((x, i) => rod([x, FOOT, i % 2 ? .3 : -.12], [x, .2 + (i * 3 % 4) * .09, i % 2 ? .3 : -.12], .14, i % 2 ? p : a, .14, 10)), rod([-2.0, .75, .4], [-.4, .75, .4], .018, ROPE, .018, 5), ...[-2.0, -.4].map(x => post(x, .4, .8, f))],
  carousel: ([f, a, b]) => [rod([0, .1, 0], [0, .17, 0], .95, a, .95, 22), rod([0, .06, 0], [0, .1, 0], .97, DARK, .97, 22), rod([0, FOOT, 0], [0, .95, 0], .06, f, .06, 8), tint(new THREE.CylinderGeometry(.27, .27, .04, 14).translate(0, .95, 0), DARK), ...[0, 1, 2, 3].flatMap(i => { const g = i * Math.PI / 2, c = Math.cos(g), s = Math.sin(g); return [rod([c * .85, .15, s * .85], [c * .85, .8, s * .85], .02, STEEL, .02, 6), rod([c * .85, .8, s * .85], [c * .2, .8, s * .2], .02, STEEL, .02, 6), box(.32, .05, .3, 0, .47, 0, b).rotateY(-g).translate(c * .62, 0, s * .62), rod([c * .62, .15, s * .62], [c * .62, .46, s * .62], .04, DARK, .04, 6)]; })],
  chimes: ([f, a, b]) => [...sides(e => post(e * .78, 0, 1.55, f)), beam([-.8, 1.45, 0], [.8, 1.25, 0], .08, .1, f), ...Array.from({ length: 8 }, (_, i) => rod([-.6 + i * .17, 1.32 - i * .02, 0], [-.6 + i * .17, .45 + i * .07, 0], .026, i % 2 ? a : b, .026, 8)), rod([.78, .95, .08], [.6, .5, .12], .01, DARK, .025, 5)],
  sandbox: ([, a, , p]) => [box(2.8, .03, 2.8, 0, .1, 0, '#e2c894'), ...sides(e => [box(3, .5, .16, 0, .05, e * 1.42, p), box(.16, .5, 2.7, e * 1.42, .05, 0, p)]), ...sides(i => sides(j => box(.5, .06, .5, i * 1.25, .32, j * 1.25, a))), ball(.42, .35, .06, -.3, '#dcc08a', 1, .5, 1, 8), rod([-.5, .1, .5], [-.5, .28, .5], .07, '#2a6fae', .1, 8)],
  sandtable: ([f, a, b]) => [box(1.4, .05, .72, 0, .58, 0, a), box(1.22, .02, .56, 0, .625, 0, '#e2c894'), ...sides(e => [box(1.44, .12, .04, 0, .62, e * .37, a), box(.04, .12, .74, e * .72, .62, 0, a)]), ...sides(i => sides(j => post(i * .6, j * .28, .58, f, .04))), post(.5, -.3, 1.25, f, .03), rod([.5, 1.25, -.3], [.5, 1.25, .1], .015, STEEL, .015, 5), rod([.5, 1.22, .1], [.5, .95, .1], .06, b, .12, 8)],
  zipline: ([f, a, , p]) => [...sides(e => [...sides(s => rod([e * 7.9, FOOT, s * 1.3], [e * 7.7, 3.2, s * .15], .08, f, .08, 8)), rod([e * 7.7, 3.2, -.2], [e * 7.7, 3.2, .2], .08, f, .08, 8)]), rod([-7.7, 3.15, 0], [0, 2.82, 0], .012, DARK, .012, 4), rod([0, 2.82, 0], [7.7, 3.0, 0], .012, DARK, .012, 4), box(1.4, .7, 1.2, -7.2, .25, 0, p), box(.2, .1, .12, -5.6, 3.02, 0, DARK), rod([-5.6, 3.0, 0], [-5.6, .62, 0], .012, STEEL, .012, 4), rod([-5.6, .58, 0], [-5.6, .64, 0], .17, a, .17, 12)],
  table: ([f, a, b]) => [post(0, 0, .55, f, .07), rod([0, .54, 0], [0, .6, 0], .45, a, .45, 18), ...[0, 1, 2, 3].flatMap(i => { const g = i * Math.PI / 2, x = Math.cos(g) * .68, z = Math.sin(g) * .68; return [post(x, z, .3, f, .05), rod([x, .3, z], [x, .35, z], .16, b, .16, 12)]; })],
  pyramid: ([f]) => { const h = 4.4, R = 3.7, out = [post(0, 0, h + .15, f, .09), ball(.12, 0, h + .2, 0, f)], P = (k, i) => { const a = Math.PI / 4 + i * Math.PI / 2; return [Math.cos(a) * R * (1 - k), h * k + .05, Math.sin(a) * R * (1 - k)]; };
    const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
    for (let i = 0; i < 4; i++) { out.push(rod(P(0, i), P(1, i), .024, DARK, .024, 5)); for (let j = 0; j < 9; j++) out.push(rod(P(j * .1, i), P(j * .1, i + 1), .015, ROPE, .015, 4)); for (const t of [.25, .5, .75]) out.push(rod(mix(P(0, i), P(0, i + 1), t), mix(P(.9, i), P(.9, i + 1), t), .015, ROPE, .015, 4)); for (const k of [.3, .55]) out.push(rod(P(k, i), [0, h * k + .05, 0], .015, ROPE, .015, 4)); out.push(rod([P(0, i)[0], FOOT, P(0, i)[2]], P(0, i), .06, DARK, .06, 6)); } return out; },
  house: ([f, a, b, p]) => [box(1.5, .5, 1.3, 0, -.18, 0, p), board([-.75, 0, -.28, 0, -.28, .95, .28, .95, .28, 0, .75, 0, .75, 1.2, 0, 1.75, -.75, 1.2], .63, b), board([-.75, 0, .75, 0, .75, 1.2, 0, 1.75, -.75, 1.2], -.63, b, .035, [[0, .85, .24]]), ...sides(e => [box(.035, .55, 1.26, e * .73, .34, 0, b), box(.035, .2, 1.26, e * .73, 1.1, 0, b), box(1.04, .05, 1.6, 0, 0, 0, a).rotateZ(-e * .635).translate(e * .43, 1.49, 0)]), box(.2, .04, 1.0, .85, .6, 0, p), ...sides(i => sides(j => post(i * .72, j * .6, 1.2, f, .045)))],
  panel: ([f, a, b]) => [...sides(e => post(e * .62, 0, 1.25, f)), board([-.57, .35, .57, .35, .57, 1.2, .3, 1.32, -.3, 1.32, -.57, 1.2], 0, a, .04, [[-.28, .95, .13]]), ...[[.25, .95, .17, b], [-.25, .58, .12, f], [.22, .57, .1, DARK]].map(([x, y, r, c]) => tint(new THREE.CylinderGeometry(r, r, .1, 14).rotateX(Math.PI / 2).translate(x, y, 0), c))],
  arch: ([f, a], t) => { const R = 1.05, out = [], P = (g, z) => [-Math.cos(g) * R, Math.sin(g) * 1.35, z], n = 9; for (const z of [-.65, .65]) for (let i = 0; i < n; i++) out.push(rod(P(i / n * Math.PI, z), P((i + 1) / n * Math.PI, z), .035, f, .035, 6)); for (let i = 1; i < n; i++) out.push(rod(P(i / n * Math.PI, -.65), P(i / n * Math.PI, .65), .022, t ? a : STEEL, .022, 6)); for (const z of [-.65, .65]) for (const x of [-R, R]) out.push(rod([x, FOOT, z], [x, 0, z], .035, f, .035, 6)); return out; },
};
/** One thing in one of the TONES, as a single shape. */
export const thing = (kind, tone) => merge(BUILD[kind](PAINT[tone], tone));

const LIFT = .18; // the ground of a play area: `play` in src/street/ground.js
const kit = new Map(); let paint = null;
/** Made when the first one comes into sight of the rider. Small things are left out sooner. */
function part(kind, tone) {
  const key = kind + tone; if (!kit.has(key)) { paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .08 }); kit.set(key, [thing(kind, tone), paint, { cell: 100, far: SIZES[kind][0] > 2.5 ? 190 : 110 }]); }
  return kit.get(key);
}
/** Stands them in one tile. `free` says where a landmark leaves room. */
export function* setPlay(t, free) {
  const all = unpackPlay(t.W.play).filter(p => free(p.x + t.ox, p.z + t.oz)), rows = new Map(); t.W.play = null; t.play = [];
  for (const p of all) {
    const key = p.kind + p.tone; if (!rows.has(key)) rows.set(key, [p.kind, p.tone, []]);
    rows.get(key)[2].push([p.x, H(p.x + t.ox, p.z + t.oz) + LIFT, p.z, p.yaw, 1]);
    for (const [a, b, c, d] of walls(p)) t.solid.push(Object.assign([a + t.ox, b + t.oz, c + t.ox, d + t.oz], { low: true }));
    t.play.push(...bows(p));
  }
  for (const [kind, tone, l] of rows.values()) { t.many(part(kind, tone), l); yield; }
}
