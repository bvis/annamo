import { Sheet, GLASS, THREE, box, ball, rod, tint, hash, drum, flat } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { FLIGHTS, GUELL, SQUARE, frame } from './steps.js';
import { once } from '../../../src/landmarks/once.js';
/* The way into Park Güell: two gatehouses with roofs like icing, the double stairs with the salamander, the hall of columns, and on
   its roof the square with the long bench. Places from the city's map and aerial photograph, the rest by eye. */
const RUBBLE = '#9c8a6b', WHITE = '#efeadc', SAND = '#d8c39a';
const TILES = ['#2f6f9f', '#e3b63a', '#3f8f6a', '#c9553a', '#f1ecdf', '#7fb3c8', '#efe6cf', '#8a5a9a', '#f4f0e6'];
const stones = (s, x0, y0, w, h, c = RUBBLE) => { s.r(x0, y0, w, h, '#6f5638'); const col = new THREE.Color(), hsl = {}; new THREE.Color(c).getHSL(hsl); for (let y = y0, j = 0; y < y0 + h; y += .26, j++) for (let x = x0 - hash(j, 3) * .5, i = 0; x < x0 + w; i++) { const l = .22 + hash(i, j, 4) * .42, a = Math.max(x0, x); s.r(a, y + .02, Math.min(x0 + w, x + l - .03) - a, .23, '#' + col.setHSL(hsl.h + (hash(i, j) - .5) * .02, hsl.s * .9, hsl.l * (.82 + hash(j, i) * .36)).getHexString()); x += l; } return s; };
/** Broken tile: little shards of the given colors. */
const shards = (s, x0, y0, w, h, cols, n, size) => { const g = s.g; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); for (let i = 0; i < n; i++) { const x = x0 + hash(i, 1, 11) * w, y = y0 + hash(i, 2, 11) * h, r = size * (.6 + hash(i, 4, 11) * .8); g.fillStyle = cols(x, y, hash(i, 3, 11)); g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.257 + hash(i, 5) * 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } g.restore(); return s; };
const lodge = once(() => {
  const s = stones(new Sheet(4.4, 8, 90), 0, 0, 4.4, 8), hole = (x, y, w, h) => { const g = s.g; for (const [e, c] of [[.3, WHITE], [.16, '#b5563c'], [.08, WHITE], [0, GLASS]]) { g.fillStyle = c; g.beginPath(); g.roundRect(x - e, y - e, w + e * 2, h + e * 2, .35 + e); g.fill(); } s.r(x + w / 2 - .04, y, .08, h, '#4c3a2a').r(x, y + h * .6, w, .07, '#4c3a2a'); };
  hole(1.5, 1, 1.4, 2); hole(1.6, 4.9, 1.2, 1.9); return s;
});
const rubble = once(() => { const s = stones(new Sheet(5, 5, 60), 0, 0, 5, 5); s.tall = true; return s; });
const coping = once(() => { const s = new Sheet(8, 3.4, 70); stones(s, 0, 0, 8, 2.5); s.r(0, 2.4, 8, 1, '#efe9da'); shards(s, 0, 2.4, 8, 1, (x, y, k) => (Math.floor(x / 1) % 2 ? ['#b9432f', '#c9553a', '#a83a2a'] : ['#f3eee2', '#e4ddcb', '#fffaf0'])[k * 3 | 0], 900, .09); return s; });
const mosaic = once(() => { const s = new Sheet(12, 1.6, 120); s.r(0, 0, 12, 1.6, '#e9e2d0'); return shards(s, 0, 0, 12, 1.6, (x, y, k) => { const p = Math.floor(x / 1.5) * 3 % 7; return k < .34 ? '#f3eee1' : TILES[(p + (k * 9 | 0) % 3 + (y > .8 ? 1 : 0)) % 9]; }, 5200, .075); });
const pale = once(() => { const s = new Sheet(3, 3, 60); s.r(0, 0, 3, 3, '#e7e2d3'); s.tall = true; return shards(s, 0, 0, 3, 3, (x, y, k) => ['#f5f2e8', '#dcd5c3', '#eae5d8', '#cfd8d6'][k * 4 | 0], 900, .1); });

