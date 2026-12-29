/* What stands in the halls and on the platforms: gates, ticket machines, the control booth, columns, escalators, benches, bins. Shapes
   and colors after photographs of Urgell from 2024 to 2026 (trenscat.com, looked at and not copied; PHOTOS.md). */
import { METRO } from '#city/facts';
import { hash } from '../shared/util.js';
import { picture, text } from './signs.js';
import { cellOf } from '../shared/numbers.js';
const PI = Math.PI, STEEL = '#9aa0a3', WHITE = '#c4c7c5', far = (x, y, z) => [x * 1e4, y * 1e4, z * 1e4], lo = Math.min, hi = Math.max;
let sheet = null;
/** Faces and signs that are the same at every station, on one sheet: [left, bottom, right, top] of each. */
export function faces() {
  if (sheet) return sheet; const at = {}, W = 2048, H = 1024, box = (k, x, y, w, h) => { at[k] = cellOf(W, H, x, y, w, h); };
  const map = picture(W, H, g => {
    const rect = (c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, card = (k, c, x, y, w, h) => { rect(c, x, y, w, h); box(k, x, y, w, h); }, label = (t, x, y, px, o = {}) => text(g, t, x, y, px, { align: 'center', ...o });
    // ticket machine: the upright part, the console, the front below
    card('machine', '#d9d3c4', 0, 0, 400, 330); rect('#1b2023', 24, 60, 190, 150, 8); rect('#2f8f94', 34, 70, 170, 130); g.fillStyle = '#d8f3ef'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(44 + j * 82, 84 + i * 38, 70, 28); label(METRO.words.buy, 119, 38, 21, { color: '#2a2d2f' });
    rect('#23272a', 240, 60, 130, 90, 6); rect('#4fd06b', 254, 74, 40, 10); rect('#0b0d0e', 254, 100, 100, 12, 6); rect('#8f9598', 240, 164, 130, 60, 6); g.fillStyle = '#202426'; for (let i = 0; i < 12; i++) g.fillRect(252 + i % 4 * 28, 172 + (i >> 2) * 17, 20, 12); rect('#f2f2ee', 24, 226, 200, 84); g.fillStyle = '#c8252b'; g.fillRect(24, 226, 200, 18); g.fillStyle = '#6a6f72'; for (let i = 0; i < 5; i++) g.fillRect(34, 254 + i * 10, 150 - 20 * (i % 3), 4); rect('#23272a', 250, 240, 110, 60, 6); rect('#0a0b0c', 262, 256, 86, 30, 4);
    card('front', '#d9d3c4', 0, 340, 400, 330); g.strokeStyle = '#9d988b'; g.lineWidth = 4; g.strokeRect(20, 20 + 340, 360, 290); rect('#2a2e31', 120, 380, 160, 70, 8); rect('#0c0d0e', 132, 392, 136, 44, 6); g.fillStyle = '#8b867a'; for (let i = 0; i < 6; i++) g.fillRect(140, 560 + i * 12, 120, 5); g.beginPath(); g.arc(345, 500, 9, 0, 7); g.fill();
    // the booth behind its window
    card('booth', '#e8e2d0', 410, 0, 700, 330); const q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, '#fbf6e6'); q.addColorStop(1, '#a9a596'); g.fillStyle = q; g.fillRect(410, 0, 700, 330); rect('#fffdf2', 470, 10, 580, 16); rect('#b9b3a2', 430, 60, 150, 190); g.fillStyle = '#8d8878'; for (let i = 0; i < 4; i++) g.fillRect(430, 100 + i * 44, 150, 5); g.fillStyle = '#c23a33'; g.fillRect(442, 66, 20, 32); g.fillStyle = '#35618c'; g.fillRect(468, 70, 26, 28); g.fillStyle = '#4d7a4a'; g.fillRect(500, 112, 22, 30); g.fillRect(540, 160, 30, 26);
    rect('#20252a', 900, 80, 160, 100, 6); g.fillStyle = '#4d86b0'; for (let i = 0; i < 6; i++) g.fillRect(908 + i % 3 * 50, 88 + (i / 3 | 0) * 46, 44, 38); rect('#22272b', 640, 190, 120, 80, 6); rect('#3f6f93', 648, 198, 104, 62); g.fillStyle = '#3a2c25'; g.beginPath(); g.arc(820, 130, 27, 0, 7); g.fill(); g.fillStyle = '#c99c7f'; g.beginPath(); g.arc(820, 140, 21, 0, 7); g.fill(); rect('#39485a', 772, 166, 96, 120, 26); rect('#c8252b', 814, 172, 10, 60); rect('#6f6a5e', 410, 262, 700, 68);
    // a machine for drinks
    card('drinks', '#8e1419', 1120, 0, 260, 520); rect('#fdf6e3', 1138, 90, 176, 300, 6); for (let r = 0; r < 6; r++) { for (let c = 0; c < 7; c++) { g.fillStyle = ['#c8252b', '#e9a11c', '#2f7d4a', '#2d5d9e', '#d8d8d2', '#7a3d22'][Math.floor(hash(r, c >> 1, 5) * 6)]; g.beginPath(); g.roundRect(1144 + c * 24, 100 + r * 48, 17, 34, 4); g.fill(); } g.fillStyle = '#7c7768'; g.fillRect(1140, 136 + r * 48, 172, 4); } label(METRO.words.snacks, 1250, 46, 28); rect('#1b1d1f', 1326, 120, 40, 150, 4); rect('#79e08c', 1331, 130, 30, 16); g.fillStyle = '#b9bdbf'; for (let i = 0; i < 9; i++) g.fillRect(1331 + i % 3 * 11, 160 + (i / 3 | 0) * 14, 8, 9); rect('#141516', 1150, 420, 160, 60, 6);
    // over the gates
    const pic = (k, x, draw) => { rect('#f4f5f2', x, 540, 100, 100, 6); box(k, x, 540, 100, 100); g.save(); g.translate(x, 540); draw(); g.restore(); };
    pic('go', 1120, () => { g.fillStyle = '#17191b'; g.fillRect(42, 14, 16, 46); g.beginPath(); g.moveTo(24, 54); g.lineTo(76, 54); g.lineTo(50, 84); g.fill(); g.lineWidth = 7; g.strokeStyle = '#17191b'; g.strokeRect(14, 12, 72, 32); g.fillStyle = '#f4f5f2'; g.fillRect(30, 8, 40, 14); }); g.fillStyle = '#101214'; g.fillRect(1230, 540, 100, 100); box('no', 1230, 540, 100, 100); g.fillStyle = '#d3202a'; g.beginPath(); g.arc(1280, 590, 44, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(1250, 581, 60, 18);
    card('reader', '#15181a', 1340, 540, 100, 220); g.strokeStyle = '#4fd06b'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1362, 580 + i * 24); g.lineTo(1390, 560 + i * 24); g.lineTo(1418, 580 + i * 24); g.stroke(); } rect('#2b6fb5', 1356, 660, 68, 74, 34);
    card('hazard', '#17181a', 1400, 0, 640, 60); g.save(); g.beginPath(); g.rect(1400, 0, 640, 60); g.clip(); g.fillStyle = '#e8b400'; for (let i = -1; i < 16; i++) { g.beginPath(); g.moveTo(1400 + i * 42, 60); g.lineTo(1421 + i * 42, 60); g.lineTo(1451 + i * 42, 0); g.lineTo(1430 + i * 42, 0); g.fill(); } g.restore();
    card('tiquets', '#131517', 1400, 70, 520, 100); rect('#f4f5f2', 1414, 86, 68, 68, 6); label('↓', 1448, 122, 60, { color: '#17191b' }); g.fillStyle = '#f2c500'; g.beginPath(); g.arc(1540, 120, 34, 0, 7); g.fill(); label('i', 1540, 123, 50, { color: '#17191b', weight: 800 }); label(METRO.words.machines, 1740, 123, 58); card('info', '#131517', 1400, 180, 520, 100); label(METRO.words.control, 1660, 233, 52);
    card('keep', '#f0c808', 1450, 300, 90, 130); g.fillStyle = '#222'; g.beginPath(); g.moveTo(1495, 316); g.lineTo(1528, 372); g.lineTo(1462, 372); g.fill(); g.fillRect(1462, 384, 66, 6); g.fillRect(1462, 398, 50, 6); g.fillRect(1462, 412, 60, 6);
    card('vent', '#6d7173', 1560, 300, 200, 120); g.fillStyle = '#1f2224'; for (let i = 0; i < 9; i++) g.fillRect(1568, 308 + i * 12, 184, 6);
    card('sill', '#17181a', 1450, 700, 520, 80); g.fillStyle = '#d3202a'; g.beginPath(); g.ellipse(1710, 740, 60, 32, -.15, 0, 7); g.fill(); label('Metro', 1710, 742, 32);
  }, { repeat: false });
  return sheet = { map, at };
}
/** A round column with a dark foot. */
export function column(K, M, x, y0, y1, z, r, color) { K.tube(M.plain, [[x, y0, z], [x, (y0 * 3 + y1) / 4, z], [x, (y0 + y1) / 2, z], [x, y1, z]], r, { sides: 22, color }); K.tube(M.plain, [[x, y0, z], [x, y0 + .1, z]], r + .012, { sides: 22, color: '#2c2f31' }); }
/** One post of the gates: a turnstile's cabinet, or the long white panel of a swinging gate. e: which way the street lies. */
export function post(K, M, b, wing, y, e) {
  const { x0, x1, z0, z1 } = b, F = faces().at, z = (z0 + z1) / 2;
  if (wing) { K.block(M.plain, x0, y + .05, z - .055, x1, y + 1.0, z + .055, { color: WHITE, skip: '-y+y', step: .5 }); K.patch(M.plain, (u, v) => [x0 + (x1 - x0) * u, y + 1 + .035 * Math.sin(PI * v), z + .055 * Math.cos(PI * v)], 2, 6, { to: [x0, 99, z], color: '#d6d8d6' }); for (const x of [x0, x1]) K.patch(M.plain, (u, v) => { const t = PI * u; return [x, y + 1 + .035 * Math.sin(t) * v, z + .055 * Math.cos(t) * (v * .999 + .001)]; }, 8, 1, { to: [x + (x === x0 ? -9 : 9), y, z], color: WHITE }); for (const x of [x0 + .1, x1 - .1]) K.block(M.plain, x - .05, y, z - .03, x + .05, y + .05, z + .03, { color: '#4d5254', skip: '-y+y' }); for (const s of [-1, 1]) K.sheet(M.plain, [x0 + .02, y + .93, z + s * .0565], [x1 - x0 - .04, 0, 0], [0, .008, 0], { to: [x0, y, z + s * 9], color: '#8e9291' }); return; }
  const a = x0 + .1, c = x1 - .1; for (const [p, q] of [[a, a + .42], [c - .42, c]]) { K.block(M.plain, p, y + .16, z0, q, y + .66, z1, { color: WHITE, skip: '-y+y', step: .4 }); K.block(M.plain, p - .012, y, z0 - .012, q + .012, y + .16, z1 + .012, { color: '#4a5963', skip: '-y' }); }
  K.block(M.plain, a, y + .66, z0, c, y + .98, z1, { color: WHITE, skip: '+y', step: .4 }); K.block(M.plain, a - .02, y + .98, z0 - .012, c + .02, y + 1.0, z1 + .012, { color: STEEL });
  const p = e > 0 ? c - .4 : a, w = .4; K.patch(M.plain, (u, v) => [p + w * u, y + 1.0 + .075 * (e > 0 ? u : 1 - u), z0 + .03 + (z1 - z0 - .06) * v], 1, 1, { to: [p, 99, z], color: '#23282b' }); K.block(M.plain, p + (e > 0 ? w - .01 : 0), y + 1.0, z0 + .03, p + (e > 0 ? w : .01), y + 1.075, z1 - .03, { color: '#23282b', skip: '-y' });
  K.sheet(M.faces, [p + (e > 0 ? w - .03 : .03), y + 1.078 - .0056, z + e * .09], [0, 0, -e * .18], [-e * .3, -.056, 0], { to: [p, 99, z], uv: F.reader, glow: 1 });
}
/** Three machines for tickets against the end wall, under their sign. x: the wall, e: the way it faces away from the hall. */
export function machines(K, M, x, y, e) {
  const F = faces().at, X = v => x - e * v, to = [x - e * 9, y + 1, 0];
  for (const z of [-1.1, 0, 1.1]) {
    const w = .98, side = (s, pts, color) => { for (let i = 0; i + 1 < pts.length; i++) K.web(M.plain, [[X(0), pts[i][1], z + s * w / 2], [X(0), pts[i + 1][1], z + s * w / 2]], [[X(pts[i][0]), pts[i][1], z + s * w / 2], [X(pts[i + 1][0]), pts[i + 1][1], z + s * w / 2]], 1, { to: [x, 1, z + s * 9], color }); };
    const body = [[.72, y], [.72, y + .78], [.66, y + .86], [.45, y + 1.0], [.42, y + 1.55]], hood = [[.42, y + 1.55], [.6, y + 1.58], [.62, y + 1.72], [.55, y + 1.86], [.4, y + 1.95], [0, y + 1.97]]; for (const s of [1, -1]) { side(s, body, '#cbc5b6'); side(s, hood, '#d63c26'); }
    const run = (pts, color, mat = M.plain) => { for (let i = 0; i + 1 < pts.length; i++) K.sheet(mat, [X(pts[i][0]), pts[i][1], z - w / 2], [0, 0, w], [X(pts[i + 1][0]) - X(pts[i][0]), pts[i + 1][1] - pts[i][1], 0], { to: [x - e * 9, y + 9, z], color, step: .5 }); }; run(body.slice(1, 4), '#bdb7a8'); run(hood, '#e2452c');
    const face = (key, d, y0, h, glow) => K.sheet(M.faces, [X(d), y0, z - e * w / 2], [0, 0, e * w], [0, h, 0], { to, uv: F[key], glow, step: .4 }); face('front', .72, y + .08, .7, 0); K.sheet(M.faces, [X(.45), y + 1.0, z - e * w / 2], [0, 0, e * w], [e * .03, .55, 0], { to, uv: F.machine, glow: .95 }); K.sheet(M.plain, [X(.722), y, z - w / 2], [0, 0, w], [0, .1, 0], { to, color: '#3b3f42' });
    K.sheet(M.glow, [X(.44), y + 1.553, z - w / 2 + .1], [0, 0, w - .2], [-e * .12, .004, 0], { to: [x, -9, z], glow: 1 });
  }
  hung(K, M, F.tiquets, X(.35), y + 2.08, 0, 1.9, .3, e);
}
/** A black sign box across the hall, 0.12 deep, read from the side of the gates and hung on two rods when `up` says how high the ceiling is. */
export function hung(K, M, uv, x, y, z, w, h, e, { mat = M.faces, up = 0, both = null } = {}) {
  K.block(M.plain, x - .06, y, z - w / 2 - .03, x + .06, y + h + .03, z + w / 2 + .03, { color: '#141618', step: 1 }); K.sheet(mat, [x - e * .063, y + .015, z - e * w / 2], [0, 0, e * w], [0, h, 0], { to: [x - e * 9, y, z], uv, glow: 1.05 }); if (both) K.sheet(mat, [x + e * .063, y + .015, z + e * w / 2], [0, 0, -e * w], [0, h, 0], { to: [x + e * 9, y, z], uv: both, glow: 1.05 });
  if (up) for (const s of [-1, 1]) K.tube(M.plain, [[x, y + h, z + s * w * .38], [x, up, z + s * w * .38]], .012, { color: '#3d4042', sides: 5 });
}
/** The control booth: a lit window in a black frame, a counter below. */
export function booth(K, M, x, y, z, e) {
  const F = faces().at, X = v => x - e * v, w = 2.7, to = [x - e * 9, y + 1, z]; K.block(M.plain, lo(X(0), X(.32)), y, z - w / 2 - .12, hi(X(0), X(.32)), y + 2.32, z + w / 2 + .12, { color: '#26292c', skip: '-y', step: .8 }); K.sheet(M.faces, [X(.325), y + 1.02, z - e * w / 2], [0, 0, e * w], [0, 1.05, 0], { to, uv: F.booth, glow: 1.15 });
  for (const s of [-1, -.33, .33, 1]) K.block(M.plain, lo(X(.32), X(.36)), y + 1.0, z + s * w / 2 - .025, hi(X(.32), X(.36)), y + 2.09, z + s * w / 2 + .025, { color: STEEL }); K.block(M.plain, lo(X(.3), X(.62)), y + .96, z - w / 2 - .12, hi(X(.3), X(.62)), y + 1.01, z + w / 2 + .12, { color: STEEL, step: .8 }); K.block(M.plain, lo(X(.32), X(.36)), y + 2.07, z - w / 2, hi(X(.32), X(.36)), y + 2.1, z + w / 2, { color: STEEL });
  K.sheet(M.faces, [X(.325), y + .3, z - e * 1.1], [0, 0, e * 2.2], [0, .34, 0], { to, uv: F.sill, glow: .8 }); hung(K, M, F.info, X(.3), y + 2.12, z, 1.3, .25, e);
}
/** A machine for drinks, its back against a side wall. d: which one. */
export function drinks(K, M, x, y, z, d) { const f = z - d * .82; K.block(M.plain, x - .46, y, lo(f, z), x + .46, y + 1.86, hi(f, z), { color: '#8e1419', skip: '-y', step: .6 }); K.sheet(M.faces, [x + d * .45, y + .03, f - d * .004], [-d * .9, 0, 0], [0, 1.8, 0], { to: [x, y + 1, f - d * 9], uv: faces().at.drinks, glow: 1.1 }); }
/** The big map on its two legs. */
export function stand(K, M, x, y, z, uv, e) {
  K.block(M.plain, x - .05, y + .62, z - .66, x + .05, y + 2.02, z + .66, { color: '#17191b', step: .6 }); for (const s of [-1, 1]) { K.block(M.plain, x - .035, y, z + s * .56 - .035, x + .035, y + .62, z + s * .56 + .035, { color: '#1c1e20', skip: '-y' }); K.block(M.plain, x - .14, y, z + s * .56 - .05, x + .14, y + .015, z + s * .56 + .05, { color: '#33373a', skip: '-y' }); K.sheet(M.signs, [x + s * .054, y + .78, z + s * .6], [0, 0, -s * 1.2], [0, 1.16, 0], { to: [x + s * 9, y + 1, z], uv, glow: .95 }); }
}
/** An escalator between two walls of glass: what stands still. The steps are laid by `treads`. x1, x2: foot and head; a: the middle; y(x): the height. */
export function escalator(K, M, x1, x2, z, top) {
  const e = Math.sign(x2 - x1), k = top / Math.abs(x2 - x1), h = x => Math.max(0, Math.min(top, (x - x1) * e * k)), foot = x1 - e * .75, head = x2 + e * .75, soft = x => { let s = 0; for (let i = -3; i <= 3; i++) s += h(x + i * .16); return s / 7; };
  for (const s of [-1, 1]) {
    const q = z + s * .56, xs = []; for (let i = 0; i <= 26; i++) xs.push(foot + (head - foot) * i / 26); const skirt = (z1, to, y0, y1, color, mat = M.plain, glow = 0) => K.web(mat, xs.map(x => [x, soft(x) + y0, z1]), xs.map(x => [x, soft(x) + y1, z1]), 1, { to, color, glow });
    skirt(q - s * .09, [x1, 1, z], -.25, .2, '#7d8386'); skirt(q + s * .05, [x1, 1, z + s * 99], -.3, .2, '#8f9699'); K.web(M.plain, xs.map(x => [x, soft(x) + .2, q - s * .09]), xs.map(x => [x, soft(x) + .2, q + s * .05]), 1, { to: [x1, 99, z], color: '#a9afb2' });
    skirt(q, [x1, 1, z], .2, .86, '#ffffff', M.pane, .5); K.web(M.glow, xs.map(x => [x, soft(x) + .835, q - s * .03]), xs.map(x => [x, soft(x) + .85, q - s * .02]), 1, { to: [x1, 0, z], glow: .7 }); // the lit edge under the handrail
const arc = (cx, cy, way) => { const l = []; for (let i = 0; i <= 8; i++) { const t = -PI / 2 + PI * i / 8; l.push([cx - e * way * .33 * Math.cos(t), cy + .33 * Math.sin(t), q]); } return l; }, belt = [...arc(foot + e * .3, .55, 1), ...xs.slice(2, -2).map(x => [x, soft(x) + .88, q]), ...arc(head - e * .3, top + .55, -1).reverse()]; K.tube(M.plain, belt, .036, { sides: 8, color: '#1b1d1f' });
  }
  for (const [x, y] of [[x1, 0], [x2, top]]) { K.sheet(M.plain, [x - .5, y + .004, z - .47], [1, 0, 0], [0, 0, .94], { to: [x, 99, z], color: '#8b9194', step: .4 }); K.sheet(M.plain, [x + (y ? -e * .06 : 0), y + .006, z - .47], [y ? e * .05 : -e * .05, 0, 0], [0, 0, .94], { to: [x, 99, z], color: '#e8b400' }); }
}
export const PITCH = .2; // the height of an escalator's step
/** Its steps, to be moved on by a step's length again and again. */
export function treads(K, M, x1, x2, z, top) {
  const n = Math.round(top / PITCH), w = (x2 - x1) / n, h = top / n; for (let i = 0; i < n; i++) { const x = x1 + w * i, y = h * i - .012; K.sheet(M.comb, [x, y, z - .46], [w, 0, 0], [0, 0, .92], { to: [x, 99, z], uv: [0, 0, 1, 9] }); K.sheet(M.comb, [x, y - h, z - .46], [0, 0, .92], [0, h, 0], { to: [x - w * 99, y, z], uv: [0, 0, 9, 1], color: '#8a8f92' }); K.sheet(M.plain, [x, y + .002, z - .46], [w * .06, 0, 0], [0, 0, .92], { to: [x, 99, z], color: '#d9ac10' }); }
  return [w, h];
}
/** A long shell of plastic on steel feet along the wall. z: the wall there, d: its side. */
export function bench(K, M, x, z, d, color, long = 2.1) {
  const line = [[.03, .82], [.05, .8], [.075, .62], [.1, .5], [.16, .44], [.3, .415], [.46, .425], [.53, .425], [.555, .405], [.55, .375], [.5, .36]], P = v => { const t = v * (line.length - 1), i = lo(line.length - 2, Math.floor(t)), f = t - i; return [0, 1].map(k => line[i][k] + (line[i + 1][k] - line[i][k]) * f); };
  K.patch(M.plain, (u, v) => { const [o, y] = P(v); return [x + (u - .5) * long, y, z - d * o]; }, 6, 20, { to: [x, 1.5, z - d * 1.5], color }); K.sheet(M.plain, [x - long / 2, .36, z - d * .06], [long, 0, 0], [0, 0, -d * .45], { to: [x, -9, z], color: '#22333f' });
  for (const s of [-1, 1]) { const A = [], B = []; for (let i = 0; i <= 12; i++) { const [o, y] = P(i / 12); A.push([x + s * long / 2, y, z - d * o]); B.push([x + s * long / 2, y > .5 ? y - .02 : .36, z - d * (y > .5 ? hi(0, o - .035) : lo(o, .5))]); } K.web(M.plain, A, B, 1, { to: [x + s * 99, .5, z], color }); }
  for (const s of [-.62, .62]) { K.tube(M.plain, [[x + s, .36, z - d * .42], [x + s, .3, z - d * .3], [x + s, .24, z - d * .02]], .022, { color: STEEL }); K.block(M.plain, x + s - .05, .16, lo(z, z - d * .05), x + s + .05, .4, hi(z, z - d * .05), { color: '#7f8588' }); }
}
/** A hoop with a light plastic bag before its green board. */
export function bin(K, M, x, z, d) {
  const c = z - d * .24; K.tube(M.plain, Array.from({ length: 17 }, (_, i) => [x + .17 * Math.cos(i / 8 * PI), .86, c + .17 * Math.sin(i / 8 * PI)]), .014, { sides: 6, color: STEEL }); K.tube(M.plain, [[x, .86, c + d * .17], [x, .86, z]], .016, { color: STEEL });
  K.patch(M.plain, (u, v) => { const a = u * 2 * PI, r = (.168 - .02 * v) * (1 + .05 * Math.sin(a * 5 + v * 3) * v) * (v > .92 ? 1 - (v - .92) * 7 : 1); return [x + r * Math.cos(a), .87 - .6 * v, c + r * Math.sin(a)]; }, 22, 9, { to: [x, .5, c], away: true, color: '#cfd8d2' });
}
/** A red cabinet with its extinguisher behind glass. */
export function fire(K, M, x, y, z, d, uv) { const f = z - d * .2; K.block(M.plain, x - .2, y, lo(f, z), x + .2, y + .72, hi(f, z), { color: '#c81f1a', step: .4 }); K.sheet(M.signs, [x + d * .17, y + .05, f - d * .003], [-d * .34, 0, 0], [0, .6, 0], { to: [x, 1, f - d * 9], uv }); K.tube(M.plain, [[x - .185, y + .02, f - d * .008], [x - .185, y + .7, f - d * .008]], .008, { color: '#7c1512' }); }

