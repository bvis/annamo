import { Sheet, GLASS, THREE, flat, front, box, rod, tint, hash, sides, walls } from './kit.js';
import { drum, spire, ball } from '../../../../src/landmarks/kit.js';
import { strips, columns, around } from '../../../../src/landmarks/shapes.js';
/* What group b draws itself: a mosaic dome on columns, round arenas and the painted bays no description covers. */
const once = make => { let s; return () => s ??= make(); };
const circle = (x, z, r, n = 20) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });

/** A dome of broken tiles: every pair of triangles takes one of the colors, ribs run up it. */
function dome(x, y, z, r, h, colors, rib, n = 24) {
  const g = new THREE.SphereGeometry(1, n, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, h, r).translate(x, y, z).toNonIndexed(), p = g.attributes.position, C = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { c.set(colors[Math.floor(hash(Math.floor(i / 6), 7) * colors.length)]); for (let j = 0; j < 3; j++) C.set([c.r, c.g, c.b], (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const out = [g];
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, at = t => [x + Math.cos(a) * r * Math.cos(t) * 1.02, y + h * Math.sin(t) * 1.02, z + Math.sin(a) * r * Math.cos(t) * 1.02]; for (let i = 0; i < 4; i++) out.push(rod(at(i * .38), at((i + 1) * .38), .13, rib, .13, 4)); }
  return out;
}

/* ---------------- La Rotonda, Adolf Ruiz i Casamitjana 1906-1918: ochre stucco over stone, a wavy painted gable along the top, and the
   round corner tower with its open crown of columns, green and gold pinnacles and a thin white spire. */
const OCHRE = '#d99f3f', CARVED = '#e3d9c4', PINK = '#e8d3c0';
const scrolls = (s, x, y, w, h, n) => { for (let i = 0; i < n; i++) s.ring(x + .12 + hash(i, 3) * (w - .24), y + .12 + hash(i, 4) * (h - .24), .06 + hash(i, 5) * .08, .03, ['#b9766a', '#8f9a6f', '#c49a55'][i % 3]); };
const towerWall = once(() => { const s = new Sheet(3.5, 4.1, 80).r(0, 0, 3.5, 4.1, OCHRE).stains(6, .05); s.fill(.85, .42, 1.8, 3.2, 'round', CARVED).win(1.05, .45, 1.4, 2.85, { top: 'low', edge: null, cols: 2, rows: 4, bar: '#a9b09a' }); s.disc(1.75, 3.5, .2, CARVED); s.tall = true; return s; });
const towerFoot = once(() => new Sheet(3.5, 4.4, 80).stone('#b9ac94', .9, .45, 'rgba(60,45,25,.3)', 0, 0, 3.5, 4.4).fill(.5, .5, 2.5, 3.4, 'round', CARVED).win(.7, .6, 2.1, 3.1, { top: 'round', edge: null, cols: 3, rows: 3, bar: '#4a4238', sill: 0 }).r(0, 4.1, 3.5, .3, CARVED));
const towerHead = once(() => { const s = new Sheet(3.5, 1.9, 80).r(0, 0, 3.5, 1.9, PINK).r(0, 0, 3.5, .18, CARVED).r(0, 1.7, 3.5, .2, CARVED); scrolls(s, 0, .2, 3.5, 1.5, 70); return s; });
const gableSheet = once(() => { const s = new Sheet(5, 2.2, 70).r(0, 0, 5, 2.2, PINK); scrolls(s, 0, .1, 5, 1.6, 60); s.disc(2.5, 1.3, .42, CARVED).disc(2.5, 1.3, .28, GLASS).r(0, 0, 5, .16, CARVED); return s; });
/** The wavy top of a front: one low bow every five metres, a pinnacle between them. */
function gables(w, F, y) {
  const n = Math.max(1, Math.round(F.w / 5)), d = F.w / n, c = Math.cos(F.yaw), s = Math.sin(F.yaw), at = (u, v, out) => [F.x + u * c + out * s, v, F.z - u * s + out * c];
  for (let i = 0; i < n; i++) { const x = -F.w / 2 + i * d, pts = [[0, 0], [1, 0], [1, .35], [.82, .6], [.68, .9], [.5, 1], [.32, .9], [.18, .6], [0, .35]];
    w.tri(gableSheet(), pts.map(([t, v]) => at(x + t * d, y - .5 + v * 2, .08)), pts.map(([t, v]) => [t, v * 2 / 2.2]), [s, 0, c]);
    w.put(F, pts.slice(2, -1).map((p, k) => { const q = pts[k + 3]; return rod([x + p[0] * d, y - .5 + p[1] * 2, .08], [x + q[0] * d, y - .5 + q[1] * 2, .08], .12, CARVED, .12, 4); }));
    w.put(F, [box(.32, 1.6, .32, x, y + .8, .05, CARVED), spire(.24, 1, x, y + 1.6, .05, CARVED, 6)]); }
}
export function rotonda(w, units) {
  const main = units.reduce((a, u) => u.area > a.area ? u : a), up = main.base - w.base, X = -1984.7, Z = -3154.6, R = 5.6;
  for (const u of units) if (u.h < 25) for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (F.w < 3 || lo > u.h - 2 || Math.hypot(F.x - X, F.z - Z) < R + 2) continue; gables(w, F, u.base - w.base + u.h); }
  const y1 = up + 19.6, y2 = y1 + 1.9;
  walls(w, circle(X, Z, R, 16), towerFoot(), up, up + 4.4); walls(w, circle(X, Z, R, 16), towerFoot(), up - 4.4, up);
  walls(w, circle(X, Z, R - .05, 16), towerWall(), up + 4.4, y1); walls(w, circle(X, Z, R, 16), towerHead(), y1, y2);
  const P = [];
  for (const y of [up + 4.4, up + 8.5]) { // the two round balconies
    P.push(drum(R + .2, R + 1, .45, X, y - .35, Z, CARVED, 16), drum(R + 1, R + 1, .15, X, y + .1, Z, CARVED, 16));
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = X + Math.cos(a) * (R + .9), z = Z + Math.sin(a) * (R + .9), b = (k + 1) / 40 * Math.PI * 2; P.push(rod([x, y + .2, z], [x, y + 1.25, z], .03, '#4b5148', .03, 3), rod([x, y + 1.25, z], [X + Math.cos(b) * (R + .9), y + 1.25, Z + Math.sin(b) * (R + .9)], .05, '#4b5148', .05, 3)); } }
  P.push(drum(R + .45, R + .45, .35, X, y2, Z, CARVED, 16));
  const y3 = y2 + .35, H = 5.2, C = 3.7; // the open crown
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2, x = X + Math.cos(a) * C, z = Z + Math.sin(a) * C, b = (k + 1.5) / 8 * Math.PI * 2, nx = X + Math.cos(b) * C, nz = Z + Math.sin(b) * C, mx = (x + nx) / 2, mz = (z + nz) / 2;
    P.push(...columns(1, x, 0, y3, H, .3, z, PINK, CARVED), rod([x, y3 + 1, z], [nx, y3 + 1, nz], .08, '#8fa0a0', .08, 4), box(.35, .9, .35, x, y3 + .45, z, CARVED),
      rod([x, y3 + H + .3, z], [nx, y3 + H + .3, nz], .32, '#3f7a55', .32, 6), rod([x, y3 + H + .65, z], [nx, y3 + H + .65, nz], .14, '#d9b13b', .14, 4),
      rod([x, y3 + H + .6, z], [mx, y3 + H + 1.9, mz], .14, '#d9b13b', .1, 4), rod([mx, y3 + H + 1.9, mz], [nx, y3 + H + .6, nz], .14, '#d9b13b', .1, 4), ball(.24, mx, y3 + H + 2, mz, '#3f7a55'),
      drum(.24, .24, 1, x, y3 + H + .5, z, '#3f7a55', 6), spire(.22, 1.9, x, y3 + H + 1.5, z, '#2f6647', 6), ball(.16, x, y3 + H + 2.5, z, '#d9b13b'),
      rod([x, y3 + H + .6, z], [X, y3 + H + 3, Z], .16, '#8a7648', .16, 4)); }
  P.push(drum(C - .1, C - .1, .12, X, y3 + H + .1, Z, '#6e5b45', 8, Math.PI / 8), drum(1.1, .5, 1.3, X, y3 + H + 2.6, Z, '#e9e2cf', 8), spire(.55, 2.6, X, y3 + H + 3.9, Z, '#f1ece0', 8), ball(.34, X, y3 + H + 6.6, Z, '#efe9da'), drum(.75, .75, .25, X, y3 + H + 3.8, Z, '#d9b13b', 8));
  w.add(...P);
}

