import { Sheet, GLASS, THREE, box, tint, hash } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/shapes.js';
import { outward } from '../../../src/shared/ring.js';
import { GREEN, NAVY, PALE, airy, bays, kit, plain, paneOf, shops } from './badalonaKit.js';
/* The front of Badalona from the marina to the Pont del Petroli, after photographs taken on foot in December 2026: the hotel, the blocks with
   their long balconies, the two towers and the brick mill between them, the houses over the arcade, the anisette works. Outlines and heights
   are the map's; how the panes are shared out, the depth of a balcony and what the photographs do not show are estimates. */
const AXES = { x: 6834.35, z: -6189.17, yaw: 1.0056, y: 4.6 };
const ringOf = (K, u) => u.ring.map(([x, z]) => K.back(x, z)), span = r => { const X = r.map(p => p[0]), Z = r.map(p => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; };

/* ---- the blocks by the marina: navy glass on every floor, white at the back, a grey foot with shops */
const FLOOR = 3.05, LEVEL = i => 5.1 + (i - 1) * FLOOR;
const sea = once(() => { const s = new Sheet(14, FLOOR * 4, 48); s.floors = 4; for (let f = 0; f < 4; f++) { const y = f * FLOOR; s.r(0, y, 14, 2.12, '#8c929a').r(0, y + 2.12, 14, FLOOR - 2.12, '#ddd0b0'); for (const [i, [x, w, door]] of [[.8, 2.2, 1], [4.2, .95], [6.6, .95], [8.6, 2.2, 1], [12.1, .95]].entries()) { const b = door ? .04 : .93, h = 2.1 - b; s.r(x, y + b, w, h, '#eceae4').r(x + .06, y + b + .06, w - .12, h - .12, GLASS); if (door) s.r(x + w / 2 - .03, y + b, .06, h, '#eceae4'); const k = [0, .25, .9, .5, 0][Math.floor(hash(i, f, 3) * 5)] * h; if (k) s.r(x + .06, y + b + h - k, w - .12, k, '#d9d6cd'); } } return s; });
const back = bays('#e6e4dd', 'ribbon', { seed: 4 }), foot = shops(5.1, '#a4a5a3', 3.3), hall = shops(5.1, '#a4a5a3', 2.2, '#3a3d40', 5);
export function marinaBlocks(w, units) {
  const K = kit(w, AXES), SLAB = '#e7dbc2', tower = (ring, from, to, line) => outward(ring).forEach((p, i, r) => { const q = r[(i + 1) % r.length], long = Math.abs(p[0] - q[0]) > 5; K.wall(p, q, LEVEL(from), LEVEL(to) - .05, long && (p[1] + q[1]) / 2 < line ? back() : sea()); });
  // the front one: nine floors at its west end, six at the other, that comes to a point
  const low = [[-2.4, -6.8], [47.2, -6.8], [54.8, 6.7], [1.8, 6.7]], high = [[-2.4, -6.8], [29.5, -6.8], [33.5, 6.7], [1.8, 6.7]];
  const wide = [[3.9, -6.9], [3.9, -8.3], [-4.6, -8.3], [.5, 8.2], [57.3, 8.2], [48.1, -8.3], [42.9, -8.3], [42.9, -6.9], [25.8, -6.9], [25.8, -8.3], [21, -8.3], [21, -6.9]], slim = [[3.9, -6.9], [3.9, -8.3], [-4.6, -8.3], [.5, 8.2], [35.3, 8.2], [30.3, -8.3], [21, -8.3], [21, -6.9]];
  const loop = l => [...l, l[0]];
  tower(low, 1, 7, -5); tower(high, 7, 10, -5); K.walls(low, -5, 5.1, foot());
  for (let i = 1; i <= 10; i++) { const r = i > 7 ? slim : wide; K.slab(r, LEVEL(i), .2, SLAB); if (i < 10) K.rail(loop(r), LEVEL(i) - .2, NAVY(), { tall: 1.22 }); } K.rail(loop(slim), LEVEL(10), NAVY(), { tall: .9 });
  // the one behind the garden: two wings of its own
  const west = [[-12.8, -39.8], [-8.7, -27], [17.6, -35.4], [21.3, -35.9], [20, -49.4]], east = [[20.5, -36], [59.8, -32], [61, -45.3], [19.2, -49.4]], edge = [[-14.2, -39.4], [-9.7, -25.2], [17.9, -34], [20.4, -34.5], [61.3, -30.4], [62.5, -45.2], [60.6, -45.4], [59.6, -33.2], [21.6, -36.8], [17.6, -35.2], [-8.6, -26.8], [-12.6, -39.8]], ring7 = [[19.1, -34.6], [61.3, -30.4], [62.5, -45.2], [60.6, -45.4], [59.6, -33.2], [21.6, -36.8], [20.6, -49.2], [18.9, -51.4], [17.4, -51.3]];
  tower(west, 1, 6, -42); tower(east, 1, 10, -42); K.walls(west, -5, 5.1, hall()); K.walls(east, -5, 5.1, hall());
  for (let i = 2; i <= 6; i++) { K.slab(edge, LEVEL(i), .2, SLAB); K.rail(edge.slice(0, 7), LEVEL(i) - .2, NAVY(), { tall: 1.22 }); } K.slab(west, LEVEL(6), .25, '#b9b3a8');
  for (let i = 7; i <= 10; i++) { K.slab(ring7, LEVEL(i), .2, SLAB); K.rail([ring7[8], ...ring7.slice(0, 3)], LEVEL(i) - .2, NAVY(), { tall: 1.22 }); } K.slab(east, LEVEL(10) + .1, .3, '#b9b3a8');
  for (const [x, z] of [[8, -2], [17, -3], [26, 0], [28, -43], [38, -41], [50, -39]]) K.box('#c9c5bc', x, x + 4, LEVEL(10), LEVEL(10) + 2.6, z - 2, z + 2);
  // the foot they share, with the garden on it
  const feet = units.filter(u => K.height(u) < 9); K.clad(feet, () => hall(), { floor: 5.1 }); K.roofs(feet, '#8f9a6c');
  // before the shops: planters of concrete and closed parasols
  for (const [a, b] of [[21, 38], [40, 53]]) { for (let x = a; x < b; x += 3) { K.box('#b4b3ae', x, x + 2.8, 0, .85, 13.6, 14.3); K.box('#5f7a3d', x + .1, x + 2.7, .8, 1.15, 13.7, 14.2); } for (let x = a + 1.5; x < b; x += 3.6) { K.pole('#d9d9d6', x, 11.6, 0, 3, .04); K.pole('#efece4', x, 11.6, 1, 2.8, .2, .06, 8); } }
}

/* ---- the hotel: a white tower with staggered panes over a foot of slanting panels */
const JOINT = '#a9adb2', WHITE = '#e4e5e7';
const panes = once(() => { const s = new Sheet(12.96, 13.6, 60), P = 3.4; s.floors = 4; s.r(0, 0, 12.96, 13.6, WHITE); for (let r = 0; r < 4; r++) { for (const y of [r * P, r * P + .55]) s.r(0, y, 12.96, .05, JOINT); for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) { const x = f * .81 + i * 1.62 + .1, y = r * P + .4 + f * 1.6, e = (i + f) % 2, q = (a, b, c, d, k) => { const g = s.g; g.fillStyle = k; g.beginPath(); g.moveTo(x + a, y + 1.35); g.lineTo(x + b, y + 1.35); g.lineTo(x + c, y); g.lineTo(x + d, y); g.fill(); }; e ? q(-.04, .84, .74, .28, '#9ea3a9') : q(.2, .8, .92, -.06, '#9ea3a9'); e ? q(.06, .78, .66, .36, GLASS) : q(.28, .72, .84, .06, GLASS); } } return s; });
const wide = once(() => { const s = new Sheet(6.6, 13.6, 60); s.floors = 4; s.r(0, 0, 6.6, 13.6, WHITE); for (let r = 0; r < 4; r++) { s.r(0, r * 3.4, 6.6, .05, JOINT); for (let i = 0; i < 4; i++) s.r(i * 1.65 + .2, r * 3.4 + .8, 1.15, 1.75, '#8f949a').r(i * 1.65 + .32, r * 3.4 + .86, 1, 1.6, GLASS); } return s; });
const slants = once(() => { const s = new Sheet(16.32, 14.5, 60); s.floors = 1; s.r(0, 0, 16.32, 14.5, WHITE); for (const [f, [a, b]] of [[4, 7.2], [7.5, 10.6], [11, 14]].entries()) { s.r(0, a - .24, 16.32, .2, '#c3c6ca').r(0, a - .1, 16.32, .08, '#f4f5f5'); for (let i = -1; i < 13; i++) { const x = i * 1.36, k = hash(i, f, 6) < .4; s.line([[x, b], [x + .6, a]], k ? .1 : .035, k ? '#ffffff' : JOINT); } } s.r(0, .2, 16.32, 3.3, '#c9c3b2'); for (let i = 0; i < 8; i++) if (hash(i, 8) < .65) s.r(i * 2.04 + .1, .2, 1.84, 3.2, GLASS); return s; });
const lobby = once(() => { const s = new Sheet(7.4, 14.8, 50).r(0, 0, 7.4, 14.8, GLASS); s.floors = 1; for (let x = 0; x < 7.4; x += 1.85) s.r(x, 0, .08, 14.8, '#e6e8ea'); for (const y of [3.7, 7.4, 11.1]) s.r(0, y, 7.4, .1, '#e6e8ea'); return s; });
const clay = once(() => { const s = new Sheet(8, 10, 50).r(0, 0, 8, 10, WHITE); for (const y of [.1, 3.6, 7.1]) { s.r(0, y, 8, 2.9, '#8a4a34'); for (let x = 0; x < 8; x += .6) s.r(x, y, .04, 2.9, '#74402c'); s.r(1, y, 4.2, 2.9, GLASS); for (let x = 1; x < 5.3; x += 1.4) s.r(x, y, .07, 2.9, '#dfe2e5'); } return s; });
export function marinaHotel(w, units) {
  const K = kit(w, AXES), tall = units.filter(u => u.h > 25), low = units.filter(u => u.h <= 25);
  K.clad(tall, F => F.w < 1 ? wide() : Math.abs(Math.sin(F.yaw - AXES.yaw)) > .7 ? wide() : panes(), { floor: 3.4 }); K.roofs(tall, '#cfd1d3'); K.clad(low, () => slants(), { floor: 14.5, foot: 0 }); K.roofs(low, '#9a978c');
  K.wall([-69.5, -21.6], [-60.5, -24.4], -3, 15.6, lobby(), { n: [-.3, -1] }); K.box('#eceded', -61, -60.2, -3, 15.6, -25.4, -24.4);
  // the hedge on the roof of the foot and the white rim under it
  for (let i = 0; i < 24; i++) { const t = i / 24; K.box('#4f6a35', -60 + 27 * t, -58.7 + 27 * t, 11.5, 12.4 + hash(i, 4) * .5, -24.2 - 8.5 * t, -23 - 8.5 * t); }
  // the porch on the square: four pillars, a deep beam, a court of clay-coloured slats behind
  K.box('#eceded', -50.6, -30.2, 10.2, 11.5, 7.4, 8.3); K.box('#eceded', -51.6, -31.2, 11.35, 11.5, 3.5, 7.5); K.box('#5b2f22', -51, -31, 10, 10.1, 3.9, 7.5); for (const x of [-50.2, -43.9, -37.5, -31.2]) K.box('#eceded', x - .5, x + .5, 0, 10.3, 7.4, 8.3); K.box('#dcdcda', -50.6, -30.4, 0, 1.3, 7.8, 8.3); K.box('#8d6f5e', -56, -31, 1.1, 1.2, -14, 7.6);
  K.wall([-39.2, -14], [-31, 7.4], 1.2, 11.4, clay(), { n: [-1, .3] }); K.wall([-55, -14], [-39.2, -14], 1.2, 11.4, clay(), { n: [0, 1] });
  // over the harbour: glass behind long slats
  for (const [a, b, n] of [[[-80.6, 8.3], [-50.6, 8.5], [0, 1]], [[-85.4, -6.2], [-80.7, 8.3], [-1, .3]]]) { K.wall(a, b, -3, 12, lobby(), { n }); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let h = 1.2; h < 12; h += .46) K.put(box(l, .08, .3, 0, 0, 0, '#8e5442').rotateY(-t).translate((a[0] + b[0]) / 2 + n[0] * .2, h, (a[1] + b[1]) / 2 + n[1] * .2)); }
}