const field = (tone, grout, across, down, wide, high, more) => picture(across, down, (g, w, h) => { g.fillStyle = grout; g.fillRect(0, 0, w, h); for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const v = (hash(i, j, 7) - .5) * 8; g.fillStyle = tone; g.fillRect(i * w / wide + 1.5, j * h / high + 1.5, w / wide - 3, h / high - 3); g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 90})` : `rgba(0,0,0,${-v / 90})`; g.fillRect(i * w / wide + 1.5, j * h / high + 1.5, w / wide - 3, h / high - 3); } more?.(g, w, h); });
/** Wall and floor of the halls. Each with the metres one picture covers. */
export const FIELDS = {
  mosaic: { of: [.8, .8], make: () => field('#e4e2d8', '#8f8c82', 512, 512, 16, 16) }, tiles: { of: [1.2, 1.2], make: () => field('#dfe1df', '#a4a6a4', 512, 512, 4, 8) }, cream: { of: [1.2, 1.2], make: () => field('#dcd3bd', '#9f9784', 512, 512, 6, 6) }, slabs: { of: [2.4, 2.75], make: () => field('#cfd2d1', '#6d7173', 512, 512, 2, 3) },
  rubber: { of: [1.2, 1.2], make: () => picture(512, 512, (g, w, h) => { g.fillStyle = '#6d6e6b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) { g.fillStyle = '#868783'; g.fillRect(i * w / 24 + 3, j * h / 12 + 5, 13, 32); g.fillStyle = '#4f504e'; g.fillRect(i * w / 24 + 3, j * h / 12 + 37, 13, 3); } g.strokeStyle = '#434442'; g.lineWidth = 3; for (let i = 0; i < 2; i++) g.strokeRect(i * 256, 0, 256, 512); }) },
  granite: { of: [1.2, 1.2], make: () => field('#a9a8a3', '#7d7c78', 512, 512, 2, 2, (g, w, h) => { for (let i = 0; i < 9000; i++) { g.fillStyle = hash(i, 5) < .5 ? '#6c6b6840' : '#e2e1dc50'; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 2); } }) },
  slats: { of: [.6, 2.4], make: () => picture(256, 512, (g, w, h) => { g.fillStyle = '#55585a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const q = g.createLinearGradient(i * w / 6, 0, (i + 1) * w / 6, 0); q.addColorStop(0, '#b9bcbd'); q.addColorStop(.5, '#d3d6d6'); q.addColorStop(.86, '#a7aaab'); q.addColorStop(.88, '#1d1f20'); q.addColorStop(1, '#1d1f20'); g.fillStyle = q; g.fillRect(i * w / 6, 0, w / 6, h); } g.fillStyle = '#3c3f41'; g.fillRect(0, 0, w, 3); }) },
  black: { of: [1.2, 1.2], make: () => picture(256, 256, (g, w, h) => { g.fillStyle = '#3a3b3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#232425'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 7, h); g.fillStyle = '#4a4c4d'; for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 8, 0, 2, h); }) }
};
export const comb = () => picture(8, 32, (g, w, h) => { g.fillStyle = '#8f9598'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b6164'; g.fillRect(0, 0, w, 13); });