/* ---------------- Palau Blaugrana, 1971: a round hall under a crown of scalloped concrete shells, glass beneath their arches, a beige
   concrete fascia and dark red walls at the foot; the name on a blue board and three flagpoles at the porch. */
const blauWall = once(() => { const s = new Sheet(4.8, 6.4, 70).r(0, 0, 4.8, 6.4, '#6d2c38').stains(8, .08); s.r(0, 2.4, 4.8, 2, '#2b2f34').r(.1, 2.5, 4.6, 1.8, GLASS); for (let i = 0; i <= 4; i++) s.r(i * 1.17, 2.4, .08, 2, '#d5d3cc'); return s.r(0, 4.4, 4.8, 2, '#c2b59b').r(0, 4.4, 4.8, .14, '#8d8270').r(0, 6.25, 4.8, .15, '#8d8270').r(0, 0, .12, 4.4, '#c2b59b'); });
const clerestory = once(() => { const s = new Sheet(4, 5, 50).r(0, 0, 4, 5, '#a9a193'); for (let y = 0; y < 2.2; y += .45) for (let x = (y * 7) % 1; x < 4; x += 1) s.r(x, y, .03, .45, 'rgba(50,45,35,.35)'); s.r(0, 2.4, 4, 2.6, GLASS); for (let i = 0; i <= 6; i++) s.r(i * .66, 2.4, .07, 2.6, '#c9c6bd'); return s.r(0, 2.25, 4, .2, '#8d8270'); });
export function blaugrana(w, units) {
  const main = units.reduce((a, u) => u.area > a.area ? u : a), up = main.base - w.base, ring = main.ring, n = ring.length;
  const cx = ring.reduce((a, p) => a + p[0], 0) / n, cz = ring.reduce((a, p) => a + p[1], 0) / n, N = 10, M = 8, rim = around(ring, [cx, cz], N * M), at = k => rim.map(p => [cx + (p[0] - cx) * k, cz + (p[1] - cz) * k]);
  for (const u of units) { const b = u.base - w.base, h = u === main ? 6.4 : 4.6; walls(w, u.ring, blauWall(), b, b + h); walls(w, u.ring, blauWall(), b - 5, b); if (u !== main) w.cap(u.ring, b + h - .03, '#b4ac9c'); }
  w.cap(ring, up + 6.35, '#b4ac9c');
  const arch = k => Math.sin(Math.PI * (k % M) / M) ** .7, eave = k => up + 8.6 + 3.4 * arch(k), mid = k => up + 12.2 + 1.4 * arch(k), S = clerestory(), D = at(.92);
  D.forEach((a, k) => { const j = (k + 1) % D.length, b = D[j], l = Math.hypot(a[0] - b[0], a[1] - b[1]), top = i => eave(i) + (mid(i) - eave(i)) * .25 - .1;
    let nx = b[1] - a[1], nz = a[0] - b[0]; if (nx * (a[0] - cx) + nz * (a[1] - cz) < 0) { nx = -nx; nz = -nz; } const L = Math.hypot(nx, nz);
    w.tri(S, [[a[0], up + 6.3, a[1]], [b[0], up + 6.3, b[1]], [b[0], top(j), b[1]], [a[0], top(k), a[1]]], [[k * l / 4, 0], [(k + 1) * l / 4, 0], [(k + 1) * l / 4, (top(j) - up - 6.3) / 5], [k * l / 4, (top(k) - up - 6.3) / 5]], [nx / L, 0, nz / L]); });
  strips(w, at(1.02), at(.68), eave, mid, k => Math.floor(k / M) % 2 ? '#b9b6ad' : '#c6c3ba'); strips(w, at(.68), at(.3), mid, up + 14.2, '#c9cac5'); w.cap(at(.3), up + 14.2, '#d3d4cf'); w.add(drum(6, 4.5, 1, cx, up + 14.1, cz, '#dcddd8', 16));
  const E = at(1.02); E.forEach((a, k) => { const j = (k + 1) % E.length, b = E[j]; w.add(rod([a[0], eave(k), a[1]], [b[0], eave(j), b[1]], .55, '#6f675a', .55, 4)); if (k % M === 0) w.add(box(1, eave(k) - up - 5.6, 1, a[0], up + 6 + (eave(k) - up - 6) / 2, a[1], '#8d8578')); });
}
const crest = once(() => new Sheet(2, 2.2, 80).r(0, 0, 2, 2.2, '#c2b59b').shape([[.15, 1.9], [1.85, 1.9], [1.8, .8], [1, .1], [.2, .8]], '#edbb00').shape([[.3, 1.75], [1.7, 1.75], [1.66, .86], [1, .3], [.34, .86]], '#004d98').r(.55, .5, .24, .75, '#a50044').r(1.02, .35, .24, .9, '#a50044').r(.3, 1.25, .7, .5, '#f4f1e8').r(.58, 1.25, .14, .5, '#c8102e').r(.3, 1.43, .7, .14, '#c8102e').r(1, 1.25, .7, .5, '#edbb00').r(1.12, 1.25, .1, .5, '#c8102e').r(1.36, 1.25, .1, .5, '#c8102e'));
/** The crest and the flagpoles at the porch's front `F`, around the place u along it. */
export function blauPorch(w, F, u, y) {
  w.hang(F, crest(), u - 1, u + 1, y + 4.9, y + 7.1, .24);
  w.put(F, [-4, 0, 4].map(x => rod([u + x, y + 4.6, .6], [u + x, y + 13, .6], .07, '#e4e4e0', .05, 5)));
}