/* ---- the two towers: a tray of green glass round each floor, a blade of wall through all of them, an arcade */
const cream = bays('#d6c9ae', 'door', { floor: 2.95, seed: 2 }), silver = bays('#c9c6bd', 'door', { floor: 2.95, seed: 8 }), brick = once(() => { const s = new Sheet(4, 4, 80); s.floors = 1.35; s.r(0, 0, 4, 4, '#b5ad9c'); return s.stone('#b5ad9c', .32, .125, 'rgba(120,112,98,.5)', 0, 0, 4, 4, .08); });
const store = shops(4.4, '#b3ab9a', 3, '#3a3733', 6);
const pair = (list, blades) => (w, units) => {
  const K = kit(w, AXES), tall = units.filter(u => u.h > 20), low = units.filter(u => u.h <= 20), tray = tall.reduce((a, u) => { const [x0, x1, z0, z1] = span(ringOf(K, u)), s = (x1 - x0) * (z1 - z0); return s > a[0] ? [s, u] : a; }, [0])[1], rest = tall.filter(u => u !== tray), ring = ringOf(K, tray), H = K.height(tray), foot = 5, n = Math.round((H - foot) / 2.95), pl = (H - foot) / n, cores = rest.map(u => ringOf(K, u));
  for (const u of rest) { const r = ringOf(K, u), h = K.height(u); K.walls(r, foot, h, list(), (h - foot) / pl / 4); K.walls(r, -5, foot, brick()); } K.roofs(rest, '#b7aea0');
  const free = airy(ring, cores).filter(([a, b]) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.2 && !blades.some(([x0, x1, z0, z1]) => x > x0 - .3 && x < x1 + .3 && z > z0 - .3 && z < z1 + .3); });
  for (let i = 0; i <= n; i++) { K.slab(ring, foot + i * pl, .26, '#eae5da'); if (i < n) for (const [a, b] of free) K.rail([a, b], foot + i * pl, GREEN()); }
  for (const [x0, x1, z0, z1, side] of blades) { K.box('#d9c8ab', x0, x1, -5, H + 1.6, z0, z1); side ? K.box('#c97a60', x1, x1 + .14, foot - 1, H + .6, z0, z1 - .3) : K.box('#c97a60', x0 + .3, x1, foot - 1, H + .6, z1, z1 + .14); }
  for (const [a, b] of free) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 4) continue; const m = Math.max(2, Math.round(l / 5)); for (let i = 0; i < m; i++) { const t = (i + .5) / m, x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * .7, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * .7; K.box(i % 2 ? '#d9cbad' : '#cfc2a6', x - .45, x + .45, -4, foot - .2, z - .45, z + .45); } }
  K.clad(low, () => store(), { floor: 4.4 }); K.roofs(low, '#a89f90'); for (const u of low) { const [x0, x1, z0, z1] = span(ringOf(K, u)); if (x1 - x0 > 15) K.rail([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], K.height(u), PALE(), { tall: 1 }); }
};
export const westTower = pair(cream, [[72.6, 76.4, -5.7, -3.9], [80.4, 82.2, 3, 7.75, 1]]), eastTower = pair(silver, [[177, 181, -6.3, -4.7], [170.6, 172.3, 3.8, 7.45, 1]]);

