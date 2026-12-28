/* A metro train of open cars. Its shape is that of the series 8000 of Barcelona's line 1, modeled after photographs of the real one
   (trenscat.com, looked at and not copied; PHOTOS.md). Measures of the 6000 (wefer.com): 86.2 m, 3.1 m wide, doors of 1.24 m. Colors,
   windows, front and seats are the city's (METRO.trains: the coat of each line). It runs towards +x, the platform at +z.
   One car is worked out in its own metres and shown for each of them; both trains share all of it. */
import { METRO } from '#city/facts';
import { coatOf } from './net.js';
import { THREE, canvas, hash } from '../shared/util.js';
import { Kit, bendAt, rounded } from './light.js';
import { ink, picture, short, text } from './signs.js';
import { POLES, TRAIN, WIRE } from './service.js';
const W = TRAIN.wide / 2, TOP = 2.2, LOW = -.34, HEAD = 1.94, WALL = .11, RAIL = -1.05, PI = Math.PI, HALF = TRAIN.car / 2;
const STEEL = '#8b9195', LINING = '#e6e7e8';
const END = HALF - .25, BODY = HALF - .62, PORTAL = HALF - .5, CAB = 7.22; // where a car's body, the body behind the cab's nose, the inner end wall and the cab's wall stand
/** Half the width at a height: widest at the waist, a little less at floor and roof. */
const waist = y => W - .048 * (y - .75) ** 2, inner = y => waist(y) - WALL, roofed = a => [waist(TOP) * Math.cos(a) ** .72, TOP + (TRAIN.high - TOP) * Math.sin(a) ** .9];
const BAYS = [-4.3, 0, 4.3], SEAT = .6;
const far = d => [0, 1, d * 1e4];
let C = null; // the coat of the train being made

