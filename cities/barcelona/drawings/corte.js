import { Sheet, GLASS, THREE, box, hash, flat } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/shapes.js';
import { night } from '../../../src/buildings/city.js';
import { H } from '../../../src/shared/land.js';
import { Way, face, UPPER, LOUVERS, TOPS, WINDOWS, SLIT, PROW } from './cortePlan.js';
/* El Corte Inglés on Plaça de Catalunya: a ship of pale stone with hardly a window, round at both ends. Over the Ronda the name stands on a
   ledge below the restaurant's band of glass, over Fontanella run dark louvers with light between them. Drawn after photographs on Wikimedia
   Commons by Felix König and others, used as reference only. The shop windows and the back of the block are made up. */
const STONE = '#d7d4cd', LEDGE = '#c3beb4', DARK = '#3b3a3a';
const upper = new Way(UPPER), louvers = new Way(LOUVERS);
const paving = (s, w, h) => { s.stone(STONE, .6, 1.307, 'rgba(70,62,52,.34)', 0, 0, w, h, .07); for (let j = 0; j * 1.307 < h; j++) for (let i = 0; i < w / .6; i++) { const k = hash(i, j, 41); if (k < .16) s.r((i + (j % 2) * .5) * .6 + .03, j * 1.307 + .03, .56, 1.25, k < .07 ? 'rgba(170,125,95,.16)' : 'rgba(110,115,120,.13)'); } return s; };
const stone = once(() => { const s = paving(new Sheet(12, 7.842, 70), 12, 7.842); s.tall = true; return s; });
/** A picture with a second one that shines after dark. */
const shining = (W, H, ppm, day, glow, k = 1, o = {}) => once(() => {
  const a = new Sheet(W, H, ppm), b = new Sheet(W, H, ppm); day(a); if (!o.clear) b.r(0, 0, W, H, '#000'); glow(b);
  const [t, l] = [a, b].map(s => { const q = new THREE.CanvasTexture(s.c); q.colorSpace = THREE.SRGBColorSpace; q.wrapS = THREE.RepeatWrapping; q.anisotropy = 8; return q; }), m = new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? .85, side: THREE.DoubleSide, alphaTest: o.clear ? .4 : 0 });
  m.onBeforeCompile = q => { q.uniforms.uNight = night; q.uniforms.uGlow = { value: l }; q.uniforms.uGlowBy = { value: k }; q.fragmentShader = 'uniform float uNight,uGlowBy; uniform sampler2D uGlow;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=texture2D(uGlow,vMapUv).rgb*uGlowBy*uNight;'); };
  m.customProgramCacheKey = () => 'store lights'; return { W, H, keep: true, mat: () => m };
});
const fade = (s, W, H, c, top) => { const g = s.g.createLinearGradient(0, 0, 0, top); g.addColorStop(0, c); g.addColorStop(1, '#000'); s.g.fillStyle = g; s.g.fillRect(0, 0, W, H); };
const washed = shining(12, 5.228, 60, s => paving(s, 12, 5.228), s => fade(s, 12, 5.228, '#c99a55', 5), .55); // lit from the ledge below
const slit = [0, 1].map(on => shining(SLIT[0], SLIT[1], 60, s => s.r(0, 0, ...SLIT, '#4c4a47').r(.07, .05, .58, 2.42, '#56646c').r(.07, 1.5 - on * .5, .58, .97 + on * .5, '#7d8b90').r(0, 2.38, .72, .17, '#2e2d2c'), s => { if (on) s.r(.07, .05, .58, 2.42, '#d9b878'); }, .75, { rough: .3 }));
const band = shining(9.6, 1.9, 60, s => { s.r(0, 0, 9.6, 1.9, '#1f2c44'); for (let i = 0; i < 6; i++) { s.r(i * 1.6 + .05, .05, 1.5, 1.8, ['#22365c', '#1d2f52', '#28406a'][i % 3]); if (i === 2) s.r(i * 1.6 + .1, .05, .8, 1.8, '#8f9a9c'); } }, s => { for (let i = 0; i < 6; i++) { s.r(i * 1.6 + .05, .05, 1.5, 1.8, '#5a3a20'); for (let j = 0; j < 5; j++) s.disc(i * 1.6 + .2 + hash(i, j, 3) * 1.2, 1 + hash(i, j, 4) * .7, .05, '#ffe6b4'); } }, .9, { rough: .12 });
const slot = shining(12, .6, 40, s => { s.r(0, 0, 12, .6, '#33373b'); for (let i = 0; i < 8; i++) s.r(i * 1.5, 0, .05, .6, '#191b1d'); }, s => { for (let i = 0; i < 8; i++) if (hash(i, 5, 2) > .14) s.r(i * 1.5 + .06, 0, 1.42, .6, ['#ffd68a', '#f6c878', '#ffe0a0'][i % 3]); }, 1, { rough: .4 });
const soffit = shining(3, 3, 60, s => { s.r(0, 0, 3, 3, '#8d6f4c'); for (let i = 0; i < 12; i++) s.r(i * .25, 0, .02, 3, 'rgba(40,25,10,.6)').r(i * .25, 0, .25, 3, `rgba(${i % 3 ? '255,235,200' : '50,30,10'},.07)`); }, s => s.r(0, 0, 3, 3, '#7a5830'), .5);
const fashion = [12, 21, 15, 12]; // pictures of shop rooms, see shopRooms.js
const shops = once(() => { const s = new Sheet(24, 4.2, 80); s.r(0, 0, 24, 4.2, '#4e4238'); for (let i = 0; i < 20; i++) s.r(i * 1.2, 0, .03, 4.2, 'rgba(20,14,8,.55)').r(i * 1.2, 0, 1.2, 4.2, `rgba(255,235,205,${hash(i, 6) * .05})`); s.r(0, 0, 24, .35, '#2f2b28');
  [[.9, 4.4], [6.4, 4.4], [12.4, 4.2], [18.2, 4.6]].forEach(([x, w], i) => { const door = i === 2, y = door ? .05 : .4; s.r(x - .1, y - .08, w + .2, 3.1, '#a9a9a4').r(x, y, w, 2.9, GLASS).room(x, y, w, 2.9, fashion[i]); if (door) for (let j = 0; j <= 4; j++) s.r(x + j * w / 4 - .04, y, .08, 2.9, '#b9bab6'); });
  return s.r(12.4, 3.25, 4.2, .62, '#f1f1ec').text('El Corte Inglés', 14.5, 3.56, .46, '#12733d', 'italic 700 1px Georgia, serif', 3.9); });