/* ---- the mill of ochre brick, with its garnet porch */
const arches = once(() => { const s = new Sheet(12, 7.4, 70); s.floors = 2; s.stone('#9a6a40', .3, .1, 'rgba(84,58,38,.55)', 0, 0, 12, 7.4, .14).stains(20, .08); for (let i = 0; i < 4; i++) for (const y of [0, 3.7]) { const x = i * 3 + 1.5; s.fill(x - 1.02, y + .5, 2.04, 2.65, 'round', '#ad7d4e').fill(x - .75, y + .55, 1.5, 2.35, 'round', '#6e5b45').fill(x - .69, y + .6, 1.38, 2.24, 'round', GLASS).r(x - .04, y + .6, .08, 2.2, '#6e5b45').r(x - .7, y + 1.5, 1.4, .07, '#6e5b45'); } for (const y of [3.5, 7.2]) s.r(0, y, 12, .16, '#b58a5e'); return s; });
export function mill(w, units) {
  const K = kit(w, AXES), RED = '#5a2c25', ROOF = '#4a4542'; for (const u of units) { const r = ringOf(K, u), [x0, x1, z0, z1] = span(r), h = K.height(u); if (z1 > -20) continue; K.walls(r, 0, h, arches(), h / 7.4); K.walls(r, -5, 0, brick()); K.box('#e0d6c4', x0 - .3, x1 + .3, h, h + .3, z0 - .3, z1 + .3);
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[z0, 0], [z1, 0], [(z0 + z1) / 2, 3]].map(([z, y]) => new THREE.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, h + .3, 0); K.put(tint(g, ROOF)); }
  const x0 = 118.6, x1 = 133, z0 = -30, z1 = -18.3; for (const x of [x0, x1 - .4]) for (let z = z1 - .4; z > z0; z -= 5.4) K.box(RED, x, x + .4, -4, 7.6, z, z + .4);
  const gable = new THREE.Shape([[x0 - .6, 7.1], [x1 + .6, 7.1], [x1 + .6, 7.6], [(x0 + x1) / 2, 11.2], [x0 - .6, 7.6]].map(p => new THREE.Vector2(...p))); gable.holes.push(new THREE.Path([[x0 + .4, 7.5], [(x0 + x1) / 2, 10.6], [x1 - .4, 7.5]].map(p => new THREE.Vector2(...p)))); K.put(tint(new THREE.ExtrudeGeometry(gable, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), RED));
  for (const h of [3.6, 6.6]) K.box(RED, x0 + .4, x1 - .4, h, h + .2, z0, z0 + 5); K.wall([x0 + 1, z0 + .1], [x1 - 1, z0 + .1], 0, 7, store(), { n: [0, 1] });
}