/* ---------------- Palau de Gel, 1971: a low ice hall in white sheet metal over glass, the club's colors along it. */
export const gelWall = once(() => { const s = new Sheet(6, 6.4, 64).r(0, 0, 6, 6.4, '#e3e6e8'); for (let y = 3.6; y < 6.2; y += .3) s.r(0, y, 6, .06, 'rgba(70,80,95,.35)'); s.r(.2, 0, 5.6, 2.9, '#4a525a').r(.3, .1, 5.4, 2.7, GLASS); for (let i = 0; i <= 4; i++) s.r(.3 + i * 1.33, .1, .07, 2.7, '#c5ccd1'); return s.r(0, 3, 3, .5, '#004d98').r(3, 3, 3, .5, '#a50044').r(0, 6.1, 6, .3, '#8e979f').r(0, 0, .2, 3, '#cfd4d8'); });
export function gel(w, units) {
  const top = u => u.h > 6 ? u.h + .8 : 6.4;
  for (const u of units) { const b = u.base - w.base, h = top(u); walls(w, u.ring, gelWall(), b, b + h); walls(w, u.ring, gelWall(), b - 5, b); for (const q of u.holes ?? []) walls(w, q, gelWall(), b, b + h, true); w.cap(u.ring, b + h - .15, '#c3c9cc', u.holes); for (const F of sides(u.ring)) if (F.w > 1) w.put(F, [box(F.w + .2, .35, .4, 0, b + h, .02, '#eef0f1')]); }
  const main = units.reduce((a, u) => u.area > a.area ? u : a), b = main.base - w.base; // the roof's beams over the rink
  for (let i = -3; i <= 3; i++) { const x = -3443 + i * 8.6, z = 162 - i * 3.4; w.add(rod([x - 9, b + 6.6, z - 22], [x + 9, b + 6.6, z + 22], .28, '#eef0f1', .28, 4)); }
}