/** Points at even distances round a ring, `n` of them, and its length. */
const even = (r, n) => { const c = [0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; c.push(c[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); const L = c[r.length], o = []; for (let k = 0, i = 0; k < n; k++) { const d = k / n * L; while (c[i + 1] < d) i++; const t = (d - c[i]) / (c[i + 1] - c[i] || 1), p = r[i], q = r[(i + 1) % r.length]; o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return [o, L]; };
const centre = r => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
/** A rubble house on any outline, and over it a roof that swells and closes, set with brown and white tile. */
function gatehouse(w, ring, y0, h, rise) {
  const [cx, cz] = centre(ring), up = y => y - w.base, N = 60, col = new THREE.Color(), [pts, L] = even(ring, N), at = i => pts[i], n = Math.round(L / 4.4);
  let turn = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % N]; turn += p[0] * q[1] - q[0] * p[1]; }); // one sheet runs on round the house
  for (let i = 0; i < N; i++) { const [a, b] = [pts[i], pts[(i + 1) % N]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = turn > 0 ? 1 : -1, u = k => -s * k / N * n; for (const [lo, hi, v0, v1] of [[y0 - 3, y0, 0, .02], [y0, y0 + h, 0, 1]]) w.tri(lodge(), [[a[0], up(lo), a[1]], [b[0], up(lo), b[1]], [b[0], up(hi), b[1]], [a[0], up(hi), a[1]]], [[u(i), v0], [u(i + 1), v0], [u(i + 1), v1], [u(i), v1]], [s * (b[1] - a[1]) / l, 0, -s * (b[0] - a[0]) / l]); }
  const rows = [[1.02, -.1], [1.14, .1], [1.17, .5], [1.08, .9], [.94, 1.15], [.84, 1.7], [.72, 2.1 + rise * .3], [.55, 1.8 + rise * .62], [.36, 1.7 + rise * .85], [.16, 1.6 + rise * .97], [.001, 1.6 + rise]], P = (i, k) => { const [x, z] = at(i % N); return [cx + (x - cx) * rows[k][0], up(y0 + h + rows[k][1]), cz + (z - cz) * rows[k][0]]; };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) {
    const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], e = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), f = new THREE.Vector3(...q[3]).sub(new THREE.Vector3(...q[0])), n = e.cross(f).normalize(), out = n.x * (q[0][0] - cx) + n.z * (q[0][2] - cz) + n.y * (k > 1 ? 3 : 0);
    if (out < 0) { n.negate(); q.reverse(); } const edge = k < 4; col.set(edge ? (i + k) % 2 ? '#f2ece0' : '#a65a3c' : hash(i, k, 6) < .3 ? '#efe7d6' : ['#9c6b48', '#ab7a55', '#8a5c40'][hash(k, i) * 3 | 0]); w.add(flat(q, n.toArray(), '#' + col.getHexString()));
  }
  return [cx, up(y0 + h + 1.6 + rise), cz];
}
/** A chimney or finial in the shape of a red mushroom with white spots. */
const mushroom = (x, y, z, k) => { const P = [drum(.55 * k, .42 * k, 1.5 * k, x, y - .5 * k, z, WHITE, 12), tint(new THREE.SphereGeometry(1, 16, 7, 0, 7, 0, Math.PI * .55).scale(1.05 * k, .95 * k, 1.05 * k).translate(x, y + 1 * k, z), '#b5432f'), ball(.2 * k, x, y + 2 * k, z, WHITE)]; for (let i = 0; i < 9; i++) { const a = i * .698, t = i % 2 ? .75 : .3; P.push(ball(.15 * k, x + Math.sin(a) * Math.cos(t) * 1.03 * k, y + (1 + Math.sin(t) * .93) * k, z + Math.cos(a) * Math.cos(t) * 1.03 * k, WHITE)); } return P; };