/* ---- the houses over the arcade: white floors, sliding screens, and the ones behind them */
const beige = bays('#ddcfb1', 'door', { floor: 2.8, brick: .3, seed: 5 }), dark = bays('#6d6a68', 'door', { floor: 2.8, seed: 9 }), red = bays('#ab4f30', 'door', { brick: .3, seed: 3 }), ribbons = bays('#ddcfb1', 'ribbon', { brick: .3, seed: 6 }), small = bays('#ddcfb1', 'small', { brick: .3, seed: 7 }), light = once(() => { const s = new Sheet(4, 4, 80); s.floors = 1.35; return s.stone('#d9cbad', .32, .125, 'rgba(150,138,112,.5)', 0, 0, 4, 4, .06); });
const louvre = c => once(() => { const s = new Sheet(1.5, 2.6, 70).r(0, 0, 1.5, 2.6, c); for (let y = 0; y < 2.6; y += .11) s.r(0, y, 1.5, .045, 'rgba(0,0,0,.32)'); return s.r(0, 0, .05, 2.6, 'rgba(255,255,255,.4)').r(1.45, 0, .05, 2.6, 'rgba(255,255,255,.4)'); });
const mixed = once(() => { const s = new Sheet(12, 12.2, 48); s.floors = 4; s.r(0, 0, 12, 12.2, '#3a3533'); for (let f = 0; f < 4; f++) { for (let i = 0; i < 8; i++) { const x = i * 1.5, y = f * 3.05, k = hash(f * 8 + i, 6); if (k > .4) { s.r(x + .03, y + .1, 1.44, 2.7, '#55504d'); for (let q = 0; q < 22; q++) s.r(x + .03, y + .1 + q * .12, 1.44, .05, '#3b3735'); } else { s.r(x, y + .1, 1.5, 2.7, k > .28 ? '#9c332a' : GLASS).r(x, y + .1, 1.5, 1, '#a9c0c4'); } } s.r(0, f * 3.05 + 2.8, 12, .25, '#dedad1'); } return s; });
const shade = shops(4.8, '#d9cba8', 3.4, '#4a3f36', 4), VIEW = paneOf('#90a5ac');
/** A row over the arcade from x0 to x1: `lean` tilts its pillars, `wallTo` closes the arcade from there on. */
const arcade = (K, x0, x1, z0, z1, screen, lean, closed = x1) => {
  const top = 23.8, n = 6, pl = (top - 5) / n, zf = z1 - 1.5, c = Math.round((x1 - x0) / 1.55), W = (x1 - x0) / c; K.wall([x0 + .2, zf], [x1 - .2, zf], 5, top, dark(), { n: [0, 1], rows: n / 4 }); K.wall([x0, z0], [x0, zf], 5, top, light(), { n: [-1, 0] }); K.wall([x1, z0], [x1, zf], 5, top, light(), { n: [1, 0] }); for (const x of [x0, x1 - .35]) K.box('#d9cbad', x, x + .35, 5, top + .3, z0, z1 - .1);
  for (let i = 0; i <= n; i++) { K.box('#ecebe7', x0 - .1, x1 + .1, 5 + i * pl - .26, 5 + i * pl, z0, z1); if (i === n) break; K.rail([[x0, z1 - .12], [x1, z1 - .12]], 5 + i * pl, VIEW()); for (let q = 0; q < c; q++) if (hash(Math.floor(q / 2), i, Math.round(x0)) > .42) K.wall([x0 + q * W + .02, z1 - .25], [x0 + (q + 1) * W - .02, z1 - .25], 5 + i * pl, 5 + (i + 1) * pl - .27, screen, { n: [0, 1], rows: 1 }); }
  K.wall([x0, z0 + .1], [x1, z0 + .1], 0, 4.75, shade(), { n: [0, 1], rows: 1 }); if (closed < x1) { K.wall([closed, z1 - .5], [x1, z1 - .5], 0, 4.75, shade(), { n: [0, 1], rows: 1 }); K.wall([closed, z0], [closed, z1 - .5], 0, 4.75, light(), { n: [-1, 0] }); }
  for (let x = x0 + .5; x < closed; x += 5.2) K.put(box(1, 8.7, 1, 0, 0, 0, '#cfc2a6').rotateX(lean).translate(x, .4, z1 - .9));
};
const body = (K, units) => { K.clad(units, (F, u) => K.height(u) > 19 ? beige() : light(), { floor: 2.8 }); K.roofs(units, '#b7aea0'); };
/** What the map has under the drawn row is left out, or its edges would come through the balconies. */
const behind = (K, units, z) => units.filter(u => K.height(u) < 19 || span(ringOf(K, u))[3] < z);
const greys = louvre('#93979a'), mauve = louvre('#77707f'), dusk = louvre('#6f6f72');
export function greyRow(w, units) { const K = kit(w, AXES); body(K, behind(K, units, -6)); arcade(K, 295, 344.4, -8.3, -4.3, greys(), .35, 336); }
export function mauveRow(w, units) {
  const K = kit(w, AXES), OAK = '#a89372', S = '#cfc2a6', zf = -4.9, zm = -8.75; body(K, behind(K, units, -6)); arcade(K, 379.2, 425, -9.3, -4.2, mauve(), 0);
  // the pergola of wood beside it, and the passage under it
  K.box(OAK, 364.2, 379.3, 5.6, 6.25, zf - .2, zf + .2); K.box(OAK, 366, 379.3, 5.6, 6.1, zm, zm + .25); K.pole('#efdcae', 364.6, zf, -4, 5.6, .28, .28, 18); for (const x of [366.4, 371.4, 375.8]) K.box(S, x - .5, x + .5, -4, 5.6, -6.9, -5.2); for (let x = 371.6; x < 379.2; x += .95) K.box(OAK, x - .06, x + .06, 5.95, 6.2, zm, zf - .2); for (let z = zm + .3; z < zf - .3; z += .42) K.box(OAK, 371.4, 379.3, 6.2, 6.26, z, z + .12); K.box(OAK, 366, 371.4, 5.35, 5.55, zm, zf - .4); K.wall([366.9, zm], [370.8, zm], 0, 5.3, plain('#3a3733')(), { n: [0, 1] });
}
export function duskRow(w, units) { const K = kit(w, AXES); body(K, behind(K, units, -6)); arcade(K, 463.2, 507, -10, -4.9, dusk(), 0); }
const rear = pick => (w, units) => { const K = kit(w, AXES); K.clad(units, pick, { floor: 2.95, foot: 4 }); for (const u of units) K.walls(ringOf(K, u), -4, 4, shade(), 1); K.roofs(units, '#b7aea0'); };
const across = F => Math.abs(F.a[1] - F.b[1]) > Math.abs(F.a[0] - F.b[0]);
export const redHouse = (w, units) => { const K = kit(w, AXES); rear(() => red())(w, units); for (const u of units) if (K.height(u) > 20) for (const [a, b] of airy(ringOf(K, u), units.filter(v => v !== u && K.height(v) > 20).map(v => ringOf(K, v)))) if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 5) for (let h = 6.95; h < K.height(u) - 2; h += 2.95) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l, p = (t, o) => [a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + nz * o]; K.slab([p(.1, 0), p(.1, 1.2), p(.9, 1.2), p(.9, 0)], h, .2, '#ecebe7'); K.rail([p(.1, 0), p(.1, 1.2), p(.9, 1.2), p(.9, 0)], h, VIEW()); } };
export const screens = rear(F => F.w < 3 ? light() : across(F) ? mixed() : small()), banded = rear(F => F.w < 3 ? light() : ribbons());

