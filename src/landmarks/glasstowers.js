import { Sheet, GLASS, THREE, box, rod, tint, front, hash } from './kit.js';
import { once, sides, outward } from './shapes.js';
import { dress } from './blocks.js';
/* Towers. The Mare Nostrum (EMBT, 2006), 86 m of blue mirror with a wing of five floors that juts out over the square; and at the sea end of the
   Diagonal, side by side: Diagonal One, once Diagonal ZeroZero (EMBA, 2011), a white prism of 110 m; the Hotel Princess (Tusquets, 2004); and
   Antares (Odile Decq, 2020). Their colours and shapes follow a street photograph, the rest their outlines and published heights. */
const blue = once(() => { const s = new Sheet(9, 14.4, 60); s.tall = true; s.r(0, 0, 9, 14.4, '#6d8596'); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const x = i * 1.5, y = j * 1.8, k = hash(i, j, 4); s.r(x + .04, y + .05, 1.42, 1.7, k < .1 ? '#8fb0c2' : k < .2 ? '#56788d' : GLASS); if (j % 2 === 0) s.r(x + .04, y + .05, 1.42, .3, '#7b97a8'); } return s; });
export function mareNostrum(w, units) {
  const wing = u => u.h > 35 && u.h < 45, k = 1.1; dress(w, units, blue(), { k, roof: '#9aa4a8', rim: .8, edge: '#8398a5', from: u => wing(u) ? 25 : null });
  const top = units.find(u => u.h > 75); if (top) { const y = 78.2 * k + top.base - w.base, F = front(2455, -132.2, 2448.4, -131), P = [], c = '#f08a1c'; for (const e of [-1, 1]) { const S = new THREE.Shape(); S.moveTo(0, 0); S.bezierCurveTo(e * 1.2, 2.6, e * 2.6, 3, e * 2.7, 2.2); S.bezierCurveTo(e * 2.6, 1, e * 1.4, .2, 0, 0); P.push(tint(new THREE.ExtrudeGeometry(S, { depth: .15, bevelEnabled: false }).translate(0, y - 6, .1), c)); } w.put(F, P); }
}
const lines = once(() => { const s = new Sheet(16.2, 26.4, 60), h = 4.4; s.tall = true; s.r(0, 0, 16.2, 26.4, '#b9c6cb'); for (let j = 0; j < 6; j++) { for (let i = 0; i < 12; i++) s.r(i * 1.35 + .1, j * h + .4, 1.24, h - .4, GLASS).r(i * 1.35 + .1 + hash(i, j, 5) * .9, j * h + .4, .2, h - .4, '#c3d0d4'); s.r(0, j * h, 16.2, .42, '#eef1f1'); } for (let i = 0; i < 12; i++) s.r(i * 1.35, 0, .14, 26.4, '#f7f9f8'); return s; });
/** The white prism: sharp toward the city, blunt toward the sea. Struts lean across its sheer sides, close together below and sparse above,
    and the upright fins end at heights of their own. */