function hall(w, up) {
  const { floor, top } = GUELL, P = [], C = GUELL, W = 14, slab = top - 1.7;
  P.push(box(W * 2 + 1, 5, 12, 0, up(floor - 2.5), -3.4, '#cfc4ab'));
  for (let a = -W; a < W; a += 2) for (let d = -14.4; d < 2; d += 1.64) { // the paving climbs with the hill at the back
    const V = (a, d) => { const p = frame(C, a, d); return [p.x, up(Math.max(floor + .02, H(p.x, p.z) + .4)), p.z]; }; w.add(flat([V(a, d), V(a, d + 1.64), V(a + 2, d + 1.64), V(a + 2, d)], [0, 1, 0], '#cfc4ab'));
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { if (j && (i + j) % 5 === 4) continue; const x = -12.6 + i * 3.6, z = -.9 - j * 3.7, y = up(floor), h = slab - floor, r = j ? .62 : .7; P.push(drum(r, r * .96, 1.8, x, y, z, '#f2eee3', 18), drum(r * .97, r * .8, h - 2.7, x, y + 1.8, z, '#d9cba9', 18), drum(r * .85, r * 1.5, .5, x, y + h - .9, z, '#d9cba9', 18), box(r * 3, .4, r * 3, x, y + h - .2, z, '#d9cba9')); if (j < 3 && i < 7) P.push(tint(new THREE.SphereGeometry(1.25, 14, 6, 0, 7, 0, Math.PI / 2).rotateX(Math.PI).scale(1, .28, 1).translate(x + 1.8, up(slab), z - 1.85), i % 3 ? WHITE : TILES[(i + j) % 9])); }
  P.push(box(W * 2 + 1.6, .55, 3, 0, up(slab + .3), -.4, '#d9cba9'), box(W * 2 + .8, .95, 2.6, 0, up(slab + 1), -.6, SAND), box(W * 2 + 2, .25, 3.4, 0, up(top - .1), -.3, '#e7dcc0')); for (let i = 0; i < 15; i++) P.push(box(.5, .8, .2, -13.3 + i * 1.9, up(slab + 1), .75, '#cbb88f')); for (const x of [-9, -3, 3, 9]) P.push(ball(.42, x, up(slab + .95), 1.05, '#cdbb95', 1, 1, 1.2)); // lion heads that spout the rain
  P.push(box(W * 2, slab - floor, .4, 0, up((slab + floor) / 2), -14.4, '#5f5645'), box(W * 2 + .4, .3, 15, 0, up(slab + .15), -7.4, '#ebe5d5')); w.put(C, P);
}
function square(w, up) {
  const { top } = GUELL, n = SQUARE.length;
  w.cap(SQUARE, up(top), SAND);
  for (let x = -752; x < -684; x += 4) for (let z = -3602; z < -3540; z += 4) { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const p = SQUARE[i], q = SQUARE[j]; if ((p[1] > z + 2) !== (q[1] > z + 2) && x + 2 < (q[0] - p[0]) * (z + 2 - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } if (!c || Math.max(H(x, z), H(x + 4, z), H(x, z + 4), H(x + 4, z + 4)) < top - .3) continue; const V = (a, b) => [a, up(Math.max(top, H(a, b) + .22)), b]; w.add(flat([V(x, z), V(x, z + 4), V(x + 4, z + 4), V(x + 4, z)], [0, 1, 0], SAND)); }
  for (let i = 0; i < n - 1; i++) { const [a, b] = [SQUARE[i], SQUARE[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L]; const s = N[0] * ((a[0] + b[0]) / 2 + 712) + N[2] * ((a[1] + b[1]) / 2 + 3557) < 0 ? -1 : 1; w.tri(rubble(), [[a[0], up(132), a[1]], [b[0], up(132), b[1]], [b[0], up(top), b[1]], [a[0], up(top), a[1]]], [[0, 0], [L / 5, 0], [L / 5, 3.44], [0, 3.44]], N.map(v => v * s)); }
  // the bench winds along the open side: a scalloped line, pushed in and out every few metres
  const line = [...SQUARE.slice(13), ...SQUARE.slice(0, 4)], pts = []; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / .7); for (let k = 0; k < m; k++) pts.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, (a[1] - b[1]) / L, (b[0] - a[0]) / L]); }
  let run = 0; const at = (p, i, o) => { const s = p[2] * (-712 - p[0]) + p[3] * (-3557 - p[1]) > 0 ? 1 : -1, d = 1.4 + .95 * Math.sin(i * .7 / 5.6 * Math.PI * 2) + o; return [p[0] + p[2] * s * d, p[1] + p[3] * s * d]; }, Y = [0, .45, .5, .5, 1.1, 1.15, 0], O = [.75, .75, .6, .1, -.12, -.3, -.3], UV = [0, .2, .3, .5, .8, .9, 1];
  for (let i = 0; i < pts.length - 1; i++) { const len = Math.hypot(at(pts[i + 1], i + 1, 0)[0] - at(pts[i], i, 0)[0], at(pts[i + 1], i + 1, 0)[1] - at(pts[i], i, 0)[1]) / 12; for (let k = 0; k < 6; k++) { const V = (j, m) => { const q = at(pts[j], j, O[m]); return [q[0], up(top + Y[m]), q[1]]; }, q = [V(i, k), V(i + 1, k), V(i + 1, k + 1), V(i, k + 1)], e = new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), f = new THREE.Vector3(...q[3]).sub(new THREE.Vector3(...q[0])), N = e.cross(f).normalize(), c = at(pts[i], i, k > 4 ? 9 : -9), m = N.x * (q[0][0] - c[0]) + N.z * (q[0][2] - c[1]) + N.y * 4; if (m < 0 && Math.abs(N.y) < .9 || N.y < -.5) N.negate(); w.tri(k > 4 ? pale() : mosaic(), q, [[run, UV[k]], [run + len, UV[k]], [run + len, UV[k + 1]], [run, UV[k + 1]]], N.toArray()); } run += len; }
}
/** Between the two flights: a pool with rocks, the round shield with the snake's head, and the salamander itself. */
function stairs(w, up) {
  for (const f of FLIGHTS.slice(2, 4)) { const P = []; let d0 = 0, level = f.y[0]; for (let i = 1; i < f.y.length; i++) if (level - f.y[i] > .15 || i === f.y.length - 1) { const d = i * .5; P.push(box(f.w, 1, d - d0, 0, up(level - .5), (d + d0) / 2, '#d9d0ba')); d0 = d; level = f.y[i]; } w.put(f, P);
    const out = f === FLIGHTS[2] ? -1 : 1; for (let i = 0; i < f.y.length - 1; i += 6) { const b = Math.min(f.y.length - 1, i + 6), L = (b - i) * .5, y = f.y[i], F = frame(f, out * (f.w / 2 + .5), i * .5 + L / 2); w.put(F, [box(.9, 6, L, 0, up(y - 1.2), 0, '#b7a58a'), box(1.1, .35, L, 0, up(y + 1.9), 0, WHITE)]); w.hang({ ...F, x: F.x - Math.cos(F.yaw) * out * .46, z: F.z + Math.sin(F.yaw) * out * .46, yaw: F.yaw - out * Math.PI / 2 }, i / 6 % 2 ? mosaic() : pale(), -L / 2, L / 2, up(y - 1.2), up(y + 1.75), .01, [0, 0, .3, 1]); }
  }
  const P = [], Y = d => { const y = FLIGHTS[2].y, i = Math.max(0, Math.min(y.length - 1, (d - 2.5) * 2 | 0)); return up(y[i]); };
  P.push(box(28, 1, 2.6, 0, up(GUELL.floor - .5), 1.2, '#d9d0ba')); for (const [a, b, h] of [[3, 9, .5], [11, 18.5, .4], [20, 25.5, .3], [25.5, 29, -.9]]) { const y = Y(a) + h; w.block([[-2.6, a], [2.6, a], [2.6, b], [-2.6, b]].map(([u, d]) => { const q = frame(GUELL, u, d); return [q.x, q.z]; }), y - 7, y, RUBBLE, rubble()); P.push(box(5.5, .3, b - a + .3, 0, y + .05, (a + b) / 2, WHITE), box(4.3, .25, b - a - 1, 0, y + .16, (a + b) / 2, a >= 20 ? '#3d6f78' : '#6d8a4a')); }
  { const y = Y(20) + .6; for (let i = 0; i < 9; i++) P.push(ball(.45 + hash(i, 2) * .5, (hash(i, 3) - .5) * 3, y + .1, 21 + hash(i, 4) * 3.6, '#8d7452', 1, .9, 1, 8)); }
  { const y = Y(11) + .8; P.push(tint(new THREE.CylinderGeometry(1.15, 1.15, .35, 24).rotateX(1.2).translate(0, y + .7, 17.4), '#d9b23a')); for (let i = 0; i < 4; i++) P.push(tint(new THREE.BoxGeometry(.22, 1.7, .1).rotateX(-.37).translate(-.66 + i * .44, y + .76, 17.6), '#b9382c')); P.push(ball(.42, 0, y + .55, 18.1, '#7a8a4a', 1, .8, 1.2)); }
  { // the salamander, head down the hill
    const y = Y(11) + .65, skin = i => ['#2f6f9f', '#e08a2e', '#3f8f9a', '#e3b63a', '#4f9a6a', '#d9743a'][i % 6], B = (r, x, h, z, i, a = 1, b = .75, c = 1.1) => P.push(ball(r, x, y + h, z, skin(i), a, b, c, 12));
    for (let i = 0; i < 13; i++) { const t = i / 12, r = t < .55 ? .2 + t * .75 : .62 - (t - .55) * .5; B(r, .35 * Math.sin(t * 5), .42, 12.3 + t * 3.1, i * 5); } B(.38, 0, .55, 15.7, 3, 1, .7, 1.25); for (const s of [-1, 1]) { for (const [z, k] of [[13.5, 1], [14.9, 2]]) P.push(rod([s * .4, y + .45, z], [s * 1, y + .5, z + .25], .15, skin(k), .12, 6), rod([s * 1, y + .5, z + .25], [s * 1.15, y + .05, z + .55], .12, skin(k + 2), .1, 6)); P.push(ball(.09, s * .24, y + .78, 15.95, '#1c1c1c')); } }
  w.put(GUELL, P);
}
export function parkGuell(w, units) {
  const up = y => y - w.base, right = units.filter(u => u.x > -656).reduce((a, u) => u.area > a.area ? u : a), left = Array.from({ length: 22 }, (_, i) => { const t = i / 22 * Math.PI * 2, p = frame({ x: -665.6, z: -3488, yaw: Math.atan2(.62, .78) }, 6.6 * Math.cos(t), 4.3 * Math.sin(t) * (1 + .12 * Math.cos(2 * t))); return [p.x, p.z]; });
  { const [x, y, z] = gatehouse(w, right.ring, H(right.x, right.z), 9.4, 3.4); w.add(...mushroom(x, y, z, 1.5), ...mushroom(x + 3.2, y - 1.8, z - 2.4, .8)); }
  { const [x, y, z] = gatehouse(w, left, H(-665.6, -3488), 7.6, 2.6), T = [x - 1.6, y - 1.6, z + 1.2]; w.add(...mushroom(x + 2.6, y - 1.2, z - 2.1, .9));
    // the tall tower in blue and white squares, with the four-armed cross
    for (let k = 0; k < 13; k++) for (let i = 0; i < 12; i++) { const r = 1.55 - k * .055 + .12 * Math.sin(k * .9), R = 1.55 - (k + 1) * .055 + .12 * Math.sin((k + 1) * .9), a = i * Math.PI / 6, b = a + Math.PI / 6, V = (r, t, h) => [T[0] + Math.sin(t) * r, T[1] + h, T[2] + Math.cos(t) * r]; w.add(flat([V(r, a, k * 1.1), V(r, b, k * 1.1), V(R, b, k * 1.1 + 1.1), V(R, a, k * 1.1 + 1.1)], [Math.sin((a + b) / 2), .05, Math.cos((a + b) / 2)], (i + k) % 2 ? '#eef0ec' : '#4f7fa6')); }
    w.add(drum(1.15, .5, 1.6, T[0], T[1] + 14.2, T[2], '#e9e4d6', 12), ball(.55, T[0], T[1] + 16, T[2], WHITE), rod([T[0], T[1] + 16, T[2]], [T[0], T[1] + 18.6, T[2]], .14, WHITE), box(1.5, .4, .4, T[0], T[1] + 17.8, T[2], WHITE), box(.4, .4, 1.5, T[0], T[1] + 17.8, T[2], WHITE), box(.4, 1.3, .4, T[0], T[1] + 18, T[2], WHITE)); }
  hall(w, up); square(w, up); stairs(w, up);
  for (let a = -9; a < 9; a += 3) for (let d = 28; d < 40; d += 3) { const V = (a, d) => { const p = frame(GUELL, a, d); return [p.x, up(H(p.x, p.z) + .3), p.z]; }; w.add(flat([V(a, d), V(a, d + 3), V(a + 3, d + 3), V(a + 3, d)], [0, 1, 0], '#d3c7ad')); } // the forecourt
  // the wall along the street under its red and white coping, with the park's name in round shields
  for (const [a, b] of [[[-672.6, -3478.8], [-700, -3456.8]], [[-610, -3531], [-637.6, -3508.8]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 4), ux = (b[0] - a[0]) / n, uz = (b[1] - a[1]) / n, yaw = Math.atan2(-uz, ux); for (let i = 0; i < n; i++) { const x = a[0] + ux * (i + .5), z = a[1] + uz * (i + .5), F = { x, z, yaw: Math.sin(yaw) * .62 + Math.cos(yaw) * .78 < 0 ? yaw + Math.PI : yaw }, y = up(H(x, z)) + .1, l = L / n; w.hang(F, coping(), -l / 2, l / 2, y - .8, y + 2.6, .31, [0, 0, .5, 1]).hang({ ...F, yaw: F.yaw + Math.PI }, coping(), -l / 2, l / 2, y - .8, y + 2.6, .31, [0, 0, .5, 1]); w.put(F, [box(l, 3.4, .6, 0, y + .9, 0, WHITE), ...(i % 3 === 1 ? [tint(new THREE.CylinderGeometry(.85, .85, .74, 20).rotateX(Math.PI / 2).translate(0, y + 2.5, 0), WHITE), tint(new THREE.CylinderGeometry(.62, .62, .8, 20).rotateX(Math.PI / 2).translate(0, y + 2.5, 0), i % 2 ? '#b9432f' : '#2f6f9f')] : [])]); } }
}
