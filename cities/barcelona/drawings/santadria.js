import { Sheet, GLASS, THREE, box, ball, drum, rod, tint, flags, front, largest, hash } from '../../../src/landmarks/kit.js';
import { once, sides, walls, surround, balusters } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
import { frame } from './steps.js';
import { CHURCH, TERRACE, VILA } from './santadriaPlan.js';
/* The old town of Sant Adrià de Besòs, after public photographs: the parish church of the 1940s, the first town hall beside it and the
   tall one of today. Outlines from the Catastro; heights of the church from its front in those photographs. */
const BRICK = '#8f543f', OLD = '#836350', TRIM = '#d9c6a4', CREAM = '#e6d2a6', DOME = '#dcb878', TILE = '#9c6249', JOINT = 'rgba(236,205,176,.2)';
const courses = (s, c, x = 0, y = 0, w = s.W, h = s.H) => s.stone(c, .4, .11, JOINT, x, y, w, h, .13);
/** The rose of both fronts: a blue four-leaved heart in a star, eight round panes about it. */
const wheel = (s, x, y, r) => { s.disc(x, y, r * 1.18, '#8b7a63').disc(x, y, r * 1.12, TRIM).disc(x, y, r * .95, '#3d4a4a'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; s.disc(x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68, r * .24, i % 2 ? '#3f6d6a' : '#7d5148').ring(x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68, r * .25, r * .06, TRIM); }
  for (const t of [0, Math.PI / 4]) { const q = [0, 1, 2, 3, 4].map(i => [x + Math.cos(t + i * Math.PI / 2) * r * .5, y + Math.sin(t + i * Math.PI / 2) * r * .5]); s.line(q, r * .06, TRIM); } for (let i = 0; i < 4; i++) s.disc(x + Math.cos(i * Math.PI / 2) * r * .17, y + Math.sin(i * Math.PI / 2) * r * .17, r * .17, '#4b9cc4'); return s; };
const slit = (s, x, y, w = .8, h = 2.2) => s.win(x - w / 2, y, w, h, { edge: TRIM, rim: .22, cols: 1, rows: 4, bar: '#7a6a55' });
const nave = once(() => { const s = courses(new Sheet(9, 12.2, 70), BRICK); return wheel(s.stains(10, .05), 4.5, 8.3, 1.62); });
const turret = once(() => { const s = courses(new Sheet(3.3, 13.4, 70), BRICK); return slit(s, 1.65, 9.6, .75, 2.1).disc(1.5, 3.7, .74, TRIM).disc(1.5, 3.7, .5, '#2f3640').band(13, .3, TRIM); });
const shaft = once(() => { const s = courses(new Sheet(3.9, 16.8, 70), BRICK); return slit(slit(s, 1.95, 6), 1.95, 11.4, .8, 2); });
const clock = once(() => { const s = new Sheet(1.5, 1.5, 90); s.r(0, 0, 1.5, 1.5, BRICK).disc(.75, .75, .7, '#f0efe8').ring(.75, .75, .68, .05, '#3a3a38'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s.line([[.75 + Math.cos(a) * .48, .75 + Math.sin(a) * .48], [.75 + Math.cos(a) * .6, .75 + Math.sin(a) * .6]], .05, '#2a2a2a'); } return s.line([[.75, .75], [1.05, .45]], .06, '#2a2a2a').line([[.75, .75], [.55, 1.2]], .05, '#2a2a2a'); });
const wing = once(() => new Sheet(6, 7, 50).r(0, 0, 6, 7, CREAM).stains(12, .06).r(0, 0, 6, .9, '#b3aca0').win(2, 2.2, 1.7, 1.3, { edge: '#8d7a5e', rim: .16, cols: 2, rows: 1, bar: '#6d5a45' }).band(6.8, .2, '#c9b48c'));
const plain = once(() => courses(new Sheet(4, 10.4, 50), OLD).stains(12, .12));
const lane = once(() => courses(new Sheet(5, 9.6, 50), OLD).stains(12, .12).win(1.7, 6.9, 1.4, 1.2, { edge: '#8d7a5e', cols: 2, rows: 1 }));
const flank = once(() => { const s = courses(new Sheet(4, 10.4, 50), OLD).stains(10, .1); s.fill(.7, 7.6, 2.6, 1.5, 'round', TRIM).fill(.9, 7.6, 2.2, 1.3, 'round', GLASS); return s; });
const west = once(() => { const s = new Sheet(11.35, 14, 60); s.r(0, 0, 11.35, 14, '#bdb5a5').stains(40, .13).r(0, 0, 11.35, 4, '#e3cb9b').r(0, 0, 11.35, 1.5, '#cdbd9c'); for (const [x, w, y] of [[1.7, 1.3, 11.2], [3.75, 3.85, 11.9], [8.35, 1.3, 11.2]]) courses(s, BRICK, x, 1.5, w, y - 1.5); for (const x of [2.35, 9]) s.fill(x - .36, 7.7, .72, 1.9, 'round', '#8f8574').fill(x - .28, 7.8, .56, 1.7, 'round', '#cfcac0');
  wheel(s, 5.675, 9.4, 1.4).fill(4.4, 1.5, 2.55, 4.4, 'round', '#8d816b').fill(4.6, 1.5, 2.15, 4.2, 'round', '#b9b4aa').r(4.6, 1.5, 2.15, 1.5, '#dcc496'); for (const x of [4.85, 5.15, 5.45, 5.9, 6.2, 6.5]) s.r(x - .07, 3.6, .15, .8, '#33302c'); return s; });
