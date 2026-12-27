/* Platforms unlike those with a band of color over jointed panels. A station in PLATFORMS picks one with `style`:
   `stone`: one broad vault over both tracks, curved walls of cut stone, a floor of broken slabs, a white board with the name along the wall;
   `glass`: printed glass on the wall, glass doors along the tracks, strips of light across a black ceiling;
   `tube`: a tunnel for each track, dark ribs behind it, colored panels over the platform.
   Each has its surfaces (`skins`), its board with the station's name (`names`) and the drawing; plan.js says what stands along the wall. */
import { WORDS } from '#city/facts';
import { THREE, late, hash } from '../util.js';
import { oneColor } from '../later.js';
import { bench, fire } from './fittings.js';
import { dice, picture, short, text } from './signs.js';
const D = [1, -1], pair = (a, b) => [Math.min(a, b), Math.max(a, b)], speck = (g, w, h, n, tones, seed) => { const roll = dice(seed); for (let i = 0; i < n; i++) { g.fillStyle = tones[Math.floor(roll() * tones.length)]; const s = 1 + 2 * roll(); g.fillRect(roll() * w, roll() * h, s, s); } };
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

// ---- surfaces
/** Courses of travertine, two bays long and twelve courses high, a joint from top to bottom between the bays. */
const courses = tones => picture(1024, 512, (g, w, h) => {
  const n = 12, H = h / n; for (let j = 0; j < n; j++) for (const half of [0, 1]) {
    let x = half * w / 2 - hash(j, half, 11) * 110; while (x < (half + 1) * w / 2) { const l = 90 + 60 * hash(x, j, 12), a = Math.max(half * w / 2, x), b = Math.min((half + 1) * w / 2, x + l); if (b > a) { g.fillStyle = shade(tones[Math.floor(hash(x, j, 13) * tones.length)], .97 + .06 * hash(x, j, 14)); g.fillRect(a, j * H, b - a, H); g.fillStyle = '#5d4f3a50'; g.fillRect(b - 1, j * H, 1, H); } x += l; }
    g.fillStyle = '#5d4f3a58'; g.fillRect(half * w / 2, j * H, w / 2, 1);
  }
  const roll = dice(21); for (let i = 0; i < 700; i++) { g.fillStyle = roll() < .6 ? '#6b5c4422' : '#fff8e426'; g.beginPath(); g.ellipse(roll() * w, roll() * h, 2 + 14 * roll(), 1 + 3 * roll(), (roll() - .5) * .4, 0, 7); g.fill(); } speck(g, w, h, 5200, ['#4a3a2450', '#7a644040', '#fff6e040'], 26);
  const q = g.createLinearGradient(0, h * .7, 0, h); q.addColorStop(0, '#2d241800'); q.addColorStop(1, '#2d241866'); g.fillStyle = q; g.fillRect(0, h * .7, w, h * .3); g.fillStyle = '#3f3321'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2 - 2, 0, 4, h);
});
/** Broken slabs laid like a puzzle, with wide joints. The picture repeats on all sides. */
const broken = (tones, joint) => picture(640, 640, (g, w, h) => {
  const n = 12, S = w / n, at = (i, j) => { const a = (i + n) % n, b = (j + n) % n; return [(i + .03 + .94 * hash(a, b, 31)) * S, (j + .03 + .94 * hash(a, b, 32)) * S, a * n + b]; }, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), T = tones.map(rgb), J = rgb(joint), out = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = Math.floor(x / S), j = Math.floor(y / S); let d1 = 1e9, d2 = 1e9, a = null, b = null;
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) { const p = at(u, v), d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < d1) { d2 = d1; b = a; d1 = d; a = p; } else if (d < d2) { d2 = d; b = p; } }
    const gap = (d2 - d1) / (2 * Math.hypot(a[0] - b[0], a[1] - b[1])), c = gap < 1.3 ? J : T[Math.floor(hash(a[2], 33) * T.length)], k = gap < 1.3 ? 1 : .94 + .1 * hash(a[2], 34) + .02 * Math.sin((x * Math.cos(a[2]) + y * Math.sin(a[2])) * .4) * hash(a[2], 35), o = (y * w + x) * 4;
    for (let q = 0; q < 3; q++) out.data[o + q] = c[q] * k; out.data[o + 3] = 255;
  }
  g.putImageData(out, 0, 0); speck(g, w, h, 1800, ['#4a3a2438', '#fff6e038'], 36);
});
const slab = tone => picture(512, 128, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); speck(g, w, h, 900, ['#00000020', '#ffffff30'], 41); g.fillStyle = '#00000050'; g.fillRect(0, 0, 3, h); });
/** The strip to feel with one's feet: rows of knobs. */
const knobs = tone => picture(128, 128, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = (i + .5) * w / 6, y = (j + .5) * h / 6; g.fillStyle = shade(tone, .72); g.beginPath(); g.arc(x + 1, y + 1.5, 6, 0, 7); g.fill(); g.fillStyle = shade(tone, 1.18); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.fillStyle = '#00000060'; g.fillRect(0, 0, 1, h); });
const lines = tone => picture(128, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = shade(tone, 1.5); g.fillRect(0, 8 + i * 36, w, 9); g.fillStyle = shade(tone, .5); g.fillRect(0, 17 + i * 36, w, 8); } });
const studs = tone => picture(256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = (i + .5) * w / 12, y = (j + .5) * h / 12; g.fillStyle = shade(tone, .55); g.beginPath(); g.arc(x + 1, y + 1.5, 7, 0, 7); g.fill(); g.fillStyle = shade(tone, 1.45); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.fillStyle = shade(tone, .4); g.fillRect(0, 0, 2, h); g.fillRect(0, 0, w, 2); });
const tiles = tone => picture(512, 512, (g, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { g.fillStyle = shade(tone, .95 + .1 * hash(i, j, 51)); g.fillRect(i * 256, j * 128, 256, 128); } speck(g, w, h, 3000, ['#00000018', '#ffffff18'], 52); g.fillStyle = '#00000055'; for (let i = 0; i < 2; i++) g.fillRect(i * 256, 0, 2, h); for (let j = 0; j < 4; j++) g.fillRect(0, j * 128, w, 2); });
const plaster = tone => picture(512, 512, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = hash(i, 61) * w, y = hash(i, 62) * h, r = 40 + 110 * hash(i, 63); for (const u of [-w, 0, w]) for (const v of [-h, 0, h]) { const q = g.createRadialGradient(x + u, y + v, 0, x + u, y + v, r); q.addColorStop(0, i & 1 ? '#0000000a' : '#ffffff0c'); q.addColorStop(1, '#00000000'); g.fillStyle = q; g.fillRect(x + u - r, y + v - r, 2 * r, 2 * r); } } speck(g, w, h, 2500, ['#00000014', '#ffffff18'], 64); });
const ridged = tone => picture(64, 8, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); for (const [t, k] of [[0, .45], [.2, 1.1], [.5, 1.25], [.8, .95], [1, .45]]) q.addColorStop(t, shade(tone, k)); g.fillStyle = q; g.fillRect(0, 0, w, h); });
/** The board along the wall: the station's name now and then, and the way out. Three bays, then it begins again. */
const board = (spec, { ground, ink, px = .74, stripe = null, out = true, caps = false }) => picture(2048, 128, (g, w, h) => {
  g.fillStyle = ground; g.fillRect(0, 0, w, h); const m = w / (3 * spec.at.bay), s = h * px, more = spec.more, name = caps ? short(spec.name).toUpperCase() : short(spec.name), squeeze = m / (h / spec.sign); // so that the letters keep their shape
  g.save(); g.scale(squeeze, 1); const W = w / squeeze; for (const at of caps ? [.17, .5, .83] : [.2]) text(g, name, W * at, h * .54, s, { align: 'center', color: ink, weight: caps ? 700 : 600 }); if (more) text(g, more, W * .2 + g.measureText(name).width * .5 + s * .7, h * .5, s * .84, { color: ink, weight: 400 });
  if (out) { g.fillStyle = '#17181a'; g.fillRect(W * .56, h * .2, h * 2.1, h * .62); text(g, '←', W * .56 + h * .34, h * .52, h * .5, { align: 'center' }); text(g, WORDS.exit, W * .56 + h * 1.28, h * .53, h * .42, { align: 'center' }); } g.restore();
  if (stripe) { g.fillStyle = stripe; g.fillRect(0, h * .84, w, h * .16); }
});
/** Printed glass: three bays of pale panels with how deep one stands, what the ground here holds, and reeds. */
const printed = (spec, { tone, deep, title, when }) => picture(3072, 420, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h); const m = w / (3 * spec.at.bay), reed = (x, y, l, lean, k, c) => { g.strokeStyle = c; g.lineWidth = k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .2, y - l * .6, x + lean, y - l); g.stroke(); };
  const thick = x => x < w * .3 ? 0 : x < w * .72 ? Math.min(1, (x - w * .3) / (w * .1)) : Math.max(0, 1 - (x - w * .72) / (w * .2)); // where they stand close
  for (let i = 0; i < 620; i++) { const x = w * (.27 + .68 * hash(i, 71)); if (hash(i, 72) > thick(x) + .03) continue; const v = 60 + 110 * hash(i, 73) | 0; reed(x, h + 4, h * (.35 + .7 * hash(i, 74)), (hash(i, 75) - .5) * 60, 1 + 5 * hash(i, 76) ** 2, `rgba(${v},${v + 14},${v + 6},${.35 + .5 * hash(i, 77)})`); }
  const dark = '#4b5552', at = (x, y, px, t, o) => text(g, t, x, y, px, { color: dark, ...o }); deep.forEach((n, i) => { const y = h * (.24 + .52 * i); g.fillStyle = dark; g.beginPath(); g.roundRect(m * .1, y - 7, m * .28, 14, 7); g.fill(); at(m * .48, y, m * .24, `−${n} m`); });
  at(m * 1.55, h * .4, m * .46, title); at(m * 1.57, h * .56, m * .2, when, { weight: 500 }); g.strokeStyle = '#a8674a'; g.lineWidth = 5; g.setLineDash([3, 11]); g.beginPath(); g.moveTo(m * 1.57, h * .82); g.lineTo(m * 3.6, h * .74); g.lineTo(m * 3.9, h * .62); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#5f6b6766'; for (let x = 0; x < w; x += w / 18) g.fillRect(x, 0, 2, h);
});
/** Dark stone full of pebbles, on it the ground plans of ancient buildings as pale lines: halls with an apse, a double temple, an amphitheater. */
const plans = (spec, { tone, chalk }) => picture(3072, 420, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h); speck(g, w, h, 26000, ['#ffffff1c', '#00000030', '#d8c9b820', '#ffffff10'], 91); const roll = dice(92); for (let i = 0; i < 5200; i++) { g.fillStyle = roll() < .6 ? '#ffffff1a' : '#0000002c'; g.beginPath(); g.ellipse(roll() * w, roll() * h, 1 + 2.6 * roll(), 1 + 1.6 * roll(), i, 0, 7); g.fill(); }
  g.strokeStyle = g.fillStyle = chalk; const line = (k, ...q) => { g.lineWidth = k; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }, dots = (x0, y0, x1, y1, n, k = 3.4) => { for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, k, 0, 7); g.fill(); } }, at = (x, f) => { g.save(); g.translate(x, 0); f(); g.restore(); }, H = h;
  at(w * .07, () => { // a basilica that ends in an apse
    line(9, [20, H], [20, H * .32], [60, H * .32], [60, H * .27]); line(9, [280, H], [280, H * .32], [240, H * .32], [240, H * .27]); g.lineWidth = 9; g.beginPath(); g.arc(150, H * .28, 90, Math.PI, 0); g.stroke(); for (const x of [60, 85, 215, 240]) dots(x, H * .4, x, H * .97, 11); dots(85, H * .4, 215, H * .4, 6);
    line(7, [-90, H * .42], [-90, H * .8], [0, H * .8]); line(7, [-90, H * .42], [0, H * .42], [0, H * .8]); line(5, [-70, H * .5], [-20, H * .5], [-20, H * .7]); dots(330, H * .5, 330, H * .95, 9);
  });
  at(w * .39, () => { for (const y of [.1, .15, .85, .9]) dots(0, H * y, 330, H * y, 30, 2.6); dots(20, H * .28, 310, H * .28, 19, 3); dots(20, H * .72, 310, H * .72, 19, 3); dots(20, H * .28, 20, H * .72, 9, 3); dots(310, H * .28, 310, H * .72, 9, 3); line(8, [50, H * .38], [280, H * .38]); line(8, [50, H * .62], [280, H * .62]); line(7, [80, H * .38], [80, H * .62]); line(7, [250, H * .38], [250, H * .62]); g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.arc(165 + s * 26, H * .5, 22, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); } });
  at(w * .67, () => { for (const [a, b, n, k] of [[190, 170, 76, 5], [160, 142, 68, 3]]) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; g.lineWidth = k; g.beginPath(); g.moveTo(230 + a * Math.cos(t), H / 2 + b * Math.sin(t)); g.lineTo(230 + a * .9 * Math.cos(t), H / 2 + b * .9 * Math.sin(t)); g.stroke(); } g.lineWidth = 8; g.setLineDash([26, 7]); g.beginPath(); g.ellipse(230, H / 2, 128, 112, 0, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 6; g.beginPath(); g.ellipse(230, H / 2, 72, 52, 0, 0, 7); g.stroke(); });
  at(w * .85, () => { line(8, [0, H * .2], [0, H * .8]); line(8, [230, H * .2], [230, H * .8]); line(8, [0, H * .2], [80, H * .2]); line(8, [150, H * .2], [230, H * .2]); line(8, [70, H * .8], [230, H * .8]); dots(30, H * .28, 30, H * .72, 9); dots(200, H * .28, 200, H * .72, 9); dots(30, H * .28, 200, H * .28, 8); line(6, [90, H * .42], [90, H * .62], [140, H * .62], [140, H * .42]); });
  g.fillStyle = '#00000070'; for (let i = 0; i < 9; i++) g.fillRect(i * w / 9, 0, 2, h);
});
/** White sheets between dark joints, and the same sheets bent over the platform. */
const enameled = tone => picture(512, 512, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); speck(g, w, h, 500, ['#0000000c', '#ffffff30'], 97); g.fillStyle = '#4a4a48'; g.fillRect(0, 0, 2, h); for (let j = 1; j < 3; j++) { g.fillStyle = '#4c4d4e'; g.fillRect(0, j * h / 3 - 8, w, 14); g.fillStyle = '#ffffff50'; g.fillRect(0, j * h / 3 + 6, w, 2); } });
const bent = tone => picture(256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#5b5a5666'; g.fillRect(0, 0, 2, h); g.fillRect(0, 0, w, 1); });
const clad = tone => picture(512, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, shade(tone, 1.06)); q.addColorStop(.5, shade(tone, .94)); q.addColorStop(1, shade(tone, 1.02)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#5d6360'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 2, h); });
let ads = null; const posters = () => { if (!ads) { ads = late('shelterAds', oneColor(205, 205, 200)); ads.colorSpace = THREE.SRGBColorSpace; ads.anisotropy = 4; ads.needsUpdate = true; ads.userData.shared = true; } return ads; }, poster = i => { const u = i % 5, v = 5 - Math.floor(i / 5); return [(u + .015) / 5, (v + .01) / 6, (u + .985) / 5, (v + .99) / 6]; }; // the made-up posters of the bus shelters

// ---- what they share
const strips = ({ K, p }, d) => (mat, a, b, tx, tz) => K.sheet(mat, [-p.half, 0, d * a], [2 * p.half, 0, 0], [0, 0, d * (b - a)], { to: [0, 9, d * 5], uv: [-p.half / tx, a / tz, p.half / tx, b / tz] });
const kerbs = ({ K, M, p }, d, tone) => { K.sheet(M.low, [-p.half, -.16, d * (p.edge - .06)], [2 * p.half, 0, 0], [0, .16, 0], { to: [0, 0, 0], color: tone }); K.sheet(M.low, [-p.half, -1.3, d * p.edge], [2 * p.half, 0, 0], [0, 1.14, 0], { to: [0, 0, 0], color: '#4b4840' }); };
const lamps = ({ K, M, p }, d, y, up) => {
  const z = d * p.lamp, { half } = p; K.block(M.plain, -half, y + .03, z - .13, half, y + .12, z + .13, { color: '#b9bbb8', step: 3 }); for (let x = -half + .1; x < half - 1; x += 1.6) K.block(M.glow, x, y - .03, z - .07, Math.min(half, x + 1.5), y + .03, z + .07, { glow: .8, step: 9, skip: '+y' });
  for (let x = -half + .9; x < half; x += 1.6) K.block(M.plain, x - .02, y + .12, z + d * .1 - .02, x + .02, up, z + d * .1 + .02, { color: '#23252a', skip: '-y+y', step: 9 });
};
const hung = ({ K, M, S }, key, x, y, z, d, w, h) => K.sheet(M.signs, [x + d * w / 2, y, z], [-d * w, 0, 0], [0, h, 0], { to: [x, y, 0], uv: S.at[key], glow: 1 });
/** A lit box for two posters, or for the maps. */
const lit = (c, { x, d, kind }, { w, y0, y1, deep, back, body }) => {
  const { K, M, p, S } = c, f = p.wall - deep, [a, b] = pair(d * f, d * (p.wall - back)); K.block(M.plain, x - w / 2, y0, a, x + w / 2, y1, b, { color: body, step: .7 }); K.sheet(M.plain, [x - w / 2 + .02, y0 + .02, d * (f - .002)], [w - .04, 0, 0], [0, y1 - y0 - .04, 0], { to: [x, 1, 0], color: '#1d2022' });
  const s = (w - .2) / 2, n = Math.floor(hash(x * 10, d, 81) * 29); for (const i of [0, 1]) K.sheet(kind === 'maps' ? M.signs : M.ads, [x + d * (w / 2 - .07 - i * (s + .06)), y0 + .1, d * (f - .004)], [-d * s, 0, 0], [0, y1 - y0 - .18, 0], { to: [x, 1, 0], uv: kind === 'maps' ? S.at[i ? 'near' : 'net'] : poster((n + i * 7) % 30), glow: .85 });
};
const cabinet = ({ K, M, p, S }, { x, d }, { w, y1, back, body, top }) => { const f = p.wall - back, [a, b] = pair(d * f, d * p.wall); K.block(M.plain, x - w / 2, .06, a, x + w / 2, y1, b, { color: body, step: .6, skip: '-y' }); K.sheet(M.plain, [x - w * .3, y1 * .42, d * (f - .003)], [w * .34, 0, 0], [0, y1 * .36, 0], { to: [x, 1, 0], color: '#3b1713' }); K.sheet(M.signs, [x + d * w * .06 + w * .22, y1 * .52, d * (f - .004)], [-d * w * .3, 0, 0], [0, .42, 0], { to: [x, 1, 0], uv: S.at.fire, glow: .7 }); for (const y of [.36, .82]) K.sheet(M.plain, [x - w / 2, y1 * y, d * (f - .003)], [w, 0, 0], [0, .012, 0], { to: [x, 1, 0], color: '#5a0f0b' }); if (top) K.block(M.plain, x - .32, y1, d * (f - .25) - .03, x + .32, y1 + .22, d * (f - .25) + .03, { color: '#c4231c' }); };

/** A wall of white panels with a board above them, and round-headed openings to the passages behind. */
const arcade = ({ K, M, p, spec }, d, f, arches) => {
  const { half, wall, bay, bays } = p, high = 2.0, top = 2.95, R = 1.05, foot = 1.6, z = d * f, face = [0, 1, 0]; for (let i = 0; i < bays; i++) {
    const x = -half + i * bay, m = x + bay / 2, open = arches.has(i), k = d > 0 ? 2 - i % 3 : i % 3, wide = open ? (bay / 2 - R) : bay;
    for (const a of open ? [x, m + R] : [x]) { K.sheet(M.plain, [a, 0, d * (f - .03)], [wide, 0, 0], [0, .16, 0], { to: face, color: '#55544f' }); K.sheet(M.wall, [a, .16, z], [wide, 0, 0], [0, high - .16, 0], { to: face, uv: [a / 1.8, 0, (a + wide) / 1.8, 1], step: .8 }); if (open) K.sheet(M.plain, [a, high, z], [wide, 0, 0], [0, top - high, 0], { to: face, color: '#b4b3ae', step: .8 }); }
    if (!open) { const [o, r] = d > 0 ? [x + bay, -bay] : [x, bay]; K.sheet(M.bands[0], [o, high, d * (f - .05)], [r, 0, 0], [0, spec.sign, 0], { to: face, uv: [k / 3, 0, k / 3 + 1 / 3, 1], step: .8 }); K.sheet(M.plain, [x, high + spec.sign, z], [bay, 0, 0], [0, top - high - spec.sign, 0], { to: face, color: '#b4b3ae', step: .8 }); continue; }
    const curve = Array.from({ length: 17 }, (_, j) => { const t = Math.PI * j / 16; return [m - R * Math.cos(t), foot + R * Math.sin(t)]; }), line = [[m - R, 0], ...curve, [m + R, 0]];
    K.web(M.plain, curve.map(([u, v]) => [u, v, z]), curve.map(([u]) => [u, top, z]), 2, { to: face, color: '#b4b3ae' }); K.web(M.plain, line.map(([u, v]) => [u, v, z]), line.map(([u, v]) => [u, v, d * wall]), 1, { to: [m, 1, z], color: '#8d8c87' });
    K.web(M.plain, curve.map(([u, v]) => [u, v, d * (wall - .01)]), curve.map(([u]) => [u, 0, d * (wall - .01)]), 3, { to: [m, 1, 0], color: '#6f6b64' });
  }
  K.sheet(M.plain, [-half, top, z], [2 * half, 0, 0], [0, .16, 0], { to: face, color: '#17181a' });
};
/** A slanted row of steel plates on posts, to lean against. */
const lean = ({ K, M }, { x, d }, f) => { for (let i = 0; i < 5; i++) { const a = x - 1 + i * .4; K.sheet(M.plain, [a + .015, .74, d * (f - .55)], [.37, 0, 0], [0, .16, d * .3], { to: [x, 9, 0], color: '#c3c7c6' }); K.sheet(M.plain, [a + .015, .66, d * (f - .52)], [.37, 0, 0], [0, .08, d * -.03], { to: [x, .7, 0], color: '#a4a8a7' }); } for (const s of [-.85, -.05, .1, .85]) K.tube(M.plain, [[x + s, 0, d * (f - .4)], [x + s, .78, d * (f - .4)]], .045, { sides: 8, color: '#1d2022' }); K.sheet(M.plain, [x - 1, .73, d * (f - .55)], [2, 0, 0], [0, .16, d * .3], { to: [x, -9, d * 99], color: '#6e7271' }); };

export const STYLES = {
  stone: {
    skins: (s, once) => ({ wall: once('courses' + s.wall, () => courses(s.wall)), floor: once('broken' + s.floor, () => broken(s.floor, s.joint)), vault: once('plaster' + s.vault.plain, () => plaster(s.vault.plain)), edge: once('slab' + s.edging, () => slab(s.edging)), feel: once('knobs' + s.feel, () => knobs(s.feel)), ads: posters() }), names: s => board(s, { ground: '#d9d6cc', ink: '#17181a', out: false }),
    draw(c) {
      const { K, M, p, spec, rows, arch } = c, { half, edge, wall, bay, bays } = p, high = 2.05, off = y => .2 * (y - .9) ** 2;
      for (const d of D) {
        K.under(rows, .12); const strip = strips(c, d); kerbs(c, d, '#a39a83'); strip(M.edge, edge - .06, edge + .5, 1.8, .56); strip(M.feel, edge + .5, edge + .9, .4, .4); strip(M.floor, edge + .9, wall, 3, 3);
        for (let i = 0; i < bays; i++) { const x = -half + i * bay, [o, r] = d > 0 ? [x + bay, -bay] : [x, bay]; K.patch(M.wall, (u, v) => [o + r * u, high * v, d * (wall - off(high * v))], 4, 8, { to: [x, 1, 0], uv: (u, v) => [((i & 1) + u) / 2, v] }); K.sheet(M.bands[0], [o, 2.5, d * (wall - .72)], [r, 0, 0], [0, spec.sign, 0], { to: [x, 1, 0], uv: [i % 3 / 3, 0, i % 3 / 3 + 1 / 3, 1], step: .8 }); }
        // a dark strip above the stone, and before it the box that carries the name
        K.sheet(M.plain, [-half, high, d * (wall - off(high) - .02)], [2 * half, 0, 0], [0, .9, d * -.12], { to: [0, 1, 0], color: '#3a3b3e' }); K.sheet(M.plain, [-half, 2.5, d * (wall - .72)], [2 * half, 0, 0], [0, 0, d * .4], { to: [0, -9, 0], color: '#77756e' }); K.sheet(M.plain, [-half, 2.5 + spec.sign, d * (wall - .72)], [2 * half, 0, 0], [0, 0, d * .6], { to: [0, 9, 0], color: '#6b6961' });
        lamps(c, d, 3.05, arch(spec.vault, wall - .15, p.lamp) - .02);
        for (const [a, r] of [[1.25, .03], [1.42, .022]]) { const y = arch(spec.vault, wall - .15, wall - a) - .07; K.tube(M.plain, [[-half, y, d * (wall - a)], [half, y, d * (wall - a)]], r, { sides: 6, color: '#8f897b' }); if (r > .025) for (let x = -half + 5; x < half; x += 9.3) K.block(M.plain, x - .12, y - .1, d * (wall - a) - .08, x + .12, y + .06, d * (wall - a) + .08, { color: '#a49e8f' }); }
        K.under(rows, .12); for (const t of p.things.filter(t => t.d === d)) {
          if (t.kind === 'ad' || t.kind === 'maps') { lit(c, t, { w: 2.1, y0: .52, y1: 2.14, deep: .95, back: .1, body: '#c3beb0' }); K.web(M.plain, [[t.x - .95, .52, d * (wall - .86)], [t.x + .95, .52, d * (wall - .86)]], [[t.x - .95, 0, d * (wall - .68)], [t.x + .95, 0, d * (wall - .68)]], 2, { to: [t.x, .3, 0], color: '#8f8b80' }); for (const s of D) K.sheet(M.plain, [t.x + s * .95, 0, d * (wall - .68)], [0, 0, d * .6], [0, .52, 0], { to: [t.x + s * 9, .3, d * wall], color: '#8f8b80' }); }
          if (t.kind === 'post') { cabinet(c, t, { w: .5, y1: 2.3, back: .7, body: '#2b2c2f', top: true }); hung(c, (t.x > 0) === (d > 0) ? 'wayL' : 'wayR', t.x + 2.2, 2.58, d * (wall - .725), d, .46, .23); }
          if (t.kind === 'rest') { for (const s of D) K.tube(M.plain, [[t.x + s * .055, .62, d * (wall - .24)], [t.x + s * .055, 1.42, d * (wall - .28)]], .05, { sides: 10, color: '#1d4fa3' }); for (const y of [.8, 1.28]) K.block(M.plain, t.x - .14, y - .04, Math.min(d * (wall - .27), d * wall), t.x + .14, y + .04, Math.max(d * (wall - .27), d * wall), { color: '#183f86' }); }
        }
      }
    },
  },
  glass: {
    seat: .1, // how much farther from the outer wall one sits
    skins: (s, once) => ({ wall: s.print.chalk ? plans(s, s.print) : printed(s, s.print), floor: once('tiles' + s.floor, () => tiles(s.floor)), ...(s.guide ? { feel: once('ridges' + s.guide, () => lines(s.guide)) } : {}), vault: once('plaster' + s.vault.plain, () => plaster(s.vault.plain)), edge: once('clad' + s.cladding, () => clad(s.cladding)) }), names: s => board(s, { ground: '#d7dad7', ink: '#4a4e50', px: .42, stripe: s.band }),
    draw(c) {
      const { K, M, p, spec, rows } = c, { half, edge, wall, bay, bays } = p, high = 2.3, f = wall - .22, head = spec.doors.high + spec.doors.head;
      for (const d of D) {
        K.under(rows, .2); const strip = strips(c, d), g = edge + .42 * (wall - edge); kerbs(c, d, '#8f9492'); strip(M.edge, edge - .06, edge + .32, .9, .6); strip(M.floor, edge + .32, g, 1.2, 1.2); strip(M.feel ?? M.grooves, g, g + .5, .4, .5); strip(M.floor, g + .5, wall, 1.2, 1.2);
        K.sheet(M.plain, [-half, .002, d * (f - .2)], [2 * half, 0, 0], [0, 0, d * .1], { to: [0, 9, 0], color: '#c9cbc6' }); K.sheet(M.plain, [-half, 0, d * (f + .03)], [2 * half, 0, 0], [0, .12, 0], { to: [0, 0, 0], color: '#1f2122' });
        for (let i = 0; i < bays; i++) { const x = -half + i * bay, [o, r] = d > 0 ? [x + bay, -bay] : [x, bay], k = d > 0 ? 2 - i % 3 : i % 3, uv = [k / 3, 0, k / 3 + 1 / 3, 1]; K.sheet(M.wall, [o, .12, d * f], [r, 0, 0], [0, high - .12, 0], { to: [x, 1, 0], uv, step: .8 }); K.sheet(M.bands[0], [o, high, d * f], [r, 0, 0], [0, spec.sign, d * -.1], { to: [x, 1, 0], uv, step: .8 }); }
        K.sheet(M.plain, [-half, high + spec.sign, d * (f - .1)], [2 * half, 0, 0], [0, 0, d * .3], { to: [0, 9, 0], color: '#5c5f60' }); K.sheet(M.plain, [-half, high, d * wall], [2 * half, 0, 0], [0, spec.vault.crown - high, 0], { to: [0, 3, 0], color: '#17181a' });
        // over the doors: metal that leans back, a ledge with square lamps, then black up to the ceiling
        K.sheet(M.edge, [-half, head, d * (edge + .31)], [2 * half, 0, 0], [0, .75, d * .12], { to: [0, 1, d * 9], uv: [-half / 2.4, 0, half / 2.4, 1] }); const y = head + .75; K.sheet(M.plain, [-half, y, d * (edge + .43)], [2 * half, 0, 0], [0, 0, d * .6], { to: [0, -9, 0], color: '#6a6e6e' }); K.block(M.plain, -half, y + .002, ...[pair(d * edge, d * (edge + 1.03))[0]], half, spec.vault.crown, pair(d * edge, d * (edge + 1.03))[1], { color: '#1a1b1d', step: 3, skip: '-y+y-x+x' });
        for (let x = -half + 1.2; x < half; x += 2.4) K.block(M.glow, x - .19, y - .012, d * (edge + .74) - .1, x + .19, y + .01, d * (edge + .74) + .1, { glow: .7, step: 9, skip: '+y' });
        if (spec.lights === 'along') for (const q of [edge + 1.25, wall - .9]) { K.block(M.plain, -half, 3.33, d * q - .06, half, 3.42, d * q + .06, { color: '#2a2c2e', step: 3 }); for (let x = -half + .2; x < half - 3; x += 7.2) K.block(M.glow, x, 3.29, d * q - .045, x + 6, 3.335, d * q + .045, { glow: .8, step: 9, skip: '+y' }); for (let x = -half + 2; x < half; x += 7.2) K.block(M.plain, x - .01, 3.42, d * q - .01, x + .01, spec.vault.crown, d * q + .01, { color: '#3a3c3e', skip: '-y+y', step: 9 }); }
        else { const [a, b] = pair(d * (edge + 1.15), d * (wall - .35)); for (let x = -half + .9; x < half; x += 1.8) { K.block(M.glow, x - .035, 3.3, a, x + .035, 3.35, b, { glow: .8, step: 9, skip: '+y' }); K.block(M.plain, x - .05, 3.35, a, x + .05, 3.42, b, { color: '#2a2c2e', step: 9, skip: '-y' }); for (const q of [a + .4, b - .4]) K.block(M.plain, x - .008, 3.42, q - .008, x + .008, spec.vault.crown, q + .008, { color: '#3a3c3e', skip: '-y+y', step: 9 }); } }
        for (const t of p.things.filter(t => t.d === d)) {
          if (t.kind === 'bench') { if (spec.lean) lean(c, t, f); else bench(K, M, t.x, d * f, d, '#b4b8b7', 1.9); } if (t.kind === 'fire') cabinet(c, t, { w: 1.05, y1: 2.26, back: .3, body: '#c9261c' });
          if (t.kind === 'maps') for (const [key, s] of [['net', -.75], ['near', .75]]) K.sheet(M.signs, [t.x + d * (s + .68), .95, d * (f - .012)], [-d * 1.36, 0, 0], [0, 1, 0], { to: [t.x, 1, 0], uv: c.S.at[key], glow: .9 });
        }
      }
    },
  },
  tube: {
    seat: .3,
    skins: (s, once) => ({ wall: once('wall' + s.wall, () => (s.arches ? enameled : plaster)(s.wall)), over: once('over' + s.wall, () => (s.arches ? bent : plaster)(s.wall)), floor: once('tread' + s.floor, () => (s.arches ? tiles : studs)(s.floor)), ...(s.guide ? { guide2: once('ridges' + s.guide, () => lines(s.guide)) } : {}), vault: once('ridged' + s.vault.plain, () => ridged(s.vault.plain)), edge: once('slab' + s.edging, () => slab(s.edging)), feel: once('knobs' + s.feel, () => knobs(s.feel)), ads: posters() }), names: s => s.arches ? board(s, { ground: '#e6e2da', ink: '#6d1420', px: .56, stripe: null }) : board(s, { ground: s.band, ink: '#d8b9ae', px: .62, caps: true, out: false }),
    draw(c) {
      const { K, M, p, spec, rows, arch } = c, { half, edge, wall, bay, bays } = p, V = spec.vault, f = wall - .4, high = 2.3, back = V.pier, mid = (back + wall) / 2, w = (wall - back) / 2;
      const ring = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (a + (b - a) * i / n); return [mid - w * Math.cos(t), V.spring + (V.crown - V.spring) * Math.sin(t)]; });
      for (const d of D) {
        const own = rows.filter(l => l.c * d > 0); K.under(own, .1); const strip = strips(c, d), side = pts => pts.map(([z, y]) => [d * z, y]); kerbs(c, d, '#5f605e');
        strip(M.edge, edge - .06, edge + .3, 1.8, .36); strip(M.feel, edge + .3, edge + .7, .4, .4); if (spec.arches) { const g = edge + 1.75; strip(M.floor, edge + .7, g, 1.2, 1.2); strip(M.guide2, g, g + .5, .5, .5); strip(M.floor, g + .5, wall, 1.2, 1.2); } else strip(M.floor, edge + .7, wall, .6, .6);
        // the tunnel: ribs behind the track and overhead, colored panels over the platform
        K.sweep(M.vault, side([[back, -1.3], [back, 0], ...ring(0, spec.arches ? .5 : .56, 18)]), -half, half, { to: [d * mid, 1.5], tile: [.2, 1], step: 2.4 }); K.sweep(M.over, side(ring(spec.arches ? .5 : .56, .855, 14)), -half, half, { to: [d * mid, 1.5], tile: [3, 3], step: 2.4, color: spec.arches ? '#b9b4a8' : '#fff' });
        const arches = new Set(p.things.filter(t => t.kind === 'arch' && t.d === d).map(t => Math.round((t.x + half) / bay - .5))), low = ring(0, 1, 200).find(q => q[1] > 1.72), up = ring(0, 1, 200).find(q => q[1] > 1.72 + spec.sign);
        if (!spec.arches) for (let i = 0; i < bays; i++) { // the name behind the track, read from the platform
          const x = -half + i * bay, [o, r] = d > 0 ? [x, bay] : [x + bay, -bay], k = d > 0 ? i % 3 : 2 - i % 3; K.sheet(M.bands[0], [o, low[1], d * (low[0] + .05)], [r, 0, 0], [0, up[1] - low[1], d * (up[0] - low[0])], { to: [x, 1, d * wall], uv: [k / 3, 0, k / 3 + 1 / 3, 1], step: .8 });
        }
        if (spec.arches) arcade(c, d, f, arches); else {
          K.sheet(M.wall, [-half, .14, d * f], [2 * half, 0, 0], [0, high - .14, d * -.08], { to: [0, 1, 0], uv: [-half / 3, 0, half / 3, .7] }); K.sheet(M.plain, [-half, 0, d * (f + .02)], [2 * half, 0, 0], [0, .14, 0], { to: [0, 0, 0], color: '#1b1b1c' }); K.sheet(M.plain, [-half, high, d * (f - .08)], [2 * half, 0, 0], [0, .08, 0], { to: [0, 1, 0], color: '#d9d4ca' }); K.sheet(M.plain, [-half, high + .08, d * (f - .02)], [2 * half, 0, 0], [0, .75, d * .02], { to: [0, 1, 0], color: '#232021' });
          for (let x = -half; x <= half + .01; x += bay / 2) K.sheet(M.plain, [Math.min(half - .02, x), .14, d * (f - .004)], [.018, 0, 0], [0, high - .14, d * -.08], { to: [x, 1, 0], color: shade(spec.wall, .4) });
      }
        lamps(c, d, 3.0, arch(V, wall - .15, p.lamp) - .02); if (!spec.arches) for (const [z, r] of [[p.gap / 2 + .75, .035], [p.gap / 2 + .95, .025]]) { const y = arch(V, 0, z) - .1; K.tube(M.plain, [[-half, y, d * z], [half, y, d * z]], r, { sides: 6, color: '#a5402f' }); }
        for (const t of p.things.filter(t => t.d === d)) {
          if (t.kind === 'ad' || t.kind === 'maps') lit(c, t, { w: 2.2, y0: .55, y1: 2.12, deep: .56, back: .4, body: '#c9c6bf' }); if (t.kind === 'bench') bench(K, M, t.x, d * (f - .03), d, spec.bench); if (t.kind === 'fire') fire(K, M, t.x, 1, d * (f - .03), d, c.S.at.fire);
          if (t.kind === 'fire') { K.block(M.plain, t.x - .72, 2.5, d * (p.lamp + .75) - .04, t.x + .72, 2.78, d * (p.lamp + .75) + .04, { color: '#141618' }); hung(c, (t.x > 0) === (d > 0) ? 'wayL' : 'wayR', t.x, 2.52, d * (p.lamp + .7), d, .46, .23); }
        }
      }
    },
  },
};