/* ---------------- Sant Antoni Maria Claret: the drum and tiled dome over the church's crossing, and its front. */
const drumWall = once(() => { const s = new Sheet(3.9, 6, 70).stone('#a9674a', .3, .1, 'rgba(80,35,15,.3)', 0, 0, 3.9, 6, .14); for (const x of [.65, 2.15]) s.win(x, 1.3, 1.1, 3.4, { top: 'round', edge: '#ddcba4', rim: .2, cols: 1, rows: 5, bar: '#6d5a44' }); return s.r(0, 0, 3.9, .5, '#ddcba4').r(0, 5.4, 3.9, .6, '#ddcba4'); });
/* The front, from a photograph: two buff stone turrets, brick in stripes between them, a great rose, arcades with tiled panels, a gabled
   door in the middle and a small round window over each side door. */
const STONE = '#d2ac72', LIGHT = '#e2c794';
const churchFront = once(() => { const s = new Sheet(15, 22, 60).stone('#bd6f42', .3, .1, 'rgba(90,40,15,.3)', 0, 0, 15, 22, .14);
  for (let y = 3; y < 20; y += .65) s.r(0, y, 15, .12, '#dca66a');
  const arcade = (x0, x1, y, h) => { const n = Math.round((x1 - x0) / .85), d = (x1 - x0) / n; s.r(x0, y - .25, x1 - x0, h + .55, STONE); for (let i = 0; i < n; i++) { const x = x0 + i * d + .14; s.fill(x, y, d - .28, h, 'round', '#cfd6cf'); for (let k = 0; k < 5; k++) s.ring(x + (d - .28) / 2, y + .18 + k * (h - .45) / 4, .13, .05, k % 2 ? '#3f6f8a' : '#a86a3a'); } s.r(x0, y - .35, x1 - x0, .18, LIGHT); };
  arcade(4.6, 10.4, 8.4, 2); arcade(.3, 3, 10.2, 1.9); arcade(12, 14.7, 10.2, 1.9);
  for (const [x0, x1, y] of [[.2, 3.1, 14], [11.9, 14.8, 14], [4.5, 10.5, 18.3]]) for (let x = x0; x < x1 - .5; x += .72) s.fill(x + .05, y, .6, .8, 'round', STONE).fill(x + .16, y, .38, .62, 'round', '#8a4f30');
  s.disc(7.5, 14.6, 3, STONE).rose(7.5, 14.6, 2.45, LIGHT, 12);
  for (let i = 0; i < 4; i++) { const r = 2.5 - i * .3; s.fill(7.5 - r, 0, r * 2, 3.6 + r, 'round', i % 2 ? STONE : LIGHT); } s.shape([[4.6, 5], [7.5, 7.6], [10.4, 5], [10.4, 5.5], [7.5, 8.1], [4.6, 5.5]], LIGHT).fill(6.2, 3.7, 2.6, 1.3, 'round', '#cdb890').r(6.2, 0, 2.6, 3.6, '#2f4034').r(7.45, 0, .1, 3.6, '#17211a');
  for (const x of [1.65, 13.35]) s.fill(x - 1.3, 0, 2.6, 7, 'round', STONE).disc(x, 5.2, .9, LIGHT).rose(x, 5.2, .65, STONE, 6).r(x - .7, 0, 1.4, 3, '#2f4034');
  s.stone(STONE, .9, .45, 'rgba(70,45,15,.3)', 0, 0, 4.4, .9).stone(STONE, .9, .45, 'rgba(70,45,15,.3)', 10.6, 0, 4.4, .9);
  // where the bullets of 1936 were left
  for (let i = 0; i < 40; i++) s.disc(4.6 + hash(i, 61) * 5.8, .5 + hash(i, 62) * 3.6, .03 + hash(i, 63) * .05, 'rgba(50,25,12,.55)');
  return s.stains(14, .05); });