export function diagonalOne(w, units) {
  const u = units.reduce((a, b) => b.area > a.area ? b : a), H = 108, W = '#f7f8f7', P = []; w.block(u.ring, -4, H, W, lines(), '#d2d6d5');
  for (const F of sides(u.ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), p = (x, y, o = .35) => [F.x + x * c + o * s, y, F.z - x * s + o * c], l = F.w / 2, lean = .16, D = 13.2;
    for (const e of [-1, 1]) for (let i = -8; i < F.w / 4.6 + 8; i++) { const x0 = -l + i * 4.6 + (e > 0 ? 0 : 2.3) + (hash(i, e, Math.round(F.w)) - .5) * 1.6; for (let y = 0; y < H; y += D) { const a = x0 + e * lean * y, b = a + e * lean * D; if (Math.min(a, b) < -l || Math.max(a, b) > l || hash(i, y, e + 3) < y / H * .62) continue; P.push(rod(p(a, y), p(b, Math.min(H, y + D)), .3, W, .3, 4)); } }
    const n = Math.round(F.w / 1.35); for (let i = 0; i <= n; i++) { const x = -l + i * F.w / n, k = hash(i, Math.round(F.w), 7) * 2.4; P.push(box(.4, k + 1, .5, 0, 0, 0, W).rotateY(F.yaw).translate(...p(x, H + k / 2, .1))); } for (const e of [-1, 1]) P.push(rod(p(e * l, -3, 0), p(e * l, H + 2, 0), .34, W, .34, 6)); }
  w.add(...P); w.put({ x: u.x, z: u.z, yaw: .3 }, [box(14, 3, 9, 0, H + 1.5, 0, '#dfe2e1')]);
}
const grey = once(() => { const s = new Sheet(14.4, 21.6, 50), h = 3.6; s.tall = true; s.stone('#a9a299', 2.4, 1.2, 'rgba(50,45,40,.3)', 0, 0, 14.4, 21.6, .07); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) if (hash(i, j, 3) < .78) { const l = hash(i, j, 8) < .3 ? 2.6 : 1.7; s.win(i * 3.6 + .5, j * h + 1.1, l, 1.65, { edge: '#c9c5bd', rim: .08, bar: '#dfe3e3', cols: 2, rows: 1, sill: 0 }); } return s; });
const suites = once(() => { const s = new Sheet(7.2, 7.2, 50); s.tall = true; s.r(0, 0, 7.2, 7.2, '#8f979a'); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) s.r(i * 1.8 + .06, j * 3.6 + .45, 1.68, 3.1, GLASS).r(i * 1.8 + .06, j * 3.6 + .45, 1.68, .9, '#7fa3ab'); for (let j = 0; j < 2; j++) s.r(0, j * 3.6, 7.2, .42, '#d5d6d3'); return s; });
const BLADE = [[4890.7, -3344.2], [4900.5, -3340.8], [4914.3, -3360], [4912.7, -3361.4], [4902, -3352.8]];
export function princess(w, units) {
  const T = u => u.h < 10 || u.area > 700 ? 9 : u.h < 30 ? 26 : u.h < 50 ? 53 : u.area < 100 ? 58 : 62, C = '#a9a299'; for (const u of units) { const y = T(u); w.block(u.ring, -4, y, C, y < 10 || y === 58 ? suites() : grey(), '#bdb8ae'); if (y > 10) for (const F of sides(u.ring)) w.put(F, [box(F.w, .9, .3, 0, y + .45, -.15, '#c9c5bd')]); }
  const r = outward(BLADE); for (const F of sides(r)) { const s = F.w > 15 ? grey() : suites(); w.hang(F, s, -F.w / 2, F.w / 2, 8, 109, 0, [0, 0, Math.max(1, Math.round(F.w / s.W * 2)) / 2, 101 / s.H]); } w.cap(r, 109, '#bdb8ae');
  const F = front(4909.1, -3335.9, 4925.1, -3359.4), Y = 62, G = [box(F.w, 1.4, .9, 0, Y + 7, -.5, C), box(1.1, 7, .9, F.w / 2 - .5, Y + 3.5, -.5, '#e8e8e4'), box(4.5, 7, .9, -F.w / 2 + 2.2, Y + 3.5, -.5, C)]; w.put(F, G); // the frame against the sky at the top of the lower blade
}
const flats = once(() => { const s = new Sheet(1.8, 3.3, 60); s.tall = true; return s.r(0, 0, 1.8, 3.3, '#aeb8bb').r(.05, .1, 1.72, 3.1, GLASS).r(0, 0, .07, 3.3, '#dfe3e3'); });
/** An outline of `n` points at even steps, its corners rounded off. */
const soft = (ring, n, turns) => { const r = outward(ring), L = r.map((p, i) => { const q = r[(i + 1) % r.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = L.reduce((a, b) => a + b); let o = Array.from({ length: n }, (_, k) => { let d = k / n * all, i = 0; while (d > L[i]) d -= L[i++]; const p = r[i], q = r[(i + 1) % r.length], t = d / L[i]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }); for (let t = 0; t < turns; t++) o = o.map((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n]; return [(a[0] + b[0] + p[0] * 2) / 4, (a[1] + b[1] + p[1] * 2) / 4]; }); return o; };
/** Thirty floors in white balconies that sway in and out, parted by a crease that winds up each side; the top ones are red. */
export function antares(w, units) {
  const u = units.reduce((a, b) => b.area > a.area ? b : a), N = 88, h = 3.3, core = soft(u.ring, N, 3), nor = core.map((_, i) => { const a = core[(i + N - 1) % N], b = core[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), pos = [], col = [], c = new THREE.Color();
  const quad = (a, b, d, e, k) => { c.set(k); for (const p of [a, b, d, a, d, e]) { pos.push(...p); col.push(c.r, c.g, c.b); } }; w.block(core, -4, 30 * h, '#e9ebea', flats(), '#d9dbd9');
  for (let f = 1; f <= 30; f++) { const y = f * h, red = f > 28, K = red ? '#c8232b' : '#f3f4f2', out = core.map((p, i) => { let o = 1.75 + .35 * Math.sin(f * .33 + i * .29); for (let q = 0; q < 4; q++) { const m = (q + .5) * N / 4 + 3.2 * Math.sin(f * .24 + q * 1.7), d = ((i - m + N * 1.5) % N) - N / 2; o -= 1.6 * Math.exp(-d * d / 3); } return [p[0] + nor[i][0] * o, p[1] + nor[i][1] * o]; });
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = out[i], b = out[j], d = core[i], e = core[j], y0 = y - .35, y1 = y + .55; quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], K); quad([b[0], y1, b[1]], [a[0], y1, a[1]], [d[0], y1, d[1]], [e[0], y1, e[1]], K); quad([a[0], y0, a[1]], [b[0], y0, b[1]], [e[0], y0, e[1]], [d[0], y0, d[1]], red ? K : '#e2e3e0'); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); w.add(g); w.put({ x: 4858, z: -3326, yaw: .75 }, [box(9, 3, 6, 0, 30 * h + 1.5, 0, '#e4e6e4')]);
  for (const v of units) if (v !== u && v.h < 58) { w.block(v.ring, -2, 3.7, '#e9ebea', flats(), '#7f9160'); for (const F of sides(v.ring)) w.put(F, [box(F.w + .8, .3, .9, 0, 3.8, 0, '#f3f4f2')]); } // the garden pavilions; the map gives them the height of the tower
}
