import { Sheet, GLASS, box, cap, drum, flat, rod, front } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/once.js';
import { PORTA, REALIA, RENAISSANCE, HYATT } from './skylinePlan.js';
/* The towers of L'Hospitalet that are seen from far off: Toyo Ito's two red ones and Jean Nouvel's hotel by the Plaça d'Europa, and the Hyatt
   with its dome by the Gran Via. Outlines from the Catastro, heights as published, the rest by eye. */
const tall = (W, h, dress) => { const s = new Sheet(W, h, 48); s.tall = true; dress(s); return s; };

/** Porta Fira: a red stem of three soft lobes that swells and turns as it rises, ribbed from foot to crown. */
function porta(w) {
  const [x, z] = PORTA, TOP = 113, N = 72, K = 24;
  const at = (i, k) => { const t = k / K, a = i / N * Math.PI * 2, r = (13.5 + 5 * t * t) * (1 + .13 * t * Math.cos(3 * a - t * 2.4)); return [x + Math.cos(a) * r, t * TOP - (k ? 0 : 3), z + Math.sin(a) * r]; };
  const normal = (a, b) => { const l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1; return [(b[2] - a[2]) / l, 0, (a[0] - b[0]) / l]; };
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) {
    const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
    w.add(flat(q, normal(q[0], q[1]), i % 2 ? '#b92d33' : '#93222a'));
  }
  for (let k = 2; k < K; k++) for (let i = 1; i < N; i += 4) { const a = at(i, k), b = at(i + 1, k), o = p => [x + (p[0] - x) * 1.004, p[1], z + (p[2] - z) * 1.004]; w.add(flat([o(a), o(b), o([b[0], b[1] + 1.5, b[2]]), o([a[0], a[1] + 1.5, a[2]])], normal(a, b), '#2c3440')); }
  w.cap(Array.from({ length: N }, (_, i) => { const p = at(i, K); return [p[0], p[2]]; }), TOP, '#6d1b21');
}

/** Torre Realia: a plain glass slab, and beside it the red core that climbs it in one winding outline. */
function realia(w) {
  const { slab, core } = REALIA, TOP = 112;
  const glass = tall(9, 8, s => { s.r(0, 0, 9, 8, '#c6ced2'); for (const y of [0, 4]) { s.r(0, y + .5, 9, 3.2, GLASS); for (let i = 0; i < 6; i++) s.r(i * 1.5, y + .5, .08, 3.2, '#aab6bd'); } });
  w.block(slab, -3, TOP, '#c6ced2', glass, '#8b9396');
  const K = 28, mid = core.reduce((a, p) => [a[0] + p[0] / core.length, a[1] + p[1] / core.length], [0, 0]);
  const ring = k => core.map(([x, z]) => { const s = 1 + .14 * Math.sin(k / K * 7); return [mid[0] + (x - mid[0]) * s, mid[1] + (z - mid[1]) * s]; });
  for (let k = 0; k < K; k++) { const a = ring(k), b = ring(k + 1), y = k / K * (TOP + 4), Y = (k + 1) / K * (TOP + 4); a.forEach((p, i) => { const j = (i + 1) % a.length, l = Math.hypot(a[j][0] - p[0], a[j][1] - p[1]) || 1; w.add(flat([[p[0], y, p[1]], [a[j][0], y, a[j][1]], [b[j][0], Y, b[j][1]], [b[i][0], Y, b[i][1]]], [(a[j][1] - p[1]) / l, 0, (p[0] - a[j][0]) / l], i % 2 ? '#b4272e' : '#a11f27')); }); }
  w.cap(ring(K), TOP + 4, '#6d1b21');
}

/** The hotel of the Plaça d'Europa: a dark square shaft, its windows scattered so that they draw palm fronds in white. */
function renaissance(w) {
  const { ring } = RENAISSANCE, TOP = 105, side = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]);
  const face = new Sheet(side, TOP, 18); face.r(0, 0, side, TOP, '#2b3136');
  for (let y = 4; y < TOP - 3; y += 3.6) for (let x = 1; x < side - 1; x += 2.4) face.r(x, y, 1.5, 2.3, GLASS);
  for (const [cx, cy, R] of [[side * .34, 74, 17], [side * .72, 42, 14], [side * .28, 20, 10]]) {
    face.line([[cx - R * .15, cy - R * 1.3], [cx, cy]], .7, '#e9ecea');
    for (let i = 0; i < 11; i++) { const a = -.45 + i * (Math.PI + .9) / 10, mx = cx + Math.cos(a) * R * .55, my = cy + Math.sin(a) * R * .55 + 1.5; face.line([[cx, cy], [mx, my], [cx + Math.cos(a) * R, cy + Math.sin(a) * R * .85]], .9, '#e9ecea'); }
  }
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, 0, (a[0] - b[0]) / l]; w.tri(face, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], TOP, b[1]], [a[0], TOP, a[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], n); });
  w.block(ring, -3, 0, '#2b3136'); w.cap(ring, TOP, '#3a4044');
}