export function claretCrown(w, units, X, Z) {
  const b = units[0].base - w.base, ring = circle(X, Z, 7.6, 16), P = [];
  walls(w, ring, drumWall(), b + 17, b + 24.5);
  P.push(drum(8.1, 8.1, .4, X, b + 24.5, Z, '#ddcba4', 16), ...dome(X, b + 24.9, Z, 7.6, 6.4, ['#9a4f38', '#a85a3f', '#8d4632', '#a05338'], '#ddcba4', 20), drum(1.7, 1.7, 3, X, b + 31, Z, '#ddcba4', 8), spire(2, 2.6, X, b + 34, Z, '#8d4632', 8), rod([X, b + 36.5, Z], [X, b + 38.8, Z], .09, '#3a3833', .09, 5), box(1.1, .16, .16, X, b + 38, Z, '#3a3833'));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P.push(drum(.35, .35, 2.2, X + Math.cos(a) * 7.8, b + 24.6, Z + Math.sin(a) * 7.8, '#ddcba4', 6), spire(.45, 1.6, X + Math.cos(a) * 7.8, b + 26.8, Z + Math.sin(a) * 7.8, '#ddcba4', 6)); }
  w.add(...P);
}
/** The church's front, standing at `F`, `y` metres over the building's floor. */
export function claretFront(w, F, y) {
  const S = churchFront(), c = Math.cos(F.yaw), sn = Math.sin(F.yaw), face = pts => w.tri(S, pts.map(([x, v]) => [F.x + (x - 7.5) * c + .25 * sn, y + v, F.z - (x - 7.5) * sn + .25 * c]), pts.map(([x, v]) => [x / 15, v / 22]), [sn, 0, c]);
  face([[0, -4], [3.8, -4], [3.8, 15], [0, 15]]); face([[11.2, -4], [15, -4], [15, 15], [11.2, 15]]); face([[3.8, -4], [11.2, -4], [11.2, 19], [7.5, 22], [3.8, 19]]);
  const P = [rod([-3.7, y + 19, .3], [0, y + 22, .3], .25, LIGHT, .25, 4), rod([0, y + 22, .3], [3.7, y + 19, .3], .25, LIGHT, .25, 4), box(.18, 1.6, .18, 0, y + 22.9, .3, LIGHT), box(.9, .18, .18, 0, y + 23.2, .3, LIGHT)];
  for (const x of [-3.7, 3.7]) { P.push(drum(1, .95, 8, x, y - 4, .1, STONE, 8), drum(.95, .85, 17, x, y + 4, .1, STONE, 8), drum(1.15, 1.15, .5, x, y + 21, .1, LIGHT, 8), drum(.8, .8, 1, x, y + 21.5, .1, STONE, 8), drum(1, 1, .3, x, y + 22.5, .1, LIGHT, 8)); for (const v of [7.6, 13]) P.push(drum(1.12, 1.12, .3, x, y + v, .1, LIGHT, 8)); }
  for (const x of [-7.2, 7.2]) P.push(box(.8, 15.4, .6, x, y + 7.7, .2, STONE), box(1, .5, .8, x, y + 15.6, .2, LIGHT));
  for (const x of [-5.5, 5.5]) P.push(box(3.4, .3, .7, x, y + 15.1, .2, LIGHT));
  w.put(F, P);
}