// ---- what is painted on it
const ICON = { // little figures on a field of 100 x 100
  chair(g) { g.beginPath(); g.arc(44, 14, 9, 0, 7); g.fill(); g.lineWidth = 9; g.beginPath(); g.moveTo(44, 26); g.lineTo(47, 56); g.lineTo(70, 56); g.lineTo(80, 82); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(46, 66, 24, -2.2, 1.1, true); g.stroke(); g.beginPath(); g.moveTo(46, 38); g.lineTo(64, 38); g.stroke(); },
  bike(g) { g.lineWidth = 6; for (const x of [24, 76]) { g.beginPath(); g.arc(x, 64, 18, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(24, 64); g.lineTo(40, 36); g.lineTo(68, 36); g.lineTo(76, 64); g.moveTo(40, 36); g.lineTo(52, 64); g.lineTo(68, 36); g.moveTo(52, 64); g.lineTo(24, 64); g.moveTo(32, 30); g.lineTo(46, 30); g.moveTo(68, 36); g.lineTo(66, 26); g.lineTo(76, 26); g.stroke(); },
  run(g) { g.beginPath(); g.arc(58, 16, 9, 0, 7); g.fill(); g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(52, 32); g.lineTo(44, 58); g.lineTo(62, 72); g.lineTo(58, 92); g.moveTo(44, 58); g.lineTo(30, 78); g.lineTo(12, 78); g.moveTo(52, 34); g.lineTo(72, 48); g.lineTo(84, 42); g.moveTo(50, 34); g.lineTo(30, 40); g.lineTo(24, 54); g.stroke(); }
};
const icon = (g, k, x, y, s, color) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = g.strokeStyle = color; g.lineJoin = 'round'; ICON[k](g); g.restore(); };
let marks = null, face = null; // [left, bottom, right, top] of each on one sheet
function atlas() {
  if (marks) return marks; const at = {}, N = 1024, box = (k, x, y, w, h) => { at[k] = [x / N, 1 - (y + h) / N, (x + w) / N, 1 - y / N]; };
  const map = picture(N, N, g => {
    const card = (k, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); box(k, x, y, w, h); };
    card('exit', 0, 0, 200, 90, '#128a57'); icon(g, 'run', 60, 6, 78, '#fff'); card('open', 210, 0, 150, 190, '#0f8a58'); icon(g, 'run', 24 + 210, 10, 60, '#fff'); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(230, 90 + i * 22, 110, 9);
    card('alarm', 370, 0, 150, 330, '#e3e5e5'); g.fillStyle = '#f0c808'; g.fillRect(370, 0, 150, 40); text(g, METRO.words.alarm, 445, 22, 26, { align: 'center', color: '#222' }); g.fillStyle = '#b8bcbe'; g.fillRect(384, 50, 122, 110); g.fillStyle = '#c8161c'; g.fillRect(396, 62, 98, 54); g.fillStyle = '#9aa0a3'; g.fillRect(396, 190, 98, 120); g.fillStyle = '#1a1c1e'; g.beginPath(); g.arc(445, 226, 22, 0, 7); g.fill(); g.fillStyle = '#c8161c'; g.beginPath(); g.arc(445, 276, 15, 0, 7); g.fill();
    card('care', 530, 0, 240, 150, '#f4f4f1'); g.fillStyle = '#d2232a'; g.fillRect(530, 0, 240, 44); text(g, METRO.words.care, 650, 24, 30, { align: 'center' }); g.fillStyle = '#33363a'; for (let i = 0; i < 5; i++) { g.fillRect(546 + i * 44, 60, 34, 44); g.fillStyle = '#8b8f93'; g.fillRect(546 + i * 44, 114, 34, 5); g.fillRect(546 + i * 44, 125, 26, 5); g.fillStyle = '#33363a'; }
    card('watch', 780, 0, 120, 200, '#f0c808'); g.fillStyle = '#222'; g.fillRect(804, 44, 60, 28); g.fillRect(864, 52, 14, 12); for (let i = 0; i < 6; i++) g.fillRect(794, 96 + i * 15, 92, 5);
    card('blue', 0, 100, 200, 90, '#25357e'); icon(g, 'chair', 60, 8, 74, '#fff'); card('kept', 530, 160, 240, 60, '#cf2027'); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.fillRect(548 + i * 56, 168, 40, 44); icon(g, 'run', 551 + i * 56, 172, 34, '#111'); }
    card('go', 0, 200, 110, 60, '#0b0c0d'); g.strokeStyle = '#ff3b30'; g.lineWidth = 9; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(24 + i * 26, 212); g.lineTo(44 + i * 26, 230); g.lineTo(24 + i * 26, 248); g.stroke(); } card('eye', 120, 200, 80, 60, '#101214'); g.fillStyle = '#3b4046'; g.beginPath(); g.arc(160, 230, 16, 0, 7); g.fill();
    g.fillStyle = '#7d8b96'; g.fillRect(0, 512, 1024, 512); // on the floor
    g.strokeStyle = '#f2c500'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeRect(20, 532, 440, 440); icon(g, 'chair', 90, 610, 290, '#f2c500'); box('floorChair', 0, 512, 480, 480); g.lineWidth = 16; g.strokeStyle = '#f2c500'; g.strokeRect(520, 532, 480, 440); icon(g, 'bike', 590, 590, 330, '#f2c500'); box('floorBike', 500, 512, 520, 480);
    for (let i = 0; i < 3; i++) { card('no' + i, i * 170, 270, 160, 60, C.side); text(g, C.numbers[i], i * 170 + 80, 302, 50, { align: 'center', color: '#1b1d20', weight: 600, max: 150 }); } card('ic', 520, 340, 200, 130, '#e9e9e5'); icon(g, 'chair', 560, 350, 110, '#25357e');
    if (C.arms) { card('arms', 740, 440, 60, 60, C.stripe.color); shield(g, 770, 470, 54); }
    if (C.word) { card('word', 740, 340, 240, 80, C.stripe.color); text(g, C.word, 860, 378, 72, { align: 'center', weight: 500, max: 220 }); }
  }, { repeat: false });
  return marks = { map, at };
}
/** A red shield with a gold crown, h high, around a point. */
function shield(g, x, y, h) {
  g.save(); g.translate(x, y); g.scale(h / 100, h / 100); g.fillStyle = '#d9a92f'; g.beginPath(); g.moveTo(-32, -22); g.lineTo(-38, -46); g.lineTo(-20, -34); g.lineTo(0, -50); g.lineTo(20, -34); g.lineTo(38, -46); g.lineTo(32, -22); g.fill();
  g.fillStyle = '#a81e27'; g.strokeStyle = '#d9a92f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-32, -18); g.lineTo(32, -18); g.lineTo(32, 14); g.quadraticCurveTo(30, 38, 0, 50); g.quadraticCurveTo(-30, 38, -32, 14); g.closePath(); g.fill(); g.stroke(); g.restore();
}
/** The front as seen straight on, 3.4 m wide and high. */
const MASK = [3.4, -.42], front = () => face ??= picture(1024, 1024, FRONTS[C.front], { repeat: false });
const FRONTS = {
  /** A black mask in a colored frame. */
  mask(g, w, h) {
    const X = z => w / 2 + z / MASK[0] * w, Y = y => h - (y - MASK[1]) / MASK[0] * h, S = v => v / MASK[0] * w; g.fillStyle = C.nose; g.fillRect(0, 0, w, h);
    const shape = pts => { g.beginPath(); pts.forEach(([z, y, r], i) => { const p = pts[(i + 1) % pts.length], q = [(z + p[0]) / 2, (y + p[1]) / 2]; if (!i) { const l = pts.at(-1); g.moveTo(X((z + l[0]) / 2), Y((y + l[1]) / 2)); } g.arcTo(X(z), Y(y), X(q[0]), Y(q[1]), S(r)); }); g.closePath(); g.fill(); };
    const coal = g.createLinearGradient(0, Y(2.7), 0, Y(-.1)); coal.addColorStop(0, '#22262a'); coal.addColorStop(.45, '#17191c'); coal.addColorStop(1, '#1e2226'); g.fillStyle = coal; shape([[-1.3, 2.62, .34], [1.3, 2.62, .34], [1.36, .9, .3], [1.06, -.1, .26], [-1.06, -.1, .26], [-1.36, .9, .3]]);
    const pane = g.createLinearGradient(0, Y(2.1), 0, Y(1)); pane.addColorStop(0, '#3a444b'); pane.addColorStop(.55, '#59656c'); pane.addColorStop(1, '#2b3237'); g.fillStyle = '#0c0d0f'; shape([[-1.14, 2.12, .08], [1.14, 2.12, .08], [1.17, 1.02, .1], [-1.17, 1.02, .1]]); g.fillStyle = pane; shape([[-1.1, 2.08, .07], [.56, 2.08, .05], [.56, 1.08, .05], [-1.12, 1.08, .08]]); shape([[.62, 2.08, .05], [1.1, 2.08, .07], [1.12, 1.08, .08], [.62, 1.08, .05]]);
    g.fillStyle = '#1c2023'; g.beginPath(); g.arc(X(.05), Y(1.52), S(.13), 0, 7); g.fill(); g.beginPath(); g.ellipse(X(.05), Y(1.12), S(.3), S(.28), 0, PI, 0); g.fill(); g.fillStyle = '#c9e02c'; g.beginPath(); g.ellipse(X(.05), Y(1.1), S(.24), S(.16), 0, PI, 0); g.fill(); // whoever drives
    g.strokeStyle = '#08090a'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(-.3), Y(1.02)); g.lineTo(X(-.95), Y(1.34)); g.moveTo(X(.4), Y(1.02)); g.lineTo(X(-.2), Y(1.3)); g.stroke();
    g.fillStyle = '#250405'; g.fillRect(X(-.2), Y(.52), S(.4), S(.16)); text(g, '0122', X(0), Y(.437), 44, { align: 'center', color: '#ff4a3d', weight: 700 }); g.fillStyle = '#23479b'; g.fillRect(X(-.1), Y(.28), S(.2), S(.2)); icon(g, 'chair', X(-.085), Y(.265), S(.17), '#fff');
  },
  /** A pale nose around one dark pane, which holds the windscreen, the lamps and, where the coat has a sign, the display above. */
  screen(g, w, h) {
    const X = z => w / 2 + z / MASK[0] * w, Y = y => h - (y - MASK[1]) / MASK[0] * h, S = v => v / MASK[0] * w, { y0, y1, line } = C.mask, [p0, p1] = C.windscreen; g.fillStyle = C.nose; g.fillRect(0, 0, w, h);
    const slab = (z0, z1, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(z0), Y(b), S(z1 - z0), S(b - a), S(r)); g.fill(); };
    if (line) slab(-1.31, 1.31, y0 - .035, y1, .2, line); slab(-1.3, 1.3, y0, y1, .2, '#101214');
    const pane = g.createLinearGradient(0, Y(p1), 0, Y(p0)); pane.addColorStop(0, '#333c42'); pane.addColorStop(.55, '#556168'); pane.addColorStop(1, '#262c30'); slab(-1.2, 1.2, p0, p1, .06, pane);
    if (C.driver) { g.fillStyle = '#1c2023'; g.beginPath(); g.arc(X(0), Y(p0 + .6), S(.13), 0, 7); g.fill(); g.beginPath(); g.ellipse(X(0), Y(p0 + .18), S(.3), S(.28), 0, PI, 0); g.fill(); g.fillStyle = '#a9aca8'; g.beginPath(); g.roundRect(X(-1.1), Y(p0 + .24), S(2.2), S(.22), S(.08)); g.fill(); }
    if (C.sign) { slab(-1.1, 1.1, p1 + .06, p1 + .3, .02, '#1d1a14'); text(g, C.sign, X(0), Y(p1 + .175), 58, { align: 'center', color: '#ffa42e', weight: 700, max: S(2) }); }
    g.strokeStyle = '#08090a'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(-.75), Y(p0 - .06)); g.lineTo(X(.35), Y(p0 + .02)); g.stroke(); if (C.arms) shield(g, X(0), Y(C.lamps[0][1]), S(.24));
  },
};
/** What the polished sides mirror: dark, with the long rows of tubes. */
let mirror = null;
function shine() {
  if (mirror) return mirror; const pic = draw => { const c = canvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, 64, 64); draw(g); return c; };
  const side = pic(g => { const q = g.createLinearGradient(0, 0, 0, 64); for (const [a, c] of [[0, '#141312'], [.2, '#2a2826'], [.25, '#ffffff'], [.29, '#ffffff'], [.33, '#4a4844'], [.5, '#6a675f'], [.56, '#3a3834'], [1, '#060606']]) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const up = pic(g => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 8, 64, 3); g.fillRect(0, 53, 64, 3); }), down = pic(g => { g.fillStyle = '#1a1917'; g.fillRect(0, 0, 64, 64); }), ahead = pic(g => { g.fillStyle = '#34322e'; g.fillRect(0, 26, 64, 12); g.strokeStyle = '#ddd'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 3, 29); g.lineTo(32 + s * 36, 0); g.stroke(); } });
  mirror = new THREE.CubeTexture([ahead, ahead, up, down, side, side]); mirror.colorSpace = THREE.SRGBColorSpace; mirror.needsUpdate = true; return mirror;
}
const basic = (more = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...more }), gloss = (reflectivity, more = {}) => basic({ envMap: shine(), combine: THREE.AddOperation, reflectivity, ...more });