const round = once(() => { const s = new Sheet(3.2, 9, 60).r(0, 0, 3.2, 9, DOME).stains(5, .05); return s.fill(.95, 1.6, 1.3, 2.6, 'round', '#b9975e').fill(1.05, 1.6, 1.1, 2.5, 'round', '#7d9099').r(1.57, 1.6, .06, 2.5, TRIM).r(1.05, 2.8, 1.1, .06, TRIM).disc(1.6, 6.5, .42, '#b9975e').disc(1.6, 6.5, .28, '#8f7a55').band(8, .22, '#c9a363'); });
const bare = once(() => new Sheet(3.2, 9, 40).r(0, 0, 3.2, 9, DOME).stains(5, .06));
const ringOf = (F, u, z, r, n, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 > 6.2 ? n : n - 1), p = frame(F, u + Math.sin(a) * r, z + Math.cos(a) * r); return [p.x, p.z]; });
const rect = (F, u0, u1, z0, z1) => [[u0, z0], [u1, z0], [u1, z1], [u0, z1]].map(([u, z]) => { const p = frame(F, u, z); return [p.x, p.z]; });
/** A painted front whose top is not level: `pts` in its own metres from the left foot. */
const gable = (w, F, s, pts, y0, out = 0) => { const p = pts.map(([x, y]) => { const q = frame(F, x - s.W / 2, out); return [q.x, y0 + y, q.z]; }); w.tri(s, p, pts.map(([x, y]) => [x / s.W, Math.max(.001, y / s.H)]), [Math.sin(F.yaw), 0, Math.cos(F.yaw)]); };
/** A coping laid along a slope, from one point of a front to another. */
const coping = ([x0, y0], [x1, y1], z, c, t = .2, d = .6) => { const l = Math.hypot(x1 - x0, y1 - y0); return tint(new THREE.BoxGeometry(l, t, d).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2 + t / 2, z), c); };
const cross = (y, x, z) => [rod([x, y, z], [x, y + 1.5, z], .05, '#2d2c2a', .05, 5), box(.9, .09, .09, x, y + 1, z, '#2d2c2a')];
const hip = (r, h, x, y, z) => drum(r * Math.SQRT2, .05, h, x, y, z, TILE, 4, Math.PI / 4);