/** The name in one line of green neon, written with a few bent tubes. */
const SCRIPT = [[[1.05, 2.1], [.55, 2.3], [.3, 1.9], [.75, 1.6], [.2, 1.2], [.3, .7], [.8, .6], [1.25, 1.05]], [[1.25, 1.05], [1.75, 1.9], [1.65, 2.4], [1.42, 2], [1.4, .8], [1.7, .6]], [[3.45, 1.9], [3, 2.25], [2.4, 1.7], [2.35, .9], [2.9, .5], [3.6, .9]], [[4.05, 1.35], [3.7, 1.2], [3.75, .7], [4.15, .65], [4.35, 1.1], [4.05, 1.35], [4.7, 1.25]], [[4.7, 1.25], [4.8, .65], [4.85, 1.1], [5.2, 1.3], [5.35, 1.1]], [[5.75, 2], [5.6, .8], [5.95, .65]], [[5.4, 1.45], [6.05, 1.5]], [[6.05, .95], [6.5, 1.1], [6.4, 1.4], [6.1, 1.1], [6.25, .65], [6.8, .8]], [[7.1, 1.9], [7.6, 2.5], [7.75, 2], [7.6, .7], [7.3, .15], [7, .5], [7.7, .95]], [[8, .65], [8.05, 1.25], [8.4, 1.35], [8.5, .7], [8.75, .8]], [[9.35, 1.25], [8.95, 1.3], [8.85, .8], [9.3, .75], [9.4, 1.3], [9.3, .2], [8.9, .1], [9.7, 1]], [[9.7, 1], [10.1, 2], [9.95, 2.3], [9.85, .8], [10.15, .65]], [[10.2, .95], [10.6, 1.1], [10.5, 1.4], [10.25, 1.1], [10.4, .65], [10.85, .85]], [[10.55, 1.75], [10.95, 2.2]], [[11.35, 1.3], [11, 1.2], [11.35, .9], [11.15, .6], [10.85, .75]]];
const write = (s, w, c) => { const g = s.g; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const p of SCRIPT) { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], ...(i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])); if (p.length === 2) g.lineTo(...p[1]); g.stroke(); } };
const neon = shining(11.8, 2.8, 90, s => write(s, .27, '#f4f6f2'), s => write(s, .36, '#12e08a'), 1.6, { clear: true, rough: .5 });
/** Capital letters out of straight pieces, in a field one high. */
const bow = (x, y, r, R, a, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * R]; });
const LETTERS = { E: [[[.1, .1], [.1, .9]], [[.1, .9], [.55, .9]], [[.1, .5], [.5, .5]], [[.1, .1], [.55, .1]]], L: [[[.1, .9], [.1, .1]], [[.1, .1], [.55, .1]]], C: [bow(.45, .5, .35, .4, 50, 310)], O: [bow(.42, .5, .34, .4, 0, 360, 10)], R: [[[.1, .1], [.1, .9]], [[.1, .9], ...bow(.35, .7, .22, .2, 90, -90, 5), [.1, .5]], [[.32, .5], [.6, .1]]], T: [[[.02, .9], [.68, .9]], [[.35, .9], [.35, .1]]], I: [[[.2, .1], [.2, .9]]], N: [[[.1, .1], [.1, .9]], [[.1, .9], [.6, .1]], [[.6, .1], [.6, .9]]], G: [[...bow(.45, .5, .35, .4, 50, 345), [.78, .46], [.5, .46]]], S: [[...bow(.36, .7, .24, .2, 40, 270, 6), ...bow(.36, .3, .24, .2, 90, -140, 6)]] };
const letter = (c, h, d, color) => LETTERS[c].flatMap(line => line.slice(1).map((b, i) => { const a = line[i], x = (b[0] - a[0]) * h, y = (b[1] - a[1]) * h; return box(Math.hypot(x, y) + .16 * h, .2 * h, d, 0, 0, 0, color).rotateZ(Math.atan2(y, x)).translate((a[0] + b[0]) / 2 * h, (a[1] + b[1]) / 2 * h, 0); }));
const at = (y, s) => typeof y === 'function' ? y(s) : y;
/** A strip along a way: from y0, `o0` out, up to y1, `o1` out. Heights may change along the way. */
function strip(w, way, sheet, a, b, y0, y1, o0 = 0, o1 = o0) {
  for (const [s, e, i] of way.cuts(a, b, typeof sheet === 'string' ? 1e9 : sheet.W)) {
    const p = way.at(s, o0, i), q = way.at(e, o0, i), r = way.at(e, o1, i), t = way.at(s, o1, i), [dx, dz] = way.dir[i], tallness = at(y1, s) - at(y0, s), k = Math.hypot(tallness, o1 - o0), P = [[p[0], at(y0, s), p[1]], [q[0], at(y0, e), q[1]], [r[0], at(y1, e), r[1]], [t[0], at(y1, s), t[1]]], up = -(o1 - o0) / k, side = tallness / k, n = [-dz * side, up, dx * side];
    if (typeof sheet === 'string') { w.add(flat(P, n, sheet)); continue; }
    const u = ((s - a) / sheet.W + 1e-7) % 1, v = u + (e - s) / sheet.W, [lo, hi] = sheet.tall ? [y0 / sheet.H, y1 / sheet.H] : [0, 1]; w.tri(sheet, P, [[u, lo], [v, lo], [v, hi], [u, hi]], n);
  }
}
/** A level strip, seen from above or from below. */
function shelf(w, way, a, b, y, o0, o1, color, below = false, step = 1e9) { for (const [s, e, i] of way.cuts(a, b, step)) { const P = [[s, o0], [e, o0], [e, o1], [s, o1]].map(([k, o]) => { const p = way.at(k, o, i); return [p[0], at(y, k), p[1]]; }), n = [0, below ? -1 : 1, 0]; if (below) P.reverse(); if (typeof color === 'string') w.add(flat(P, n, color)); else w.tri(color, P, P.map(p => [p[0] / color.W, p[2] / color.H]), n); } }
/** The end of a wall where the next one is lower: a face across it. */
function edge(w, way, s, y0, y1, o0, o1, back) { const p = way.at(s, o0), q = way.at(s, o1), [dx, dz] = way.dir[way.leg(s)], P = [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], k = back ? -1 : 1; w.add(flat(back ? P : P.reverse(), [dx * k, 0, dz * k], STONE)); }
/** The photographs count from the pavement at the round end. Towards Fontanella the ground falls by three metres, and the canopy with it. */
const ground = () => H(...face.at(-14, 2)), street = s => H(...face.at(s, 1.5)), CANOPY = 4.4;
const over = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
/** True heights: the map counts 3.2 m a storey, the photographs show 3.9. The part over Fontanella is lower than its number of storeys. */
const high = h => h < 1.5 ? h : 1 + 3.92 * (h - 1.4) / 3.2;
const south = u => u.z > -618 && u.x > 857;
const tall = (u, h) => south(u) ? h <= 17.4 ? h * 18.5 / 17.4 : h < 27 ? 18.5 + (h - 17.4) : 36 + (h - 27) * .35 : u.b === PROW || over(u, 836, -630, 6) && h > 30 && h < 30.5 ? 40.2 : high(h);
const beside = (way, x, z, d = .5) => way.dir.some(([dx, dz], i) => { const [a, b] = way.p[i], t = (x - a) * dx + (z - b) * dz; return t > -d && t < way.s[i + 1] - way.s[i] + d && Math.abs((z - b) * dx - (x - a) * dz) < d; });
export function corteIngles(w, units) {
  const g = ground() - w.base, up = f => { const n = w.solid.length, seen = new Map([...w.faces].map(([k, v]) => [k, v[0].length])); f(); for (const p of w.solid.slice(n)) p.translate(0, g, 0); for (const [k, v] of w.faces) for (let i = (seen.get(k) ?? 0) + 1; i < v[0].length; i += 3) v[0][i] += g; };
  // the body behind the street walls, on the map's own outlines
  const mine = [face, upper, louvers]; for (const u of units) { const e = w.base + g - u.base, top = tall(u, u.h); if (u.b !== PROW) w.clad([u], stone(), () => top + e, { from: (v, lo) => lo < .3 ? -2 : tall(v, lo) + e, only: F => !mine.some(m => beside(m, F.x, F.z)) }); if (u.b !== PROW || u.h > 30) w.cap(u.ring, top + g, '#a9a69e', u.holes); }
  up(() => {
    for (const [a, b, y] of TOPS) { strip(w, face, stone(), a, b, .8, y); if (y !== 44.1) shelf(w, face, a, b, y, 0, y > 31 ? -3.6 : -1.7, LEDGE); }
    for (const [i, s, back] of [[1, -64, true], [2, -39, true], [3, 15.4, true], [5, 73.5, false], [6, 77, false]]) edge(w, face, s, Math.min(TOPS[i - (back ? 1 : 0)][2], TOPS[i + (back ? 0 : 1)][2]), TOPS[i][2], 0, back ? -2.4 : -.8, back);
    for (const [s, y] of WINDOWS) { const i = face.leg(s), h = Math.max(street(s) - ground() + CANOPY + .2, y - SLIT[1]), p = [face.at(s - SLIT[0] / 2, .05, i), face.at(s + SLIT[0] / 2, .05, i)], [dx, dz] = face.dir[i]; w.tri(slit[hash(s, y, 3) < .62 ? 1 : 0](), [[p[0][0], h, p[0][1]], [p[1][0], h, p[1][1]], [p[1][0], y, p[1][1]], [p[0][0], y, p[0][1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], [-dz, 0, dx]); }
    strip(w, face, stone(), face.s[22], face.to, .8, 2.6, .02); // below the neighbor's wall, down to the canopy
    strip(w, upper, stone(), 0, 8, 22, 31.2); strip(w, face, stone(), -54, -38, 22, 36.4, -2.55);
    // over the Ronda: the name on its ledge, a wall in light, the restaurant's glass, the brow of the roof
    strip(w, upper, washed(), 0, upper.to, 31.1, 36.2); strip(w, upper, band(), 0, upper.to, 36.2, 38.1, -.2); shelf(w, upper, 0, upper.to, 36.2, 0, -.2, LEDGE); shelf(w, upper, 0, upper.to, 38.1, .25, -.2, LEDGE, true); strip(w, upper, stone(), 0, upper.to, 38.1, 40.7, .25); shelf(w, upper, 0, upper.to, 40.7, .25, -.4, LEDGE);
    let s = -28.6; for (const c of 'EL CORTE INGLES') { if (c === ' ') { s += 1.5; continue; } const wide = { I: 1.15, N: 2.15, O: 2.35, C: 2.25, G: 2.35, T: 2, R: 2 }[c] ?? 1.85, i = face.leg(s + wide / 2), [x, z] = face.at(s + wide / 2, -.35, i), [dx, dz] = face.dir[i]; w.put({ x, z, yaw: Math.atan2(-dz, dx) }, letter(c, 2.6, .6, '#bdb8ae').map(q => q.translate(-wide / 2, 0, 0)), 31.3); s += wide; }
    // over Fontanella: eight slots of light, each under the lip of a louver
    const L = louvers.to; for (let k = 0; k < 8; k++) { const y = 33.6 - k * 2.03, a = k < 2 ? 0 : k < 6 ? 18.6 : 22; strip(w, louvers, slot(), a, L, y - .55, y, -.3); shelf(w, louvers, a, L, y, .6, -.3, '#5c5a57', true); shelf(w, louvers, a, L, y - .55, 0, -.3, '#77787a'); if (k < 7) { const f = k < 1 ? 0 : k < 5 ? 18.6 : 22; strip(w, louvers, '#8b8b8c', f, L, y - 1.6, y - .55, 0); strip(w, louvers, '#77777a', f, L, y - 2.03, y - 1.6, .6, 0); } }
    strip(w, louvers, washed(), 0, L, 34, 36.4); strip(w, louvers, '#77777a', 0, L, 33.6, 34, .6, 0); shelf(w, louvers, 0, L, 36.4, 0, -.5, LEDGE); w.cap([LOUVERS[0], LOUVERS[1], [864.5, -605.6], [859, -611.9]], 36, '#a9a69e');
    const a = face.s[12], b = face.s[13], i = face.leg((a + b) / 2), p = face.at(a + .2, .35, i), q = face.at(b - .2, .35, i), [dx, dz] = face.dir[i]; w.tri(neon(), [[p[0], 42, p[1]], [q[0], 42, q[1]], [q[0], 44.75, q[1]], [p[0], 44.75, p[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], [-dz, 0, dx]);
  });
}
/** The canopy that runs round the whole block, and the shop windows under it. One walks beneath it. */
export function corteCanopy(w) {
  const up = d => s => street(s) + d - w.base, [a, b] = [face.from, face.to], WIDE = 3.1;
  strip(w, face, shops(), a, b, up(-.12), up(4.08), .02); strip(w, face, '#2f2b28', a, b, up(-2), up(-.1), .03);
  const low = up(CANOPY - .5), top = up(CANOPY); shelf(w, face, a, b, top, WIDE, -.1, '#8b8982', false, 6); shelf(w, face, a, b, low, WIDE, 0, soffit(), true, 6);
  for (const [s, e] of face.cuts(a, b, 6)) strip(w, face, DARK, s, e, low, top, WIDE);
  for (const [s, k] of [[a, -1], [b, 1]]) { const p = face.at(s), q = face.at(s, WIDE), [dx, dz] = face.dir[face.leg(s)], P = [[p[0], low(s), p[1]], [q[0], low(s), q[1]], [q[0], top(s), q[1]], [p[0], top(s), p[1]]]; w.add(flat(k > 0 ? P.reverse() : P, [dx * k, 0, dz * k], DARK)); }
}