/* ---------------- Palau de Congressos de Catalunya, Ferrater 2000, from a photograph: pale bare concrete in blank blocks, deep horizontal
   slabs over dark glass, a dark recessed foot under a thin canopy and the name in black letters. */
const concrete = once(() => { const s = new Sheet(6, 4.8, 50).r(0, 0, 6, 4.8, '#dfd9cb').stains(8, .05); for (let x = 0; x < 6; x += 2) s.r(x, 0, .025, 4.8, 'rgba(70,60,45,.22)'); for (let y = 0; y < 4.8; y += 1.6) { s.r(0, y, 6, .025, 'rgba(70,60,45,.22)'); for (let x = .4; x < 6; x += 1) s.disc(x, y + .8, .035, 'rgba(70,60,45,.35)'); } s.tall = true; return s; });
const louvres = once(() => { const s = new Sheet(6, 1.6, 60).r(0, 0, 6, 1.6, GLASS).r(0, .55, 6, .25, 'rgba(10,15,20,.45)').r(0, .8, 6, .35, '#e6e0d2').r(0, .72, 6, .08, '#8f877a'); for (let x = 0; x < 6; x += 1.5) s.r(x, 0, .07, .72, '#3a3f42'); s.tall = true; return s; });
const darkFoot = once(() => { const s = new Sheet(4, 3.6, 50).r(0, 0, 4, 3.6, '#332b26'); for (let x = 0; x < 4; x += 1) s.r(x, 0, .05, 3.6, '#1f1a17'); return s.r(.3, 0, 1.4, 2.9, GLASS); });
const letters = once(() => new Sheet(14, 4, 60).r(0, 0, 14, 4, '#dfd9cb').text('PALAU DE CONGRESSOS', 7, 2.75, 1.25, '#1d1c1a', '700 1px Arial, sans-serif', 13.4).text('DE CATALUNYA', 7, 1.2, 1.25, '#1d1c1a', '700 1px Arial, sans-serif', 13.4));
export function congressos(w, units) {
  let best = null;
  for (const u of units) { const b = u.base - w.base, h = u.h; walls(w, u.ring, darkFoot(), b - 3.6, b);
    for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (F.w < .05 || h - lo < .2) continue; const foot = lo < .3, y0 = Math.max(lo, foot ? 3.6 : 0), n = k => Math.max(1, Math.round(F.w / k)), open = F.w > 7 && h > 8 && hash(Math.round(x0), Math.round(z0)) < .45;
      if (foot) w.hang(F, darkFoot(), -F.w / 2, F.w / 2, b, b + Math.min(3.6, h), 0, [0, 0, n(4), Math.min(1, h / 3.6)]);
      if (h > y0) { const S = open ? louvres() : concrete(); w.hang(F, S, -F.w / 2, F.w / 2, b + y0, b + h, 0, [0, y0 / S.H, n(S.W), h / S.H]); }
      if (foot && h > 4.4 && F.w > 4) w.put(F, [box(F.w + .2, .25, 1.4, 0, b + 3.6, .6, '#cfc9ba')]);
      if (open) for (let y = y0 + 1.6; y < h - .3; y += 1.6) w.put(F, [box(F.w - .4, .22, .8, 0, b + y, .4, '#e6e0d2')]);
      if (F.w > .5) w.put(F, [box(F.w + .1, .3, .3, 0, b + h, -.05, '#d8d2c4')]);
      if (!open && F.w > 16 && h > 13 && Math.sin(F.yaw) > .5 && (!best || F.w > best.F.w)) best = { F, y: b + h };
    }
    w.cap(u.ring, b + h - .03, '#c3c1ba', u.holes); }
  if (best) w.hang(best.F, letters(), -7, 7, best.y - 6, best.y - 2, .08);
}