export function parish(w, units) {
  const F = CHURCH, Y = TERRACE.top - w.base, P = [], T = TERRACE, lo = -4;
  // the rooms round it that the drawing does not name keep the map's outline
  for (const u of units) { const X = u.x - F.x, Z = u.z - F.z, d = -(X * Math.sin(F.yaw) + Z * Math.cos(F.yaw)); if (d > 25 && u.area < 200) { walls(w, u.ring, lane(), lo, Y + 5.6); w.cap(u.ring, Y + 5.6, TILE, u.holes); } }
  const block = (u0, u1, z0, z1, h, sheet, roof = TILE) => { const q = rect(F, u0, u1, z0, z1); walls(w, q, sheet, Y - 2.2, Y + h); w.cap(q, Y + h - .1, roof); };
  block(-13.5, -8, -16, -1, 4.8, wing()); block(8.1, 12.3, -16, -.9, 4.8, wing()); block(-8, -5.8, -16, -1, 6.8, plain()); block(5.4, 8.1, -16, -3.8, 6.8, plain());
  const body = rect(F, -5.8, 5.4, -16, -.35), arms = rect(F, -13.2, 12.3, -27.3, -16); walls(w, body, flank(), Y - 2, Y + 10.2); w.ridge({ ring: body }, Y + 10.2, 1.5, TILE);
  walls(w, arms, bare(), Y - 2.2, Y + 9.9); w.ridge({ ring: arms }, Y + 9.9, 1.9, TILE);
  for (const z of [-5, -9, -13]) for (const e of [-1, 1]) P.push(box(2.3, 9.3, .5, -.2 + e * 6.7, 4.65, z, OLD));
  // the front: a small tower, the gable with its rose, the bell tower
  const N = { ...frame(F, -.3, 0), w: 9 }; gable(w, N, nave(), [[4.5, 0], [9, 0], [9, 10.7], [4.5, 12.1], [0, 10.7], [0, 0]], Y);
  P.push(coping([-4.8, 10.7], [-.3, 12.1], -.15, TRIM), coping([-.3, 12.1], [4.2, 10.7], -.15, TRIM), box(2, 2.6, .7, -.3, 13, -.1, BRICK), box(.5, 1.6, .1, -.3, 13.1, .28, '#f1ede2'), box(1.3, .5, .1, -.3, 13.3, .28, '#f1ede2'), coping([-1.5, 14.2], [-.3, 14.75], -.1, TRIM, .18, .9), coping([-.3, 14.75], [.9, 14.2], -.1, TRIM, .18, .9), box(2, .5, .6, -.3, 14.3, -.12, BRICK));
  walls(w, rect(F, -8, -4.7, -3.3, .02), turret(), Y - 1.6, Y + 13.4); P.push(box(3.7, .2, 3.7, -6.35, 13.45, -1.64, TRIM), hip(1.95, .8, -6.35, 13.55, -1.64), ...cross(14.3, -6.35, -1.64));
  walls(w, rect(F, 4.1, 8, -3.9, .02), shaft(), Y - 1, Y + 16.8); w.hang({ ...frame(F, 6.05, .02) }, clock(), -.75, .75, Y + 14.7, Y + 16.2, .06);
  P.push(box(4.15, .3, 4.15, 6.05, 16.85, -1.94, TRIM), box(4.4, .22, 4.4, 6.05, 20.4, -1.94, '#c08a62'), hip(2.35, 1, 6.05, 20.5, -1.94), ...cross(21.4, 6.05, -1.94), box(3, .1, 3, 6.05, 17.1, -1.94, '#8a8378'));
  for (let k = 0; k < 4; k++) { const q = []; const s = new THREE.Shape([[-1.95, 0], [1.95, 0], [1.95, 3.3], [-1.95, 3.3]].map(p => new THREE.Vector2(...p))); for (const x of [-.8, .8]) { const h = new THREE.Path(); h.moveTo(x - .45, .8); h.lineTo(x - .45, 2.05); h.absarc(x, 2.05, .45, Math.PI, 0, true); h.lineTo(x + .45, .8); s.holes.push(h); q.push(drum(.34, .16, .55, x, 1.15, 1.55, '#4d4a3f', 8)); } q.push(tint(new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, 1.6), '#f0e6d2')); for (const g of q) P.push(g.rotateY(k * Math.PI / 2).translate(6.05, 17, -1.94)); }
  // the porch: three arches, the door in the middle one
  { const s = new THREE.Shape([[-3.9, 0], [3.9, 0], [3.9, 5], [-3.9, 5]].map(p => new THREE.Vector2(...p))); for (const x of [-2.42, 0, 2.42]) { const h = new THREE.Path(); h.moveTo(x - .97, 0); h.lineTo(x - .97, 2.85); h.absarc(x, 2.85, .97, Math.PI, 0, true); h.lineTo(x + .97, 0); s.holes.push(h); }
    const g = [tint(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, 1.3), CREAM), box(.5, 5, 1.3, -3.65, 2.5, .65, CREAM), box(.5, 5, 1.3, 3.65, 2.5, .65, CREAM), box(7.4, 5, .08, 0, 2.5, .08, '#dcc79c'), box(8.3, .2, 2.3, 0, 5.1, .95, TILE), coping([-4.15, 5.2], [4.15, 5.2], .5, '#96543a', .16, 1.2), surround(1.9, 3.7, .12, .1, 0, 0, .2, '#6b4525'), tint(new THREE.ExtrudeGeometry((() => { const d = new THREE.Shape(); d.moveTo(-.95, 0); d.lineTo(-.95, 2.75); d.absarc(0, 2.75, .95, Math.PI, 0, true); d.lineTo(.95, 0); return d; })(), { depth: .06, bevelEnabled: false }).translate(0, 0, .13), '#8a5a2d'), box(.05, 3.6, .04, 0, 1.8, .22, '#4d3018')];
    for (const x of [-3.65, -1.21, 1.21, 3.65]) g.push(box(.62, .16, .66, x, 2.85, 1.55, TRIM), box(.6, .3, .62, x, .15, 1.55, TRIM)); for (const y of [.8, 1.7, 2.6]) for (const x of [-.48, .48]) g.push(box(.62, .6, .04, x, y, .21, '#76491f')); for (const x of [-2.42, 2.42]) g.push(drum(.28, .42, .5, x, 0, .75, '#cdbd9f', 12), ball(.52, x, 1.25, .75, '#3f6135', 1, 1.25, 1, 8)); for (const q of g) P.push(q.translate(-.3, 0, 0)); }
  for (const [x, y] of [[-5.1, 4.6], [4.6, 4.6]]) P.push(box(.05, .05, .6, x, y, .3, '#26282a'), box(.3, .45, .3, x, y - .1, .7, '#26282a'));
  for (const x of [-8.75, 9]) P.push(box(1.2, 2.45, .06, x, 1.2, x < 0 ? -.98 : -.88, '#8d7a5e'), box(1, 2.3, .1, x, 1.15, x < 0 ? -.97 : -.87, '#5f3529'));
  // the west front, on the smaller square
  const W = { ...frame(F, -13.55, -21.65, -Math.PI / 2), w: 11.35 }; gable(w, W, west(), [[5.675, 0], [11.35, 0], [11.35, 11.4], [8.95, 12.6], [8.95, 13.1], [5.675, 14], [2.4, 13.1], [2.4, 12.6], [0, 11.4], [0, 0]], Y - 1.6, .06); const wp = [box(11.35, 4, .3, 0, 9.2, -.12, '#b3ab9b')]; for (const x of [-2.2, 2.2]) wp.push(box(.62, 12, .22, x, 6, .08, '#c4bcab')); wp.push(coping([-3.4, 13], [0, 13.95], 0, '#a9a294'), coping([0, 13.95], [3.4, 13], 0, '#a9a294')); w.put(W, wp, Y - 1.6);
  // the lantern over the crossing and the half round of the choir
  const lantern = ringOf(F, -.3, -22, 6.1, 24), choir = ringOf(F, -.2, -27, 5.6, 13, Math.PI / 2, Math.PI * 1.5); sides(lantern).forEach((f, i) => w.hang(f, i % 2 ? bare() : round(), -f.w / 2, f.w / 2, Y + 9.6, Y + 18.6, 0)); w.cap(lantern, Y + 18.5, TILE);
  walls(w, choir, bare(), Y - 1, Y + 10.6); P.push(drum(6.4, 6.4, .3, -.3, 18.5, -22, '#c9a363', 24), drum(6.3, .3, 1.1, -.3, 18.8, -22, TILE, 24), drum(5.9, 5.9, .3, -.2, 10.5, -27, '#c9a363', 24), drum(5.8, .3, 1, -.2, 10.8, -27, TILE, 24));
  for (let k = 0; k <= T.n; k++) { const e = k * T.tread, x0 = T.x0 - e, z1 = T.z1 + e; P.push(box(T.x1 - x0, 3, z1 + .8, (T.x1 + x0) / 2, -T.rise * k - 1.5, (z1 - .8) / 2, k % 2 ? '#a39e94' : '#aea99f')); }
  w.put(F, P, Y);
}