/* ---- the anisette works: a long cream wall with its name on it, saw teeth, a brick chimney */
const lime = plain('#ecdcb4', 12, 6, 20), name = once(() => { const s = new Sheet(34, 4.3, 55); s.r(0, 0, 34, 4.3, '#ecdcb4'); for (const [t, x, h, w0] of [['ANIS', 5.6, 3.1, 9.2], ['DEL', 12.8, 1.9, 3.8], ['MONO', 24.2, 4, 17.6]]) for (let d = 7; d >= 0; d--) s.text(t, x + d * .035, .25 + h * .5 - d * .012, h, d ? '#2a2220' : '#b3202c', '900 1px "Arial Black", Arial, sans-serif', w0); return s; });
const medal = once(() => { const s = new Sheet(2.7, 2.7, 90).r(0, 0, 2.7, 2.7, '#ecdcb4').disc(1.35, 1.35, 1.3, '#a9a18b').disc(1.35, 1.35, 1.14, '#cfc6ac'); for (const r of [.88, 1.08]) s.ring(1.35, 1.35, r, .05, '#8e866f'); return s.disc(1.35, 1.2, .42, '#978f78').disc(1.35, 1.75, .28, '#978f78'); });
export function anisette(w, units) {
  const K = kit(w, AXES), WALL = '#ecdcb4', ROOF = '#a8573a'; K.clad(units, () => lime(), { floor: 6 }); K.roofs(units, '#b98b6a');
  const a = [572.2, 8.3], b = [633.9, 7.2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, on = (s, o) => [a[0] + ux * s - uz * o, a[1] + uz * s + ux * o], turn = -Math.atan2(uz, ux);
  K.wall(on(0, .06), on(l, .06), -1, 9.1, lime(), { n: [0, 1] }); K.wall(on(21, .12), on(55, .12), 2.8, 7.1, name(), { n: [0, 1], rows: 1 });
  const p = on(0, .05), g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [16, 0], [11, 2.2], [9.6, 3.4], [6.6, 3.4], [0, 1.2]].map(q => new THREE.Vector2(...q))), { depth: 9, bevelEnabled: false }).translate(0, 0, -9).rotateY(turn).translate(p[0], 9.1, p[1]); K.put(tint(g, WALL)); K.put(box(16, 13, 9, 8, 2.6, -4.5, WALL).rotateY(turn).translate(p[0], 0, p[1]));
  K.wall(on(6.75, .1), on(9.45, .1), 9.3, 12, medal(), { n: [0, 1], rows: 1 }); for (const s of [3, 13]) { const q = on(s, .08); K.put(box(1.6, .6, .06, 0, 0, 0, '#35312d').rotateY(turn).translate(q[0], 8, q[1])); }
  for (let i = 0; i < 4; i++) { const x = 574 + i * 13; K.put(tint(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [12.6, 0], [0, 3.6]].map(q => new THREE.Vector2(...q))), { depth: 30, bevelEnabled: false }).translate(x, 4.2, -46), ROOF)); }
  K.pole('#a8613f', 583, -5, 0, 27, 1.45, .95, 20); K.box('#9a5536', 581.2, 584.8, 0, 3.4, -6.8, -3.2); for (let y = 5; y < 27; y += 3.4) { const r = 1.5 - y / 54; K.pole('#4a4542', 583, -5, y, y + .14, r, r, 20); } K.pole('#8c4f33', 583, -5, 26.4, 27.1, 1.1, 1.15, 20);
}