// ---- the shapes
const bar = (K, points, r, more = {}) => K.tube('steel', points, r, { color: STEEL, ...more });
const mark = (K, key, o, u, v, to, glow = 0) => K.sheet('marks', o, u, v, { to, uv: atlas().at[key], step: .5, glow });
/** A flat sign on the inner wall that reads the right way round. */
const onWall = (K, key, d, x, y, w, h, z, glow) => mark(K, key, [x + d * w / 2, y, d * z], [-d * w, 0, 0], [0, h, 0], [x, y, 0], glow);
/** A plate in the colors of the side: the stripe, where the coat has one, runs below the windows or around them. */
function bands(K, mat, [x0, x1, y0, y1], hole, zed, d, color, stripe = C.stripe) {
  const cuts = stripe ? [[y0, stripe.y0, color], [stripe.y0, stripe.y1, stripe.color], [stripe.y1, y1, color]] : [[y0, y1, color]];
  for (const [a, b, c] of cuts) K.plate(mat, [x0, x1, a, b], hole && a <= hole.y0 && hole.y1 <= b ? hole : null, zed, d, { color: c });
}
/** One leaf of a door, closed. s: which half. Outside it stands a little proud, so that it can slide past the side. */
function leaf(O, I, G, at, s, d, tag) {
  const w = TRAIN.door / 2, x0 = s > 0 ? at : at - w, x1 = x0 + w, out = y => waist(y) + .012, in_ = y => waist(y) - .038, hole = { ...C.pane, x0: x0 + .12, x1: x1 - .12 };
  bands(O, 'door', [x0 + .004, x1 - .004, .015, HEAD], hole, out, d, C.door);
  I.plate('leafIn', [x0, x1, .015, HEAD], hole, in_, d, { inside: true, color: '#a9afb4' });
  const A = rounded(hole), B = rounded(hole, .03); O.web('trim', A.map(([x, y]) => [x, y, d * (out(y) + .002)]), B.map(([x, y]) => [x, y, d * (out(y) + .002)]), 1, { to: far(d), color: '#141618' }); I.web('trim', A.map(([x, y]) => [x, y, d * (in_(y) - .002)]), B.map(([x, y]) => [x, y, d * (in_(y) - .002)]), 1, { to: [at, 1, 0], color: '#141618' });
  O.web('trim', A.map(([x, y]) => [x, y, d * out(y)]), A.map(([x, y]) => [x, y, d * in_(y)]), 1, { to: [(hole.x0 + hole.x1) / 2, 1.2, d * W], color: '#1b1d1f' }); G.patch('glass', (u, v) => { const y = hole.y0 + .02 + (hole.y1 - hole.y0 - .04) * v; return [hole.x0 + .02 + (w - .28) * u, y, d * (waist(y) - .012)]; }, 1, 3, { to: far(d), color: '#20292d', glow: 1 });
  const e = s > 0 ? x0 : x1; I.patch('trim', (u, v) => { const y = .015 + (HEAD - .015) * v; return [e + s * .035 * u, y, d * (in_(y) - .004)]; }, 1, 5, { to: [at, 1, 0], color: '#17191b' }); for (const x of [x0, x1]) O.patch('trim', (u, v) => { const y = .015 + (HEAD - .015) * v; return [x, y, d * (in_(y) + (out(y) - in_(y)) * u)]; }, 1, 5, { to: [x + (x === x0 ? -9 : 9), 1, d * W], color: x === e ? '#141618' : C.edge });
  O.patch('trim', (u, v) => { const y = .015 + (HEAD - .015) * v; return [e + s * .02 * u, y, d * (out(y) + .002)]; }, 1, 5, { to: far(d), color: C.seam });
  if (C.outline) { // a dark line around the door, round at its upper corners, and the button beside the middle
    const line = q => { const o = s > 0 ? x1 - .006 - q : x0 + .006 + q, r = .15 - q, l = [[e, HEAD - .006 - q]]; for (let i = 0; i <= 6; i++) { const t = i / 6 * PI / 2; l.push([o - s * r * (1 - Math.sin(t)), HEAD - .006 - q - r * (1 - Math.cos(t))]); } for (const y of [1.3, .7, .3, .02]) l.push([o, y]); return l.map(([x, y]) => [x, y, d * (out(y) + .003)]); };
    O.web('trim', line(0), line(.013), 1, { to: far(d), color: C.outline }); if (s * d < 0) O.drum('trim', [e + s * .06, 1.05, d * (out(1.05) + .012)], .034, .024, 'z', { color: '#17191b', hub: '#8d7a35', sides: 14 });
  }
  onWall(I, 'exit', d, (hole.x0 + hole.x1) / 2, hole.y0 + .05, .3, .13, in_(.75) - .006); if (s > 0) onWall(I, 'care', d, (hole.x0 + hole.x1) / 2, 1.42, .3, .19, in_(1.5) - .006);
  if (s < 0) { I.drum('trim', [x1 - .06, 1.03, d * (in_(1.03) - .008)], .035, .02, 'z', { color: '#1c1f21', hub: '#1c1f21', sides: 14 }); I.drum('glow', [x1 - .06, 1.03, d * (in_(1.03) - .02)], .016, .004, 'z', { color: '#36e07a', hub: '#36e07a', sides: 10 }); }
  if (tag && C.word && s * d > 0) { const { y0, y1 } = C.stripe, h = y1 - y0 - .03; mark(O, 'word', [(x0 + x1) / 2 - d * h * 1.5, y0 + .015, d * (out(y0) + .006)], [d * h * 3, 0, 0], [0, h, d * (out(y1) - out(y0))], far(d)); }
  else if (tag && !C.stripe) { const y = .42, o = { to: far(d) }; O.patch('door', (u, v) => { const q = y + .17 * v; return [x0 + .004 + (w - .008) * u, q, d * (out(q) + .003)]; }, 1, 1, { ...o, color: '#25357e' }); mark(O, 'blue', [(x0 + x1) / 2 - d * .17, y + .01, d * (out(y) + .008)], [d * .34, 0, 0], [0, .15, d * (out(y + .15) - out(y))], far(d)); }
}
/** Four seats of shaped plastic between two pillars, with bent bars at their ends. */
function bench(I, x, d, kept) {
  const back = 1.41, line = [[.5, .345], [.505, .385], [.48, .408], [.36, .4], [.2, .396], [.1, .42], [.055, .5], [.035, .66], [.02, .82], [.012, .865], [-.02, .87]], tone = kept ? C.kept : C.seat, shade = '#' + new THREE.Color(tone).multiplyScalar(.5).getHexString(), P = (list, v) => { const t = v * (list.length - 1), i = Math.min(list.length - 2, Math.floor(t)), f = t - i; return [0, 1].map(k => list[i][k] + (list[i + 1][k] - list[i][k]) * f); };
  for (let k = 0; k < 4; k++) { const a = x + (k - 2) * SEAT + .005, w = SEAT - .01; I.patch('seat', (u, v) => { const [o, y] = P(line, v), c = Math.sin(PI * u), dip = v > .2 && v < .55 ? .016 * c : 0; return [a + w * u, y - dip - .012 * (1 - c ** .3) * (v < .7 ? 1 : 0), d * (back - o - (v > .55 ? .014 * (1 - c ** .5) : 0))]; }, 6, 16, { to: [x, 1.4, 0], color: tone }); }
  I.block('seat', x - 1.2, .3, Math.min(d * .92, d * 1.4), x + 1.2, .372, Math.max(d * .92, d * 1.4), { color: shade, step: .8, skip: '+y' });
  for (const s of [-1, 1]) { bar(I, [[x + s * 1.2, .8, d * 1.4], [x + s * 1.2, .8, d * 1.12], [x + s * 1.2, .775, d * .97], [x + s * 1.2, .7, d * .905], [x + s * 1.2, .5, d * .9], [x + s * 1.2, .37, d * .905], [x + s * 1.2, .33, d * 1.0]], .017); bar(I, [[x + s * 1.2, .57, d * 1.4], [x + s * 1.2, .57, d * .9]], .012); }
  bar(I, [[x, .72, d * 1.38], [x, .72, d * 1.1], [x, .69, d * .98], [x, .6, d * .925], [x, .41, d * .92]], .014);
}
/** Poles that part in two: how far from the middle at which height. */
const PARTED = { loop: [[0, .03], [0, 1.05], [.04, 1.2], [.075, 1.4], [.085, 1.7], [.06, 1.98], [0, 2.16], [0, 2.34]], fork: [[0, .03], [0, 1.1], [.03, 1.3], [.16, 1.95], [.2, 2.15], [.2, 2.34]] };
/** One car. nose: -1 the cab is at its -x end, 1 at the other, 0 it has none. */
function car(lamps, base, nose) {
  const O = new Kit().under(lamps, base), I = new Kit().under([1.06, -1.06].map(c => ({ along: 'x', a: -30, b: 30, y: 2.27, c, power: .8 })), .3), G = new Kit(), a = nose < 0 ? -BODY : -END, b = nose > 0 ? BODY : END;
  const ia = nose < 0 ? -CAB : -PORTAL, ib = nose > 0 ? CAB : PORTAL, holes = [...TRAIN.doors.map(x => ({ x, x0: x - TRAIN.door / 2, x1: x + TRAIN.door / 2, y0: 0, y1: HEAD, r: .02, door: 1 })), ...BAYS.map(x => ({ ...C.window, x, x0: x - C.window.half, x1: x + C.window.half, out: 1.02, in: .9 })), ...(C.ends ? [1, -1].filter(e => e !== nose).map(e => ({ ...C.window, x: e * 7.7, x0: e * 7.7 - .28, x1: e * 7.7 + .28, out: .4, in: .4 })) : [])].sort((p, q) => p.x - q.x);
  for (const d of [1, -1]) {
    // ---- the side outside, another color under the roof and below the doors
    const tint = (x0, x1, y0, y1, color, up = 0) => O.plate('skin', [x0, x1, y0, y1], null, y => waist(y) + up, d, { color }), side = (x0, x1, hole, stripe) => bands(O, 'skin', [x0, x1, -.05, HEAD], hole, waist, d, C.side, stripe); let x = a, ix = ia;
    for (const h of holes) {
      const c0 = h.door ? h.x0 : h.x - h.out, c1 = h.door ? h.x1 : h.x + h.out; side(x, c0, null, x === a && nose < 0 ? null : C.stripe); if (!h.door) side(c0, c1, h); x = c1;
      const i0 = h.door ? h.x0 : h.x - h.in, i1 = h.door ? h.x1 : h.x + h.in; I.plate('room', [ix, i0, 0, 2.02], null, inner, d, { inside: true, color: LINING, nx: 3 }); if (h.door) I.plate('room', [i0, i1, HEAD, 2.02], null, inner, d, { inside: true, color: LINING, nx: 3 }); else I.plate('room', [i0, i1, 0, 2.02], h, inner, d, { inside: true, color: LINING, nx: 3 }); ix = i1;
      const ring = h.door ? [[h.x1, 0], [h.x1, HEAD * .5], [h.x1, HEAD], [h.x0, HEAD], [h.x0, HEAD * .5], [h.x0, 0], [h.x1, 0]] : rounded(h); // the depth of the opening
      I.web(h.door ? 'trim' : 'room', ring.map(([u, y]) => [u, y, d * inner(y)]), ring.map(([u, y]) => [u, y, d * (waist(y) - .003)]), 1, { to: [h.x, 1.2, d * W], color: h.door ? '#8f969b' : '#d5d8d9' });
      if (h.door) continue; const r2 = rounded({ ...h, x0: h.x0 + h.rim, x1: h.x1 - h.rim, y0: h.y0 + h.sill, y1: h.y1 - h.rim, r: Math.max(.02, h.r - h.rim) }), wide = h.x1 - h.x0 - .06; for (const [s, f] of [['skin', y => waist(y) + .003], ['skin', y => waist(y) - .02]]) O.web(s, ring.map(([u, y]) => [u, y, d * f(y)]), r2.map(([u, y]) => [u, y, d * f(y)]), 1, { to: far(d), color: '#121416' });
      G.patch('glass', (u, v) => { const y = h.y0 + .03 + (h.y1 - h.y0 - .06) * v; return [h.x0 + .03 + wide * u, y, d * (waist(y) - .025)]; }, 1, 3, { to: far(d), color: '#20292d', glow: 1 }); if (h.split) { const split = h.split; O.patch('skin', (u, v) => { const y = split + .035 * v; return [h.x0 + .02 + 1.44 * u, y, d * (waist(y) - .012)]; }, 1, 1, { to: far(d), color: '#15171a' }); I.patch('trim', (u, v) => { const y = split + .035 * v; return [h.x0 + .02 + 1.44 * u, y, d * (waist(y) - .04)]; }, 1, 1, { to: [0, 1, 0], color: '#2a2d30' }); }
    }
    side(x, b, null, nose > 0 ? null : C.stripe); I.plate('room', [ix, ib, 0, 2.02], null, inner, d, { inside: true, color: LINING, nx: 3 }); tint(a, b, HEAD, TOP, C.top); tint(a, b, LOW, -.05, C.low, -.006);
    O.patch('skin', (u, v) => { const [z, y] = roofed(v * .42); return [a + (b - a) * u, y, d * z]; }, 6, 4, { to: far(d), color: C.top }); O.patch('roof', (u, v) => { const [z, y] = roofed(.42 + v * (PI / 2 - .42)); return [a + (b - a) * u, y, d * z]; }, 6, 7, { to: [0, 99, d * 9], color: '#8d9194' });
    O.patch('skin', (u, v) => { const y = 1.985 + .02 * v; return [a + (b - a) * u, y, d * (waist(y) + .012)]; }, 6, 1, { to: far(d), color: C.rail }); // the rail above the doors
    if (C.lamp) O.drum('dark', [d * BAYS[2], 2.02, d * (waist(2.02) + .03)], .035, .07, 'z', { color: '#1c1e20', sides: 12 });
    for (const x of TRAIN.doors) O.block('dark', x - .62, -.05, Math.min(d * 1.42, d * 1.545), x + .62, .012, Math.max(d * 1.42, d * 1.545), { color: '#a8adb0', step: .7, skip: '-y' });
    // number, dark slit and, by the cab, its own door
    const e = nose || 1; mark(O, 'no' + (nose + 1), [e * 7.55 - d * .2, C.number, d * (waist(C.number) + .008)], [d * .4, 0, 0], [0, .15, d * (waist(C.number + .15) - waist(C.number))], far(d)); if (C.stripe) for (const q of [1, -1]) { if (C.vents && q !== nose) O.plate('skin', [q * 8.02 - .11, q * 8.02 + .11, .06, .3], null, y => waist(y) + .004, d, { color: '#3a3c3d' }); } else if (nose !== 1) O.plate('skin', [-7.9 * (nose || 1) - .07 * 1, -7.9 * (nose || 1) + .07, 1.0, 1.62], null, y => waist(y) + .004, d, { color: '#15181a' });
    if (nose && C.arms) { // a dark panel with the city's arms beside the cab, a thin line below it
      const c = nose * 7.57, { y0, line } = C.mask, y1 = C.stripe.y1, sign = (a, b, up, color) => O.plate('skin', [c - .38, c + .38, a, b], null, y => waist(y) + up, d, { color }); sign(y0 - .035, y0, .004, line); sign(y0, y1, .004, C.stripe.color); mark(O, 'arms', [c - d * .2, 1.2, d * (waist(1.2) + .012)], [d * .4, 0, 0], [0, .4, d * (waist(1.6) - waist(1.2))], far(d));
    } else if (nose) { if (C.stripe) O.patch('skin', (u, v) => { const { y0, y1 } = C.stripe, y = y0 + (y1 - y0) * v; return [nose * (7.05 + .17 * v * u), y, d * (waist(y) + .003)]; }, 1, 1, { to: far(d), color: C.stripe.color }); const c = nose * 7.52, q = { x0: c - .27, x1: c + .27, y0: .02, y1: 1.7, r: .06 }, A = rounded(q), B = rounded(q, .018); O.web('skin', A.map(([u, y]) => [u, y, d * (waist(y) + .003)]), B.map(([u, y]) => [u, y, d * (waist(y) + .003)]), 1, { to: far(d), color: '#5a5f63' }); O.plate('skin', [c - .15, c + .15, .8, 1.55], null, y => waist(y) + .005, d, { color: '#14181b' }); for (const s of [-1, 1]) bar(O, [[c + s * .34, .3, d * (waist(.3) - .01)], [c + s * .34, .34, d * (W + .035)], [c + s * .34, 1.3, d * (W + .025)], [c + s * .34, 1.34, d * (waist(1.34) - .01)]], .014); if (!C.stripe) O.plate('skin', [Math.min(nose * (BODY - .13), nose * BODY), Math.max(nose * (BODY - .13), nose * BODY), LOW + .3, HEAD], null, y => waist(y) + .002, d, { color: C.nose }); }
    // ---- above the doors inside: screens on the slope, light beside it
    const slope = [[inner(2.02), 2.02], [1.14, 2.25]], cove = (key, p, q, x0, x1, o) => I.patch(key, (u, v) => [x0 + (x1 - x0) * u, p[1] + (q[1] - p[1]) * v, d * (p[0] + (q[0] - p[0]) * v)], Math.max(1, Math.round((x1 - x0) / 1.2)), 1, { to: [0, 1.2, 0], ...o });
    cove('room', slope[0], slope[1], ia, ib, { color: LINING }); cove('glow', [1.14, 2.25], [1.0, 2.285], ia, ib, { color: '#fff', glow: 2.3 }); cove('room', [1.0, 2.285], [.94, 2.31], ia, ib, { color: '#c9cccd' });
    for (const x of TRAIN.doors) { const p = t => [slope[0][0] + (slope[1][0] - slope[0][0]) * t - .008, slope[0][1] + (slope[1][1] - slope[0][1]) * t - .006], odd = TRAIN.doors.indexOf(x) & 1, w = 1.16, [A, B] = [p(.12), p(.9)]; if (C.header) cove('trim', p(.02).map(v => v + .003), p(.98).map(v => v + .003), x - .98, x + .98, { color: C.header }); cove('trim', p(.07), p(.95), x - w / 2 - .025, x + w / 2 + .025, { color: '#101214' }); I.sheet('screen', [x + d * w / 2, A[1] - .002, d * (A[0] - .003)], [-d * w, 0, 0], [0, B[1] - A[1], d * (B[0] - A[0])], { to: [x, 1, 0], uv: [0, odd ? 0 : .5, 1, odd ? .5 : 1], glow: 1.15, step: 9 }); mark(I, 'exit', [x + .8 + d * .12, A[1], d * (A[0] - .003)], [-d * .24, 0, 0], [0, B[1] - A[1], d * (B[0] - A[0])], [x, 1, 0]); }
    // pillars beside the doors with what one may need, and a handle on each
    for (const x of TRAIN.doors) for (const s of [-1, 1]) { const u = x + s * .78, w = .13, z = inner(1) - .075; if (Math.abs(u) > Math.abs(s > 0 ? ib : ia) - .1) continue; I.patch('room', (p, q) => { const t = p * 2 - 1, y = 2.02 * q, f = Math.min(1, (1 - Math.abs(t)) * 5); return [u + t * w * 1.12, y, d * (inner(y) + .004 - .078 * Math.sin(f * PI / 2))]; }, 12, 5, { to: [u, 1, 0], color: '#f2f3f3' }); I.block('trim', u - w * .96, 0, Math.min(d * (z - .006), d * inner(0)), u + w * .96, .12, Math.max(d * (z - .006), d * inner(0)), { color: '#5d6973', step: .6, skip: '-y' });
      bar(I, [[x + s * .69, .68, d * (z + .01)], [x + s * .69, .7, d * (z - .05)], [x + s * .69, 1.5, d * (z - .05)], [x + s * .69, 1.52, d * (z + .01)]], .014); if (s > 0) onWall(I, 'alarm', d, u + .03, 1.0, .13, .29, z - .006); else onWall(I, 'open', d, u - .03, 1.35, .13, .165, z - .006); }
    // ---- seats, the place for wheelchairs beside the cab, the one for bicycles in the middle of the train
    for (const x of BAYS) {
      const free = nose && x === nose * 4.3 && d < 0 || !nose && x === 0 && d < 0; if (!free) { bench(I, x, d, !nose && x === 0 || nose && x === 0 && d > 0); bar(I, [[x - 1.2, 2.3, d * .8], [x - 1.2, 1.98, d * .8], [x - 1.12, 1.92, d * .8], [x + 1.12, 1.92, d * .8], [x + 1.2, 1.98, d * .8], [x + 1.2, 2.3, d * .8]], .016); if (!nose && x === 0) onWall(I, 'kept', d, x, 1.6, .9, .13, waist(1.65) - .045); continue; }
      const w = nose ? 1.1 : 1.25; I.sheet('marks', [x - w / 2, .004, d * .5], [w, 0, 0], [0, 0, d * .86], { to: [x, 9, 0], uv: atlas().at[nose ? 'floorChair' : 'floorBike'], step: .5 }); bar(I, [[x - 1, .82, d * 1.42], [x - 1, .82, d * 1.33], [x + 1, .82, d * 1.33], [x + 1, .82, d * 1.42]], .016);
    }
    if (!C.ends) onWall(I, 'watch', d, nose === 1 ? 7.0 - 14.6 : 7.62, 1.4, .13, .22, inner(1.5) - .004);
  }
  // ---- roof, floor, ceiling
  if (nose) O.block('dark', -2.4, 2.72, -.72, 2.4, 2.92, .72, { color: '#5f6468', step: 1, skip: '-y' }); else pantograph(O); for (const x of [-5.2, 5.2]) O.block('dark', x - .9, 2.7, -.55, x + .9, 2.86, .55, { color: '#6d7276', step: 1, skip: '-y' }); O.sheet('dark', [a, LOW, -waist(LOW)], [b - a, 0, 0], [0, 0, 2 * waist(LOW)], { to: [0, -9, 0], color: '#202326', step: 3 });
  I.sheet('floor', [ia, 0, -W + .05], [ib - ia, 0, 0], [0, 0, 2 * W - .1], { to: [0, 9, 0], uv: [ia, 0, ib, 2.9], step: .8 }); I.sweep('room', [[.94, 2.31], [.6, 2.335], [0, 2.345], [-.6, 2.335], [-.94, 2.31]], ia, ib, { to: [0, 1], color: C.ceiling ?? '#e3e5e6', step: 1.4 });
  for (const s of [-1, 1]) for (let x = ia + 1; x < ib - 1.4; x += 2.15) for (let i = 0; i < 4; i++) I.sheet('trim', [x, 2.33 - i * .0015, s * (.42 + i * .045)], [1.5, 0, 0], [0, 0, s * .024], { to: [x, 0, 0], color: '#3b4044', step: 2 }); for (const x of BAYS) I.block('trim', x - .1, 2.27, -.06, x + .1, 2.34, .06, { color: '#25282b', skip: '+y' });
  for (const x of POLES) if (!(nose && x === nose * 6.45)) { if (C.pole) for (const s of [-1, 1]) bar(I, PARTED[C.pole].map(([u, y]) => [x, y, s * u]), .017); else bar(I, [[x, .03, 0], [x, 2.34, 0]], .019, { sides: 10 }); I.drum('steel', [x, .02, 0], .075, .04, 'y', { sides: 14, color: STEEL }); I.drum('steel', [x, 2.32, 0], .05, .04, 'y', { sides: 12, color: STEEL }); }
  // ---- the ends
  for (const e of [1, -1]) {
    if (e === nose) { cab(O, I, e); continue; } const x = e * PORTAL, out = [e * 1e4, 1, 0], in_ = [0, 1.2, 0];
    for (const d of [1, -1]) {
      I.patch('room', (u, v) => { const y = 2.3 * v; return [x, y, d * (1.18 + (inner(Math.min(y, 2.02)) - 1.18) * u * (y > 2.02 ? .8 : 1))]; }, 2, 4, { to: in_, color: '#dfe2e3' });
      I.patch('room', (u, v) => { const t = u * PI / 2; return [x + e * (.52 - .52 * Math.cos(t)), 2.06 * v, d * (1.2 - .52 * Math.sin(t))]; }, 9, 3, { to: [x + e * .5, 1, 0], color: '#b7bdc1' }); I.patch('trim', (u, v) => { const t = u * PI / 2; return [x + e * (.525 - .535 * Math.cos(t)), 1.93 + .12 * v, d * (1.2 - .535 * Math.sin(t))]; }, 9, 1, { to: [x + e * .5, 1, 0], color: '#7f8a93' });
      bar(I, [[x + .01 * e, .72, d * 1.26], [x - .06 * e, .74, d * 1.26], [x - .06 * e, 1.55, d * 1.26], [x + .01 * e, 1.57, d * 1.26]], .015); O.patch('bellows', (u, v) => { const y = LOW + .1 + (TOP - LOW - .1) * v; return [e * (END + .25 * u), y, d * (waist(y) - .09)]; }, 1, 6, { to: far(d), color: '#4b4f53', uv: (u, v) => [u, v] });
      O.patch('bellows', (u, v) => { const [z, y] = roofed(v * PI / 2); return [e * (END + .25 * u), y - .08, d * z * .94]; }, 1, 6, { to: [0, 99, d * 99], color: '#4b4f53', uv: (u, v) => [u, v] });
    }
    I.sheet('room', [x, 2.06, -1.25], [0, 0, 2.5], [0, .29, 0], { to: in_, color: '#eef0f0', step: 1 }); I.sheet('room', [x, 2.06, -1.2], [e * .5, 0, 0], [0, 0, 2.4], { to: [x, 0, 0], color: '#9aa1a6' }); mark(I, 'go', [x - e * .006, 2.13, e * .38], [0, 0, e * .24], [0, .12, 0], in_, 1.1); mark(I, 'eye', [x - e * .006, 2.13, -e * .66], [0, 0, e * .16], [0, .12, 0], in_);
    I.sheet('ribs', [x, .012, -1.05], [e * .5, 0, 0], [0, 0, 2.1], { to: [x, 9, 0], uv: [0, 0, 1, 14], color: '#9da2a5' }); I.sheet('trim', [x - e * .06, .008, -1.2], [e * .06, 0, 0], [0, 0, 2.4], { to: [x, 9, 0], color: '#c5c9cb' });
    for (const d of [1, -1]) O.patch('skin', (u, v) => { const y = LOW + (TOP - LOW) * v; return [e * END, y, d * (.72 + (waist(y) - .72) * u)]; }, 2, 6, { to: out, color: '#8d9194' }); O.patch('skin', (u, v) => { const [z, y] = roofed(PI / 2 * v); return [e * END, Math.max(2.1, y), (2 * u - 1) * z]; }, 6, 6, { to: out, color: '#8d9194' });
  }
  under(O); const L = [1, -1].map(s => { const D = new Kit().under(lamps, base), E = new Kit().under(I.lamps, .3); for (const x of TRAIN.doors) leaf(D, E, D, x, s, 1, nose && x === nose * 6.45); return shapes(D, E); });
  for (const s of [1, -1]) for (const x of TRAIN.doors) leaf(O, I, G, x, s, -1, nose && x === nose * 6.45); return { body: shapes(O, I, G), leaves: L };
}
/** The cab: a rounded nose with the black mask, its lamps, the wall behind. */
function cab(O, I, e) {
  const ring = []; for (let i = 0; i <= 8; i++) { const y = LOW + (TOP - LOW) * i / 8; ring.push([waist(y), y]); } for (let i = 1; i <= 8; i++) ring.push(roofed(PI / 2 * i / 8)); const all = [...ring, ...ring.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; for (let i = 1; i <= 6; i++) all.push([waist(LOW) * (i / 3 - 1), LOW]); const n = all.length - 1, mid = [0, 1.1];
  const lean = (z, y) => BODY + .6 - .1 * (z / 1.5) ** 2 - (y > .95 ? .2 * ((y - .95) / 1.8) ** 1.5 : .1 * ((.95 - y) / 1.3) ** 2), R = .34; // how far the front reaches
  const at = (u, v) => { const t = u * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, [z, y] = [0, 1].map(k => mid[k] + ((all[i][k] + (all[i + 1][k] - all[i][k]) * f) - mid[k]) * v), o = Math.max(0, (v - .72) / .28), full = lean(z, y); return [e * (BODY + (full - BODY) * Math.sqrt(Math.max(0, 1 - o ** 2.4))), y, z]; };
  O.patch('front', at, 52, 18, { to: [e * 1e4, 1, 0], uv: (u, v, p) => [.5 - e * p[2] / MASK[0], (p[1] - MASK[1]) / MASK[0]] });
  const on = (z, y, off = .012) => { let v = 1, best = 1e9, U = 0; for (let i = 0; i < 260; i++) { const a = at(i / 259, 1), da = Math.atan2(a[1] - mid[1], a[2]), dp = Math.atan2(y - mid[1], z), q = Math.abs(Math.atan2(Math.sin(da - dp), Math.cos(da - dp))); if (q < best) { best = q; U = i / 259; v = Math.hypot(z, y - mid[1]) / Math.hypot(a[2], a[1] - mid[1]); } } const p = at(U, Math.min(1, v)); return [p[0] + e * off, y, z]; };
  const strip = (pts, w) => { const L = pts.map(([z, y]) => on(z, y)); O.tube('lamps', L, w, { sides: 6, glow: 1 }); };
  if (C.front === 'screen') for (const s of [1, -1]) {
    for (const [z, y, r] of C.lamps) { const p = on(s * z, y, .004); O.drum('dark', p, r * 1.25, .05, 'x', { sides: 18, color: '#6b6f72', hub: '#2a2d30' }); O.drum('lamps', [p[0] + e * .02, p[1], p[2]], r, .03, 'x', { sides: 18 }); }
    if (C.driver) { const x = e * (BODY + .12), z = s * (W + .1); bar(O, [[e * (BODY - .02), 1.86, s * (W - .1)], [x, 1.86, z], [x, 1.74, z]], .016); O.block('dark', x - .05, 1.3, z - .07, x + .05, 1.76, z + .07, { color: C.side, step: .6 }); }
  } else for (const s of [1, -1]) { strip([[s * .62, 2.42], [s * .8, 2.41], [s * .98, 2.385], [s * 1.08, 2.34]], .028); strip([[s * 1.2, .98], [s * 1.2, .82], [s * 1.16, .6], [s * 1.09, .38], [s * 1.02, .2]], .026); }
  for (const s of [1, -1]) { // the two feet beside the coupler, with their combs
    const x = q => e * (BODY + q), box = [[-.02, -.2, .72, 1.44], [.5, -.24, .86, 1.36], [.62, -.42, .9, 1.3], [.5, -.68, .92, 1.28], [-.02, -.72, .74, 1.42]]; O.patch('dark', (u, v) => { const t = v * 4, i = Math.min(3, Math.floor(t)), f = t - i, q = box[i].map((k, j) => k + (box[i + 1][j] - k) * f); return [x(q[0]), q[1], s * (q[2] + (q[3] - q[2]) * u)]; }, 2, 12, { to: [e * 1e4, -.3, s], color: '#343a41' });
    for (const k of [2, 3]) O.patch('dark', (u, v) => { const t = u * 4, i = Math.min(3, Math.floor(t)), f = t - i, q = box[i].map((c, j) => c + (box[i + 1][j] - c) * f); return [x((q[0] + .02) * v - .02), -.46 + (q[1] + .46) * 1, s * (q[k])]; }, 8, 2, { to: [x(.2), -.4, k === 3 ? s * 9 : 0], color: '#2c3137' });
    for (let i = 0; i < 4; i++) O.block('dark', Math.min(x(.52), x(.6)), -.4 - i * .06, Math.min(s * .95, s * 1.27), Math.max(x(.52), x(.6 - i * .02)), -.375 - i * .06, Math.max(s * .95, s * 1.27), { color: '#6a7178' });
  }
  O.sheet('dark', [e * (BODY + .3), LOW + .02, -.9], [0, 0, 1.8], [0, -.3, 0], { to: [e * 1e4, 0, 0], color: '#1d2023' }); O.block('dark', Math.min(e * (BODY + .2), e * (BODY + .72)), -.62, -.09, Math.max(e * (BODY + .2), e * (BODY + .72)), -.46, .09, { color: '#565c60' }); O.block('dark', Math.min(e * (BODY + .68), e * (BODY + .9)), -.72, -.19, Math.max(e * (BODY + .68), e * (BODY + .9)), -.36, .17, { color: '#7b8286' }); O.drum('dark', [e * (BODY + .92), -.54, .05], .085, .07, 'x', { color: '#9aa1a5', hub: '#50565a' }); O.drum('dark', [e * (BODY + .9), -.54, -.12], .035, .08, 'x', { color: '#3c4246' });
  for (const s of [1, -1]) O.tube('dark', [[e * (BODY + .4), -.4, s * .3], [e * (BODY + .58), -.62, s * .28], [e * (BODY + .72), -.66, s * .2]], .016, { color: '#17191b' }); O.tube('dark', [[e * (BODY + .9), -.68, .02], [e * (BODY + 1.02), -.8, .06]], .016, { color: '#d8301f' });
  const x = e * CAB; I.sheet('room', [x, 0, -inner(1)], [0, 0, 2 * inner(1)], [0, 2.34, 0], { to: [0, 1, 0], color: '#e6e8e9', step: .6 }); for (const z of [-.42, .42]) I.block('trim', x - .008, 0, z - .01, x + .008, 2.02, z + .01, { color: '#a7adb1', skip: '-y' }); I.block('trim', x - .008, 2.0, -.42, x + .008, 2.02, .42, { color: '#a7adb1' }); I.sheet('trim', [x - e * .007, 0, -.41], [0, 0, .82], [0, .2, 0], { to: [0, 1, 0], color: '#6e757a' }); I.block('steel', x - .03, 1.0, e * .34 - .02, x + .03, 1.12, e * .34 + .02, { color: STEEL }); bar(I, [[x, .75, -e * .62], [x - e * .06, .77, -e * .62], [x - e * .06, 1.55, -e * .62], [x, 1.57, -e * .62]], .015); mark(I, 'no1', [x - e * .006, 1.78, e * .71], [0, 0, e * .34], [0, .13, 0], [0, 1, 0]); mark(I, 'care', [x - e * .006, 1.72, -e * .74], [0, 0, e * .24], [0, .15, 0], [0, 1, 0]);
}
/** What takes the current from the rail above the track. */
function pantograph(K) {
  const o = { color: '#8a3a34' }; K.block('dark', -.9, 2.74, -.5, .9, 2.82, .5, { color: '#4b4f52', skip: '-y' }); for (const s of [1, -1]) { K.tube('dark', [[-.7, 2.84, s * .42], [.62, 3.1, s * .3]], .022, o); K.tube('dark', [[.62, 3.1, s * .3], [-.1, WIRE - .05, s * .34]], .018, o); K.tube('dark', [[-.72, 2.74, s * .42], [-.72, 2.88, s * .42]], .05, { color: '#d9d4c6' }); }
  K.tube('dark', [[.62, 3.1, -.34], [.62, 3.1, .34]], .024, o); for (const x of [-.24, .04]) K.tube('dark', [[x, WIRE - .16, -.72], [x, WIRE - .05, -.56], [x, WIRE - .03, -.4], [x, WIRE - .03, .4], [x, WIRE - .05, .56], [x, WIRE - .16, .72]], .024, { color: '#53575a' });
}
/** Wheels, frames and boxes below, seen from across the tracks. */
function under(K) {
  for (const c of [-5.5, 5.5]) {
    for (const u of [-1.05, 1.05]) { K.tube('dark', [[c + u, RAIL + .43, -.8], [c + u, RAIL + .43, .8]], .07, { color: '#4a4744' }); for (const s of [1, -1]) { K.drum('dark', [c + u, RAIL + .43, s * .83], .43, .12, 'z', { sides: 22, color: '#7a7672', hub: '#4c4844' }); K.drum('dark', [c + u, RAIL + .43, s * .77], .46, .03, 'z', { sides: 22, color: '#59554f' }); K.drum('dark', [c + u, RAIL + .43, s * .91], .17, .06, 'z', { sides: 12, color: '#6d6a65', hub: '#85817a' }); K.block('dark', c + u - .16, RAIL + .32, Math.min(s * .96, s * 1.14), c + u + .16, RAIL + .58, Math.max(s * .96, s * 1.14), { color: '#5a5d5f' }); for (const k of [-.24, .24]) K.drum('dark', [c + u + k, RAIL + .52, s * 1.04], .06, .2, 'y', { sides: 9, color: '#34373a' }); } }
    for (const s of [1, -1]) { const z0 = Math.min(s * .98, s * 1.12), z1 = Math.max(s * .98, s * 1.12); K.block('dark', c - 1.35, RAIL + .58, z0, c + 1.35, RAIL + .7, z1, { color: '#4d5052' }); K.block('dark', c - .62, RAIL + .4, z0, c + .62, RAIL + .6, z1, { color: '#565a5c' }); for (const k of [-.2, .2]) K.drum('dark', [c + k, RAIL + .68, s * 1.05], .11, .16, 'y', { sides: 12, color: '#2e3134' }); K.tube('dark', [[c - .5, RAIL + .36, s * 1.16], [c + .5, RAIL + .36, s * 1.16]], .02, { color: '#8a8d8f' }); }
    K.block('dark', c - .55, RAIL + .3, -.75, c + .55, RAIL + .66, .75, { color: '#2b2d2f', skip: '+y' });
  }
  for (const [x0, x1, y] of [[-3.7, -2.1, -.82], [-1.9, -.4, -.72], [-.2, 1.5, -.84], [1.8, 2.6, -.66], [2.8, 3.8, -.8]]) for (const s of [1, -1]) { K.block('dark', x0, y, Math.min(s * .5, s * 1.32), x1, LOW, Math.max(s * .5, s * 1.32), { color: '#3d4144', skip: '+y', step: .9 }); for (let x = x0 + .25; x < x1 - .1; x += .3) K.sheet('dark', [x, y + .06, s * 1.325], [.05, 0, 0], [0, LOW - y - .1, 0], { to: far(s), color: '#25282a' }); }
}
/** What several kits hold, one shape for each paint. */
function shapes(...kits) {
  const all = new Kit(); for (const K of kits) for (const [k, B] of K.by) { const A = all.bin(k), at = A.p.length / 3; for (const c of ['p', 'n', 't', 'c']) for (const v of B[c]) A[c].push(v); for (const i of B.i) A.i.push(i + at); }
  return all.meshes().map(m => [m.material, m.geometry]);
}

/** The floor, one metre of it or, with a second tone across, four. */
function ground({ tone, dark, light, across }) {
  const n = across ? 4 : 1, map = picture(256 * n, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); if (across) { g.fillStyle = across; g.fillRect(0, 0, w / 2, h); } for (let i = 0; i < 1400 * n; i++) { g.fillStyle = hash(i, 3) < .5 ? dark : light; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 2); } }); map.repeat.set(1 / n, 1); return map;
}
let built = null, common = null;
/** All that both trains and every car share. Worked out once for a coat, for the lamps of the first station somebody comes to. */
function stock(coat, lamps, base) {
  if (C !== coat) { // another line's trains: the paint of the last ones goes
    for (const { body, leaves } of built ?? []) for (const [, g] of [...body, ...leaves.flat()]) g.dispose(); for (const m of Object.values(common ?? {})) { m.map?.dispose(); m.dispose(); } face?.dispose(); built = common = marks = face = null; C = coat;
    bendAt([C.window.y0, C.window.y1, C.pane.y0, C.pane.y1, ...(C.stripe ? [C.stripe.y0, C.stripe.y1] : [])]);
  }
  built ??= [-1, 0, 1].map(nose => car(lamps, base, nose)); const same = (more = {}) => basic(more);
  common ??= { glow: basic(), glass: new THREE.MeshBasicMaterial({ color: '#2a363b', transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, envMap: shine(), combine: THREE.AddOperation, reflectivity: .3 }), room: same({ side: THREE.DoubleSide, color: C.room ?? '#ffffff' }), leafIn: same({ side: THREE.DoubleSide }), trim: same({ side: THREE.DoubleSide }), seat: gloss(.05, { side: THREE.DoubleSide }), steel: gloss(.3), marks: basic({ map: atlas().map, side: THREE.DoubleSide }),
    floor: basic({ map: ground(C.floor) }), ribs: basic({ map: picture(8, 64, (g, w, h) => { g.fillStyle = '#c9cdd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#26292c'; g.fillRect(0, 0, w, 26); }) }) };
  return { built, common };
}
/** lamps: how far the rows of tubes hang from the middle of this train, near and far side. */
export function train(line, way, lamps, { base = .16, power = 2.1, high = 2.72 } = {}) {
  const group = new THREE.Group(), half = TRAIN.long / 2, out = lamps.map(c => ({ along: 'x', a: -999, b: 999, y: high, c, power })), { built, common } = stock(coatOf(line.line), out, base), leaves = [], skins = [], own = [];
  const pane = canvas(1536, 512), shown = new THREE.CanvasTexture(pane); shown.colorSpace = THREE.SRGBColorSpace; shown.anisotropy = 4; const screen = basic({ map: shown }), lamp = [new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.3, 3.6) }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .12, .06) })]; own.push(screen, ...lamp);
  for (let i = 0; i < TRAIN.cars; i++) {
    const nose = i ? i === TRAIN.cars - 1 ? 1 : 0 : -1, { body, leaves: L } = built[nose + 1], at = -half + (i + .5) * TRAIN.car; // paint of its own, for the light of the station ends somewhere along the train
    const mat = { ...common, screen, lamps: lamp[nose > 0 ? 0 : 1], skin: gloss(.1, { side: THREE.DoubleSide }), door: gloss(.14), roof: gloss(.05), dark: basic({ side: THREE.DoubleSide }), bellows: basic({ side: THREE.DoubleSide, map: common.ribs.map }), front: gloss(.16, { map: front() }) };
    for (const k of ['skin', 'door', 'roof', 'dark', 'bellows', 'front']) { skins.push({ mat: mat[k], x: at, r: mat[k].envMap ? mat[k].reflectivity : 0 }); own.push(mat[k]); }
    const lay = (list, to) => { for (const [k, g] of list) { const m = new THREE.Mesh(g, mat[k]); if (k === 'glass') m.renderOrder = 2; to.add(m); } }, c = new THREE.Group(); c.position.x = at; lay(body, c); L.forEach((l, k) => { const g = new THREE.Group(); lay(l, g); c.add(g); leaves.push({ g, s: k ? -1 : 1 }); }); group.add(c);
  }
  let was = '';
  /** The screens above the doors: the next stop, and where on the line one is. */
  function show(name, next, changes = []) {
    const key = name + next; if (key === was) return; was = key; const g = pane.getContext('2d'), to = line.ways[way].stops.at(-1)[0]; g.fillStyle = '#dfe6ea'; g.fillRect(0, 0, 1536, 512);
    for (const y of [0, 256]) { g.fillStyle = '#14171a'; g.fillRect(0, y, 190, 256); g.fillStyle = line.color; g.fillRect(34, y + 26, 122, 88); text(g, line.line, 95, y + 73, line.line.length > 2 ? 44 : 60, { align: 'center', color: ink(line.color), weight: 800 }); text(g, METRO.words.direction, 95, y + 152, 27, { align: 'center', weight: 500 }); text(g, short(to), 95, y + 194, 30, { align: 'center', max: 176 }); }
    text(g, next ? METRO.words.next : METRO.words.end, 230, 48, 36, { color: '#33383d', weight: 500 }); text(g, short(next ?? name), 230, 118, 82, { color: '#15181b', max: 900 });
    if (next) { text(g, METRO.words.side, 1500, 48, 34, { align: 'right', color: '#33383d', weight: 500 }); text(g, 'Exit on the right', 1500, 92, 28, { align: 'right', color: '#5d656b', weight: 500 }); }
    if (changes.length) { text(g, METRO.words.changes, 230, 200, 30, { color: '#33383d', weight: 500 }); changes.forEach((l, i) => { g.fillStyle = l.color; g.fillRect(500 + i * 104, 172, 92, 56); text(g, l.line, 546 + i * 104, 202, 38, { align: 'center', color: ink(l.color), weight: 800 }); }); }
    const l = line.ways[way].stops.map(s => s[0]), n = l.indexOf(next ?? name), X = i => 236 + i * 1180 / Math.max(1, l.length - 1), Y = 462, step = 1180 / Math.max(1, l.length - 1); g.fillStyle = '#aab2b8'; g.fillRect(X(0), Y - 6, X(n) - X(0), 12); g.fillStyle = line.color; g.fillRect(X(n), Y - 6, X(l.length - 1) - X(n), 12);
    l.forEach((q, i) => { g.fillStyle = i === n ? '#ffffff' : i < n ? '#aab2b8' : line.color; g.strokeStyle = i < n ? '#aab2b8' : line.color; g.lineWidth = 5; g.beginPath(); g.arc(X(i), Y, i === n ? 13 : 8, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(X(i) + 5, Y - 22); g.rotate(-PI / 3.4); text(g, short(q), 0, 0, Math.min(30, step * .72), { color: i < n ? '#8a9298' : '#15181b', weight: i === n ? 800 : 500, max: 200 }); g.restore(); }); shown.needsUpdate = true;
  }
  show(line.ways[way].stops[0][0], line.ways[way].stops[1]?.[0]);
  // ---- who travels: on the seats, or on their feet by the doors nobody uses and at the ends of the cars
  const aboard = []; for (let i = 0; i < TRAIN.cars; i++) { const h = (...n) => hash(i * 31 + way * 7 + n[0] * 5.3, (n[1] ?? 0) * 3.1 + 11, (n[2] ?? 0) + 1), mid = -half + (i + .5) * TRAIN.car, nose = i ? i === TRAIN.cars - 1 ? 1 : 0 : -1;
    for (const x of BAYS) for (const d of [1, -1]) if (!(d < 0 && x === (nose ? nose * 4.3 : 0))) for (let k = 0; k < 4; k++) if (h(x, d, k) < .46) aboard.push({ x: mid + x + (k - 1.5) * SEAT, z: d * 1.185, yaw: d > 0 ? 0 : PI, sits: true, seed: h(x, d, k + 9) });
    for (const [k, x, z, yaw] of [[1, -6.6, -1.0, PI], [2, -2.0, -1.0, PI], [3, 2.35, -1.0, PI], [4, 6.3, -1.0, PI], [5, 7.55, .98, 0], [6, -7.55, .98, 0]]) if (h(k, 40) < .42 && !(nose && x * nose > 7)) aboard.push({ x: mid + x, z, yaw: yaw + (h(k, 41) - .5) * .7, reads: h(k, 42) < .6, seed: h(k, 43) }); }
  return {
    group, aboard, show, dispose() { for (const m of own) m.dispose(); shown.dispose(); }, // the shapes stay for the next line's trains
    /** at: x of its middle; open: how far the doors are; lit(x): how much of the station's light falls on a car there. The leaves step out before they slide past the side. */
    set(at, open, lit) { group.position.x = at; for (const { g, s } of leaves) { const k = Math.min(1, open / .12); g.position.z = .055 * k; g.position.x = s * Math.max(0, (open - .08) / .92) * (TRAIN.door / 2 - .03); } const c = Math.cos(group.rotation.y); for (const { mat, x, r } of skins) { const k = lit(c * x + at); mat.color.setScalar(k); if (r) mat.reflectivity = r * k; } }
  };
}