/* The first town hall, 1886–1956, on the corner of Carrer Major. */
const STUCCO = '#c3ae9d', EDGE = '#dccdb9', DARK = '#7b6a63';
const shutter = (s, x, y, w, h) => { s.r(x - .22, y - .16, w + .44, .16, EDGE).fill(x - .18, y + h * .55, w + .36, h * .45 + .28, 'low', EDGE).r(x, y, w, h, '#6b4526'); for (const a of [x + .05, x + w / 2 + .02]) s.r(a, y + .05, w / 2 - .07, h - .1, '#b27c45').r(a + .08, y + .2, w / 2 - .23, h * .38, '#8f5f33').r(a + .08, y + h * .55, w / 2 - .23, h * .36, '#8f5f33'); return s; };
const grille = (s, x, y, w, h) => { s.fill(x - .18, y + h * .55, w + .36, h * .45 + .28, 'low', EDGE).r(x, y, w, h, '#3a2f2a').r(x + .06, y + .06, w - .12, h - .12, '#4a4640'); for (let i = 0; i <= 6; i++) s.r(x + i * w / 6 - .02, y, .04, h, '#221f1e'); for (const k of [.1, .5, .9]) s.r(x, y + h * k, w, .05, '#221f1e'); return s; };
const oldFront = once(() => { const s = new Sheet(10, 10.2, 75).r(0, 0, 10, 10.2, STUCCO).stains(8, .04).r(0, 0, 10, .9, DARK).band(3.95, .22, EDGE); s.fill(.65, 0, 2.2, 3.2, 'low', EDGE).fill(.85, 0, 1.8, 3, 'low', '#5d3d22').r(.9, .05, .82, 2.7, '#a9743f').r(1.78, .05, .82, 2.7, '#a9743f'); grille(grille(s, 4.6, 1, 1.1, 2.2), 7.7, 1, 1.1, 2.2); shutter(shutter(s, 1.5, 4.8, 1, 2.1), 7.7, 4.8, 1, 2.1).fill(4.35, 4.3, 1.5, 3, 'low', EDGE).r(4.5, 4.3, 1.2, 2.7, '#8a5c33').r(4.62, 4.45, .44, 2.3, GLASS).r(5.14, 4.45, .44, 2.3, GLASS);
  for (const x of [2, 5.1, 8.2]) s.r(x - .22, 7.75, .44, .14, DARK); return s.band(8, .25, DARK).text('CASA CONSISTORIAL', 5.1, 8.85, .42, '#5a4a45', '600 1px Georgia, serif', 3.4); });