/** The Hyatt, once the Hesperia: two pale walls of windows, and on a neck above the roof the glass saucer that was a restaurant. */
function hyatt(w) {
  const { ring, mid } = HYATT, TOP = 98;
  const wall = tall(6, 7, s => { s.r(0, 0, 6, 7, '#d8d6cf'); for (const y of [0, 3.5]) s.r(0, y + .8, 6, 2, GLASS); for (let i = 0; i < 4; i++) s.r(i * 1.5, 0, .2, 7, '#d8d6cf'); });
  w.block(ring, -3, TOP, '#d8d6cf', wall, '#9a9a94');
  const [x, z] = mid; w.add(drum(3.4, 3.4, 6, x, TOP, z, '#c3c6c4', 16), drum(5, 11, 2.5, x, TOP + 6, z, '#d5d8d6', 32), drum(11, 11, 1.4, x, TOP + 8.5, z, '#50707f', 32), cap(11, 5.5, x, TOP + 9.9, z, '#7fa0ad', 32), rod([x, TOP + 15, z], [x, TOP + 22, z], .25, '#c3c6c4', .1, 6), box(2, .4, 2, x, TOP + 15.3, z, '#c3c6c4'));
}

/* Fira Gran Via: halls in upright ribs of pale metal, and over the walkway beside them a white roof that waves. */
const ribs = once(() => { const s = new Sheet(6, 6, 60); s.tall = true; s.r(0, 0, 6, 6, '#c9ced0'); for (let i = 0; i < 12; i++) s.r(i * .5, 0, .2, 6, i % 3 ? '#aeb5b9' : '#dfe3e4'); return s; });
export function firaHall(w, units) {
  w.clad(units, ribs(), u => u.h).roofs(units, u => u.h, '#b4babc');
}
/** The walkway's roof, drawn once for the four halls: along the west row, as wide and as high as the eye takes it to be. */
export function firaWalk(w, units) {
  firaHall(w, units);
  const [a, b] = [[-2641, 2826], [-2484, 3196]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, N = 80;
  const at = (i, side) => { const t = i / N * L, off = side * 5 + 3.2 * Math.sin(t / 17); return [a[0] + ux * t - uz * off, 17.5 + 1.3 * Math.sin(t / 11 + side), a[1] + uz * t + ux * off]; };
  for (let i = 0; i < N; i++) { const q = [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)]; w.add(flat(q, [0, 1, 0], '#eef0ee'), flat([...q].reverse().map(([x, y, z]) => [x, y - .35, z]), [0, -1, 0], '#cfd3d1')); }
  for (let i = 2; i < N; i += 5) for (const side of [-1, 1]) { const [x, y, z] = at(i, side * .8); w.add(rod([x, -3, z], [x, y - .3, z], .22, '#e3e5e3', .22, 8)); }
}

/* Bellvitge hospital: a tall block in bands of pale concrete and dark windows, with a landing place for helicopters on its highest roof. */
const wards = once(() => { const s = new Sheet(6, 3.05, 70); s.tall = true; s.r(0, 0, 6, 3.05, '#d9cdb6').r(0, .95, 6, 1.45, '#4a3f36'); for (let i = 0; i < 4; i++) s.r(i * 1.5 + .08, 1.03, 1.34, 1.29, GLASS); return s.r(0, 0, 6, .18, '#b8a98e'); });
export function bellvitge(w, units) {
  w.clad(units, wards(), u => u.h).roofs(units, u => u.h, '#a8a296');
  const top = units.reduce((a, u) => u.h > a.h || u.h === a.h && u.area > a.area ? u : a);
  if (top.h < 45) return;
  const y = top.h + top.base - w.base; w.add(drum(8, 8, .5, top.x, y, top.z, '#6f7a70', 32), box(1, .1, 6, top.x - 2.2, y + .55, top.z, '#f2f2ee'), box(1, .1, 6, top.x + 2.2, y + .55, top.z, '#f2f2ee'), box(3.4, .1, 1, top.x, y + .55, top.z, '#f2f2ee'));
}

/* The hermitage of Santa Maria de Bellvitge: whitewashed, under a tiled ridge, with an arched door and a bell in the gable's little wall. */
const wash = once(() => new Sheet(4, 6, 80).r(0, 0, 4, 6, '#eee6d4').stains(10, .07).r(0, 0, 4, .6, '#b9a98c'));
const porch = once(() => new Sheet(4, 5, 90).r(0, 0, 4, 5, 'rgba(0,0,0,0)').fill(1.05, 0, 1.9, 3, 'round', '#b48a5e').fill(1.3, 0, 1.4, 2.7, 'round', '#4a2f1f').disc(2, 4, .55, '#b48a5e').disc(2, 4, .38, '#22364d'));
export function hermitage(w, units) {
  w.clad(units, wash(), u => u.h);
  const u = units.reduce((a, b) => b.area > a.area ? b : a), y = u.h + u.base - w.base;
  for (const q of units) w.ridge(q, q.h + q.base - w.base, 1.7, '#a9603f');
  // the front is the western end
  let west = null; for (const [x0, z0, x1, z1] of u.walls) { const F = front(x0, z0, x1, z1); if (F.w > 4 && (!west || F.x < west.x)) west = F; }
  if (!west) return;
  const m = porch().mat({ transparent: true, alphaTest: .5 }); m.alphaTest = .5;
  w.hang(west, porch(), -2, 2, u.base - w.base, u.base - w.base + 5, .08);
  const P = [box(2.6, 2.4, .5, 0, y + 2.4, 0, '#eee6d4'), box(2.9, .2, .7, 0, y + 3.7, 0, '#a9603f'), box(.9, 1.3, .55, 0, y + 2.3, 0, '#3a332c'), drum(.34, .14, .5, 0, y + 2, .1, '#6d5a30', 10), box(.1, .9, .1, 0, y + 4.2, 0, '#4a4a48'), box(.5, .1, .1, 0, y + 4.4, 0, '#4a4a48')];
  w.put(west, P);
}

export const TOWERS = [[PORTA, porta], [REALIA.at, realia], [RENAISSANCE.at, renaissance], [HYATT.mid, hyatt]];