const oldSide = once(() => { const s = new Sheet(10, 8.6, 60).r(0, 0, 10, 8.6, STUCCO).stains(10, .05).r(0, 0, 10, .9, DARK).band(3.95, .16, DARK); for (const x of [1.2, 3.2, 6.2, 8.2]) grille(s, x, 1.1, .85, 1.9); for (const x of [4.6, 6.6]) s.r(x - .12, 4.9, .94, 1.9, EDGE).r(x, 5, .7, 1.7, '#a9743f'); return s.band(8.2, .3, DARK); });
export function firstTownHall(w, units) {
  const F = front(4473.6, -5782.8, 4465.1, -5777.6), up = H(F.x, F.z) - w.base, Y = up; for (const u of units) { for (const f of sides(u.ring)) if (Math.hypot(f.x - F.x, f.z - F.z) > 1.5) { const n = Math.max(1, Math.round(f.w / 10)); w.hang(f, oldSide(), -f.w / 2, f.w / 2, Y - .01, Y + 8.4, 0, [0, 0, f.w < 5 ? f.w / 10 : n, 1]).hang(f, oldSide(), -f.w / 2, f.w / 2, Y - 3, Y, 0, [0, .01, 1, .02]); } w.cap(u.ring, Y + 8, TILE, u.holes); }
  const k = F.w / 10, pts = [[5, 0], [10, 0], [10, 8.6], [7.4, 8.6]]; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; pts.push([5.1 + Math.cos(a) * 2.1, 8.75 + Math.sin(a) * 1.05]); } pts.push([0, 8.6], [0, 0]);
  const P = [], top = pts.slice(2, -1); gable(w, { ...F }, oldFront(), pts, Y, .03); for (let i = 0; i + 1 < top.length; i++) { const [a, b] = [top[i + 1], top[i]].map(([x, y]) => [(x - 5) * k, y]); P.push(coping(a, b, .05, DARK, .22, .55)); }
  P.push(box(5.7, .22, 1.1, .1, 4.15, .55, EDGE), ...balusters(-2.75, 2.95, 4.25, 1, EDGE, .95, .3)); for (const e of [-2.65, 2.85]) P.push(box(.22, .95, 1, e, 4.72, .5, EDGE)); for (const e of [-4.6, 4.6]) P.push(rod([e, 4.6, 0], [e, 4.75, .7], .03, '#222426', .03, 5), box(.32, .5, .32, e, 4.45, .75, '#2b2e30')); w.put(F, P, Y);
}

/* The town hall of today: eleven storeys of brown brick, its front hollowed between two wings, and an entrance under a wide board of wood. */
const CLAY = '#93786a', PIER = '#80685b', TOP = 34.5, FLOOR = 3.27, SILL = 5.9;
/** One face, `W` wide, with the same windows [from, to] on its eight upper floors; `low` is what stands at the pavement. */
const face = (W, wins, low) => { const s = new Sheet(W, TOP, 42); s.stone(PIER, .55, .16, 'rgba(30,18,12,.16)', 0, 0, W, TOP, .07).stains(18, .05); for (const [a, b] of wins) { s.r(a - .08, SILL - .5, b - a + .16, TOP - SILL - .2, CLAY); for (let f = 0; f < 8; f++) { const y = SILL + .15 + f * FLOOR, n = Math.max(2, Math.round((b - a) / .85)), g = (b - a) / n; s.r(a, y - .1, b - a, 2.4, '#40332d').r(a + .04, y, b - a - .08, 2.2, GLASS); for (let i = 0; i < n; i++) if ((i * 7 + f * 5 + Math.round(a * 3)) % 5 < 2) s.r(a + i * g + .05, y + .8, g - .1, 1.4, '#cfcdc4'); for (let i = 0; i <= n; i++) s.r(a + i * g - .04, y, .08, 2.2, '#c9c8c2'); s.r(a, y + .72, b - a, .08, '#c9c8c2').r(a, y + 2.14, b - a, .08, '#c9c8c2'); } }
  s.r(0, 0, W, 5.1, '#6a2f31'); if (low === 'shop') { s.r(.5, .2, W - 1, 4.6, '#3c3a38').r(.6, .3, W - 1.2, 4.4, GLASS); for (let x = .5; x <= W - .4; x += (W - 1) / 4) s.r(x - .05, .2, .1, 4.6, '#b9b9b4'); s.r(.5, 2.5, W - 1, .1, '#b9b9b4'); } else { s.r(0, 0, W, 5.1, PIER); for (const [a, b] of wins) for (const y of [.9, 3]) s.r(a - .05, y - .05, b - a + .1, 1.6, '#40332d').r(a, y, b - a, 1.5, GLASS); } return s.band(5.1, .25, '#6f5144').r(0, TOP - .25, W, .25, '#7b5b4c'); };
const right = once(() => face(10.6, [[.8, 4.4], [5.75, 7], [7.9, 9.9]], 'shop')), left = once(() => face(10.4, [[.6, 2.7], [3.6, 4.9], [6.3, 10]])), wall = once(() => face(3.3, [])), pane = once(() => face(2.6, [[.35, 2.25]])), side = once(() => face(6.2, [[.9, 3], [3.9, 5.3]]));
const entry = once(() => { const s = new Sheet(4, 3, 60).r(0, 0, 4, 3, '#33383a').r(.05, .05, 3.9, 2.9, GLASS); for (const x of [0, 1, 2, 3]) s.r(x, 0, .07, 3, '#aeb2b1'); return s.r(0, 2.3, 4, .07, '#aeb2b1'); });
const board = once(() => { const s = new Sheet(15.8, 3.9, 60).r(0, 0, 15.8, 3.9, '#8c6540'); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) s.r(i * .61, j * .98, .6, .96, ['#8f6741', '#88613c', '#956c45', '#845d3a'][(i * 7 + j * 3 + (i * j) % 3) % 4]); return s.r(1.6, .42, 12.6, .07, '#d9d5cc').text('CASA  DE  LA  VILA', 7.9, .78, .6, '#e9e6de', '600 1px Arial, sans-serif', 12.2); });
export function townHall(w, units) {
  const X = 4747, Z = -5341, B = H(4758, -5352) - w.base, at = (f, x, z) => Math.hypot(f.x - X - x, f.z - Z - z) < .8, D = 3;
  for (const u of units) { const main = u === largest(units); if (!main) { w.block(u.ring, B + 30, B + 37, '#a9a198'); continue; }
    for (const f of sides(u.ring)) { const s = at(f, -5.5, -14.2) ? right() : at(f, 15.7, 1.35) ? left() : at(f, -1.05, -8.8) || at(f, 9.45, -1) || f.w < 1.5 ? wall() : at(f, .45, -6) || at(f, 2.1, -4.05) || at(f, 4.35, -2.5) || at(f, 6.8, -1.4) ? pane() : side(), n = s === side() ? Math.max(1, Math.round(f.w / s.W)) : 1; w.hang(f, s, -f.w / 2, f.w / 2, B, B + TOP, 0, [0, 0, n, 1]).hang(f, s, -f.w / 2, f.w / 2, B - D, B, 0, [0, .001, n, .004]);
      if (s === pane()) w.hang(f, entry(), -f.w / 2, f.w / 2, B, B + 3, .05);
      const piers = s === right() ? [-5.05, -.25, 2.15, 5.05] : s === left() ? [-4.95, -2.05, .4, 5] : []; w.put(f, piers.map(x => box(x === -.25 || x === .4 ? .9 : .55, TOP - 5.1, .18, x, 5.1 + (TOP - 5.1) / 2, .09, PIER)), B); }
    w.cap(u.ring, B + TOP - .6, '#b8a48f', u.holes); }
  // the hall that fills the hollow: its board reaches from wing to wing
  const F = front(X - 1.2, Z - 11.1, X + 11.5, Z - 1.7), hollow = [[-1.2, -11.1], [-1.7, -10.4], [-.4, -7.2], [1.3, -4.8], [2.9, -3.3], [5.8, -1.7], [7.8, -1.1], [11.1, -.9], [11.5, -1.7]].map(([x, z]) => [X + x, Z + z]);
  w.cap(hollow, B + 6.6, '#8b8680').cap(hollow, B + 2.9, '#6d5a48').hang(F, board(), -F.w / 2, F.w / 2, B + 2.75, B + 6.65, .5).put(F, [box(F.w, 3.9, .5, 0, 4.7, .24, '#765233'), ...flags(3.6, 6.6, .2, 3)], B);
  // the square: masts, the lift down to the car park, benches
  const G = (x, z) => H(x, z) - w.base, STEEL = '#b9bdc0', WOOD = '#7d5a43';
  for (const [x, z] of VILA.masts) { const P = [drum(.2, .13, 17, 0, 0, 0, STEEL, 8)]; for (let i = 0; i < 6; i++) { const a = i * 2.2, y = 10.5 + i * 1.05; P.push(rod([0, y, 0], [Math.sin(a) * .7, y, Math.cos(a) * .7], .05, STEEL, .05, 4), drum(.12, .28, .4, Math.sin(a) * .85, y - .3, Math.cos(a) * .85, '#d6d9da', 8)); } w.put({ x, z, yaw: VILA.yaw }, P, G(x, z)); }
  { const [x, z] = VILA.lift, P = [box(2.8, .2, 2.8, 0, 3.6, 0, '#7f8f87'), box(2.5, 3.5, 2.5, 0, 1.75, 0, '#5e7a70')]; for (const a of [-1.35, 1.35]) for (const d of [-1.35, 0, 1.35]) P.push(box(.1, 3.6, .1, a, 1.8, d, '#a9b3ae')); w.put({ x, z, yaw: VILA.yaw }, P, G(x, z)); }
  for (const [x, z] of VILA.benches) { const P = [box(.55, .08, 12, 0, .47, 0, WOOD), box(.08, .4, 12, .3, .75, 0, WOOD)]; for (let d = -5.5; d <= 5.5; d += 2.2) P.push(box(.5, .45, .08, 0, .22, d, '#3b3f42')); w.put({ x, z, yaw: VILA.yaw }, P, G(x, z)); }
}

/* The brick block where Avinguda de Catalunya meets Mossèn Cinto Verdaguer: long brick balconies on the avenue, bays of dark metal at the
   corner, and a lower wing down the side street. After photographs; the floors are counted, their heights shared out over the map's volume. */
const TERRA = '#bf8465', METAL = '#3b3f44', GROUND = 4;
const brick = (W, H, draw) => once(() => { const s = new Sheet(W, H, 60); s.stone(TERRA, .3, .075, 'rgba(95,60,42,.2)', 0, 0, W, H, .07).stains(8, .04); draw(s, W, H); return s; });
const panes = (s, x, y, w, h, n, seed) => { s.r(x, y, w, h, METAL); const g = w / n; for (let i = 0; i < n; i++) { s.r(x + i * g + .05, y + .06, g - .1, h - .12, GLASS); const b = [0, .25, .5, 1, 0][Math.floor(hash(i, seed, 3) * 5)] * (h - .12); if (b) s.r(x + i * g + .05, y + h - .06 - b, g - .1, b, hash(i, seed) > .5 ? '#4b4c4d' : '#c9c4b8'); } };
const shopRow = (s, W, x0 = 0) => { s.r(x0, GROUND - 1, W - x0, 1, '#26282b'); for (let x = x0 + .3; x + 2.6 <= W; x += 3.2) s.r(x, .1, 2.7, 2.8, '#33363a').r(x + .1, .2, 2.5, 2.6, GLASS).room(x + .1, .2, 2.5, 2.6, Math.round(x) % 9); };
const floors = (H, n, f) => { for (let i = 0; i < n; i++) f(GROUND + i * (H - GROUND) / n, i); };
const avenue = brick(9.6, 17.6, (s, W, H) => { shopRow(s, W); floors(H, 4, (y, i) => { s.r(0, y + .02, W, 2.55, '#2e2b2a'); for (let k = 0; k < 3; k++) panes(s, k * 3.2 + .3, y + .1, 2.5, 2.25, 2, i * 3 + k); }); });
const lowWing = brick(9.2, 14, (s, W, H) => { shopRow(s, W); floors(H, 3, (y, i) => { for (const x of [.5, 5.1]) { s.r(x - .1, y + .75, 3.8, 1.85, '#c7a98a'); panes(s, x, y + .85, 3.6, 1.65, 4, i * 2 + x); } }); });
const blind = brick(6.9, 17.6, (s, W, H) => { s.r(.4, 0, 3, 2.9, '#33363a'); floors(H, 4, (y, i) => panes(s, .3, y + .5, 1.1, 2.1, 1, i)); });
const metalBay = brick(4.5, 19.2, (s, W, H) => { s.r(0, 0, W, H, '#2d3034').r(.2, .1, W - .4, 2.7, GLASS).room(.2, .1, W - .4, 2.7, 4).r(0, 2.9, W, 1.1, '#24402f'); floors(H, 5, (y, i) => { s.r(0, y, W, .35, '#4a4f55'); panes(s, .15, y + .45, W - .3, 2.3, 3, i); }); });
const corner = brick(6, 17.6, (s, W, H) => { s.r(.2, .2, 2.9, 2.6, '#d8d8d4').r(0, GROUND - 1, W, 1, '#26282b'); floors(H, 4, (y, i) => { s.r(.1, y - .1, 3.1, 3.4, '#5c6167'); panes(s, .25, y + .1, 2.8, 2.9, 2, i + 5); }); });
const blind5 = brick(5, 17.6, (s, W) => { s.r(0, GROUND - 1, W, 1, '#26282b'); });
const yard = brick(9.6, 3.2, (s, W) => { for (let k = 0; k < 3; k++) panes(s, k * 3.2 + .8, 1, 1.5, 1.4, 2, k); });
export function brickCorner(w, units) {
  yard().tall = true; const is = (f, x, z) => Math.hypot(f.x - x, f.z - z) < 1.2;
  for (const u of units) { const B = u.base - w.base, top = B + u.h; for (const [x0, z0, x1, z1, lo] of u.walls) { const f = front(x0, z0, x1, z1); if (f.w < .05) continue;
      const long = is(f, 4874.4, -5387.5), round = f.w < 9.5 && u.h > 17 && u.h < 18 && f.x > 4898 && f.z > -5375.5, s = long || round ? avenue() : is(f, 4878.8, -5430.4) ? lowWing() : is(f, 4861.3, -5417.4) ? blind() : is(f, 4858.4, -5412.2) ? metalBay() : is(f, 4854.1, -5410.2) ? corner() : is(f, 4850.9, -5407.1) ? blind5() : null;
      if (!s) { w.hang(f, yard(), -f.w / 2, f.w / 2, B + (lo < .3 ? -3 : lo), top, 0, [0, (lo < .3 ? -3 : lo) / 3.2, f.w / 9.6, u.h / 3.2]); continue; }
      const n = long ? 6 : s === lowWing() ? 4 : round ? f.w / s.W : 1; w.hang(f, s, -f.w / 2, f.w / 2, B, top, 0, [0, 0, n, 1]).hang(f, s, -f.w / 2, f.w / 2, B - 3, B, 0, [0, .001, n, .004]);
      if (long || round) floors(u.h, 4, y => w.put(f, [box(f.w - (long ? 2 : 0), .24, 1.15, 0, y - .1, .55, '#8d8378'), box(f.w - (long ? 2 : 0), 1.05, .14, 0, y + .4, 1.1, TERRA), box(f.w - (long ? 2 : 0), .05, .05, 0, y + 1.08, 1.1, '#2b2e31')], B)); }
    w.cap(u.ring, top - .05, '#ab8a78', u.holes); }
}
