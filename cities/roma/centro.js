/* What is drawn by hand across the river: the Spanish Steps, arches, columns, obelisks, and the churches with
   their domes. The great monuments are open models, see monuments.js. Outlines, heights and the places of domes come from the regional map, the
   Colosseum's outline from OpenStreetMap; everything else is by eye. */
import { THREE, Sheet, drum, cap, box, ball, rod, tint, flat } from '../../src/landmarks/kit.js';
import { once } from '../../src/landmarks/once.js';
import { H } from '../../src/shared/land.js';
import { COLOSSEUM } from './facts.js';
import { circle, sidesOf } from '../../src/shared/ring.js';

export { once };
export const TRAVERTINE = '#d8ccb2', PALE = '#e4dac4', LEAD = '#8f9ba1', TILE = '#a5674a', BRONZE = '#4f5a4c', MARBLE = '#efebe0', GRANITE = '#a39a90', PINK = '#bd8670', WATER = '#54808a';
export const street = (x, z) => H(x, z, 0);
const sum = (a, f) => a.reduce((s, v) => s + f(v), 0);
export const facing = (x, z, nx, nz) => ({ x, z, yaw: Math.atan2(nx, nz) });
/** A gable: `w` wide, `h` high, `deep` from its front backwards, standing on y. */
export const gable = (w, h, deep, y, z, c) => tint(new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: false }).translate(0, y, z - deep), c);
export const column = (x, z, y, h, r, c = PALE, n = 9) => [drum(r, r * .86, h - r * 1.7, x, y + r * .7, z, c, n), box(r * 2.7, r * .7, r * 2.7, x, y + r * .35, z, c), box(r * 2.7, r, r * 2.7, x, y + h - r * .5, z, c)];
export const figure = (x, y, z, s, c) => [drum(.36 * s, .17 * s, 1 * s, x, y, z, c, 7), drum(.17 * s, .29 * s, .55 * s, x, y + 1 * s, z, c, 7), cap(.29 * s, .14 * s, x, y + 1.55 * s, z, c, 7), ball(.15 * s, x, y + 1.85 * s, z, c, 1, 1.2, 1, 6), rod([x - .26 * s, y + 1.55 * s, z], [x - .4 * s, y + .95 * s, z + .16 * s], .08 * s, c, .06 * s, 5), rod([x + .26 * s, y + 1.55 * s, z], [x + .72 * s, y + 1.75 * s, z + .2 * s], .08 * s, c, .05 * s, 5)];

// ---- domes: house, middle, radius, top and the height of the roof below, all above the street
export const DOMES = [
  [6398456, 698.3, 1384.6, 11.3, 66.9, 32.9], [7364895, 989.6, 337.2, 10.2, 63.6, 29.7], [979779, 767.5, 1566.1, 9.7, 59.9, 36.8], [8235120, 1157.8, 1384.5, 12, 59.2, 38.8], [8129300, 1541.2, 1363.6, 12, 53.7, 16.6],
  [7315921, 2665.5, 1210.7, 8.9, 50.4, 27.4], [7315921, 2702.6, 1166.5, 10, 50.4, 27.6], [8208254, -106.2, 1000.7, 7.5, 49.9, 24.7], [1257086, 273.8, 1089.7, 8.5, 47.6, 28.7], [2549673, -67.3, -173.9, 6.6, 45.8, 24.2],
  [892985, 547.2, 1655.9, 6.7, 44, 21.9], [8339926, 314.9, 848.9, 7.4, 42.5, 24.5], [472369, 874, -154.7, 11.1, 40.7, 18.8], [3182378, 1475.5, 1381.2, 8.6, 40.4, 20.2], [17745, 2045.1, 1516.3, 7.4, 39.9, 19.8],
  [5712715, 915.8, -164.1, 12.2, 39.2, 18.2], [879079, 1091.7, 1719.8, 7.5, 39.1, 18.6], [4358015, 829.6, 322.3, 5.3, 37.2, 17.2], [8707125, 880.2, 778.6, 6.1, 33.2, 20.4], [5522965, 2121.6, 350, 6.6, 32.8, 19.5],
  [5904616, 923.9, 919.5, 5.7, 32.8, 19.2], [2180548, 149.9, 1926.7, 6.7, 32.2, 22.2], [8515749, 480.3, 944.3, 9.7, 32, 15], [8603434, 708.9, 716, 6.2, 30.7, 14.5], [2350277, 891.6, -341.8, 5.9, 30.3, 17.9],
  [6945941, 1030.1, 939.1, 4.6, 28.4, 16.1], [264411, 1029.2, 1694.5, 5.8, 28.1, 19.4], [833094, -305.6, 610.6, 7.2, 28, 19.1], [2711484, 1723.7, 1241.7, 4.9, 27.9, 18.9], [3903131, 144, 1351.7, 5, 24.4, 16],
  [1207715, 2170, 2413.9, 6, 28.8, 19],
  [390704, 1588.9, 1690.3, 7.9, 44.4, 20.7], [5511332, 743.9, 1133.2, 11, 44.7, 24], [5397084, 552, 1068, 11.2, 61.2, 27.6], [1288108, 1001, 1827, 10.5, 47, 26.5], [1410269, 1430, 6114, 11.6, 72.8, 43], [2066748, 1967, 5166, 7.1, 45, 22.6],
  [5979248, 5334.4, 3767.3, 11.8, 37.5, 25.3], [8194906, 1260, -2124, 15.6, 38.8, 31.5], [8316191, -22, -3344, 9.9, 33, 21.3], [6575419, 731, -1121, 6.8, 41.7, 24.7],
];
const SYNAGOGUE = 1288108;
/** They are seen from all over town, so they stand whether or not the house below is up. */
function dome(w, [b, x, z, r, top, base]) {
  const y = street(x, z), foot = y + base - 5, wall = b % 3 ? PALE : '#d9b98c', four = b === SYNAGOGUE, spring = y + Math.max(base + 3, top - r * 1.06);
  if (four) { w.add(box(r * 1.8, spring - foot, r * 1.8, 0, 0, 0, PALE).rotateY(-.4).translate(x, (spring + foot) / 2, z), tint(new THREE.SphereGeometry(1, 4, 7, Math.PI / 4, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(r * 1.25, y + top - spring, r * 1.25).rotateY(-.4).translate(x, spring, z), '#a9b2ae'), drum(1.6, 1.6, 2.6, x, y + top - .2, z, PALE, 8), cap(1.7, 1.4, x, y + top + 2.4, z, '#a9b2ae', 8)); return; }
  w.add(drum(r * .97, r * .97, spring - foot, x, foot, z, wall, 16), drum(r * 1.05, r * 1.05, .8, x, spring - .8, z, PALE, 16), cap(r, y + top - spring, x, spring, z, LEAD, 16));
  const h = Math.min(5.5, (spring - y - base) * .62); if (h > 1.2) for (let i = 0; i < 8; i++) w.add(box(.3, h, r * .2, r * .965, 0, 0, '#333a40').rotateY((i + .5) * Math.PI / 4).translate(x, spring - 1.6 - h / 2, z));
  const t = y + top - .4, k = r * .17; w.add(drum(k, k, k * 2.4, x, t, z, wall, 8), cap(k * 1.15, k * 1.2, x, t + k * 2.4, z, LEAD, 8), box(.16, 2, .16, x, t + k * 3.6 + 1, z, BRONZE), box(.9, .16, .16, x, t + k * 3.6 + 1.3, z, BRONZE));
}

// ---- churches
const flank = [['#d9b98c', '#cdb08a'], ['#d8ccb2', '#c9bb9d'], ['#c98f68', '#d8ccb2']].map(([c, l]) => once(() => { const s = new Sheet(9, 40, 30); s.r(0, 0, 9, 40, c).stains(36, .08).r(0, 0, 9, 1.2, l).r(0, 0, 1, 40, l); for (let y = 0; y < 40; y += 13) s.win(3.9, y + 6.4, 2, 3.8, { top: 'round', edge: l, rim: .3 }).band(y + 12.2, .5, l); s.tall = true; return s; }));
const tiers = [once(() => { const s = new Sheet(24, 12, 42); s.stone(TRAVERTINE, 1.5, .7, 'rgba(70,52,30,.16)'); s.fill(10, 0, 4, 7, 'round', PALE).fill(10.5, 0, 3, 6.2, 'round', '#3c2a1c'); for (const x of [3.6, 17.4]) s.fill(x, 0, 3, 5.2, 'flat', PALE).fill(x + .4, 0, 2.2, 4.6, 'flat', '#4a3423').fill(x + .4, 6.4, 2.2, 3, 'round', '#b7a98b'); return s.stains(20, .1); }),
  once(() => { const s = new Sheet(16, 11, 42); s.stone(TRAVERTINE, 1.5, .7, 'rgba(70,52,30,.16)'); s.win(6, 1.6, 4, 6.6, { top: 'round', edge: PALE, rim: .5 }); for (const x of [1.6, 12]) s.fill(x, 1.8, 2.4, 5, 'round', '#b7a98b'); return s.stains(14, .1); })];
/** Where a church looks: the walls furthest out on that side, and how wide they are. */
function frontOf(units, [dx, dz]) {
  const l = Math.hypot(dx, dz), W = units.flatMap(u => u.walls).map(([a, b, c, d]) => ({ a, b, c, d, w: Math.hypot(c - a, d - b) })).filter(q => q.w > 1.5 && Math.abs(((q.d - q.b) * dx - (q.c - q.a) * dz) / q.w / l) > .8), out = q => ((q.a + q.c) * dx + (q.b + q.d) * dz) / 2 / l;
  if (!W.length) return null; const far = Math.max(...W.map(out)), near = W.filter(q => out(q) > far - 4), big = near.reduce((a, q) => q.w > a.w ? q : a); let nx = (big.d - big.b) / big.w, nz = -(big.c - big.a) / big.w; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
  const along = (x, z) => x * nz - z * nx, A = near.flatMap(q => [along(q.a, q.b), along(q.c, q.d)]), a = Math.min(...A), b = Math.max(...A), o = Math.max(...near.map(q => Math.max(q.a * nx + q.b * nz, q.c * nx + q.d * nz))), m = (a + b) / 2;
  return { ...facing(o * nx + m * nz, o * nz - m * nx, nx, nz), w: b - a };
}
/** Two storeys of travertine with pilasters, a gable on top: the usual face of a Roman church since the Gesù. */
function facade(w, F, W, Y) {
  const low = Y * .54, up = Y - low, n = W * .62, P = [box(W, low, 1.4, 0, low / 2, -.4, TRAVERTINE), box(n, up, 1.4, 0, low + up / 2, -.4, TRAVERTINE), box(W + .8, .9, 2.2, 0, low, -.1, PALE), box(n + .8, .8, 2.2, 0, Y, -.1, PALE), gable(n + .8, n * .2, 1.8, Y + .4, .8, PALE), box(W * .5, .3, 2.6, 0, .15, 1.4, PALE), box(W * .44, .3, 1.8, 0, .45, 1, PALE)];
  for (const x of [-.47, -.3, -.14, .14, .3, .47]) { P.push(box(W * .045, low - .6, .5, x * W, low / 2, .5, PALE)); if (Math.abs(x) < .4) P.push(box(W * .04, up - .4, .5, x * W * .96, low + up / 2, .5, PALE)); }
  for (const s of [-1, 1]) P.push(tint(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [W * .17, 0], [W * .05, up * .22], [0, up * .62]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: .9, bevelEnabled: false }).scale(s, 1, 1).translate(s * n / 2, low + .4, -.8), PALE));
  w.put(F, P); w.hang(F, tiers[0](), -W / 2, W / 2, .3, low, .36); w.hang(F, tiers[1](), -n / 2, n / 2, low, Y, .36);
}
/** `look`: which way it faces; `color`: a row of `flank`; `at`: its front, where the map does not tell; `plain`: without a front of its own. */
export const church = (b, { look = null, at = null, color = b % 3, plain = false, wide = 34 } = {}) => ({ build(w, units) {
  const D = DOMES.filter(d => d[0] === b), under = u => D.find(d => u.area < d[3] ** 2 * Math.PI * 1.6 && u.h > d[5] + 6 && Math.hypot(u.x - d[1], u.z - d[2]) < 4), T = u => { const d = under(u); return d ? d[5] : u.h; };
  w.clad(units, flank[color](), T).roofs(units, T, TILE); if (plain) return;
  const A = sum(units, u => u.area), cx = sum(units, u => u.x * u.area) / A, cz = sum(units, u => u.z * u.area) / A, F = at ?? frontOf(units, look ?? [cx - D[0][1], cz - D[0][2]]); if (!F || F.w < 6) return;
  const nave = Math.max(...units.filter(u => !under(u) && u.area > A * .12).map(u => u.h)), W = Math.min(F.w, wide); facade(w, F, W, Math.min(nave, W * 1.15));
} });
/** Entries for the lists of who draws which building: a church without a front of its own, one that looks a given way, and several buildings drawn alike. */
export const plain = (b, color) => [b, church(b, { plain: true, color })], front = (b, look, wide, color) => [b, church(b, { look, wide, color })], all = (l, v) => l.map(b => [b, v]);

// ---- bell towers: of the Middle Ages, in brick with small arches in every storey, and later ones in plaster under a small dome
const belfry = once(() => { const s = new Sheet(6, 6, 60); s.stone('#a86a4c', .4, .12, 'rgba(70,30,15,.25)', 0, 0, 6, 6, .16); for (const x of [.9, 2.5, 4.1]) s.fill(x, 1.4, 1.1, 2.9, 'round', '#2c221c').r(x - .16, 1.2, 1.4, .2, PALE); s.tall = true; return s.band(5.3, .35, PALE, .4); });
const plaster = once(() => { const s = new Sheet(5, 9, 50); s.r(0, 0, 5, 9, '#ddcba6').r(0, 0, .7, 9, PALE).r(4.3, 0, .7, 9, PALE).fill(1.6, 2.2, 1.8, 4.6, 'round', '#39332d').band(8.2, .5, PALE); s.tall = true; return s.stains(12, .1); });
export const later = { build(w, units) { w.clad(units, plaster(), u => u.h - 3); for (const u of units) { const r = Math.sqrt(u.area) * .5; w.cap(u.ring, u.h - 3, PALE); w.add(cap(r * .95, r * 1.2, u.x, u.h - 3, u.z, LEAD, 8), rod([u.x, u.h - 3 + r, u.z], [u.x, u.h + r, u.z], .1, BRONZE, .05, 5)); } } };
export const tower = { build(w, units) { w.clad(units, belfry(), u => u.h); for (const u of units) w.add(drum(Math.sqrt(u.area) * .76, .1, Math.sqrt(u.area) * .8, u.x, u.h, u.z, TILE, 4, Math.PI / 4)); } };

// ---- triumphal arches
/** A round-headed opening in a wall, for the holes of a shape: its middle, half its width, its height, and where it begins. */
export const archway = (m, r, h, from = .01) => { const p = new THREE.Path(); p.moveTo(m - r, from); p.lineTo(m - r, h - r); p.absarc(m, h - r, r, Math.PI, 0, true); p.lineTo(m + r, from); p.closePath(); return p; };
export function triumph(w, x, z, turn, L, W, Y, three, y = 0) {
  const S = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, Y], [-L / 2, Y]].map(p => new THREE.Vector2(...p))), hole = (c, r, h) => S.holes.push(archway(c, r, h, 0));
  hole(0, L * .13, Y * .56); if (three) for (const s of [-1, 1]) hole(s * L * .3, L * .066, Y * .36);
  const g = new THREE.ExtrudeGeometry(S, { depth: W, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -W / 2), F = { x, z, yaw: turn }, P = [tint(g, '#d3c6a9'), box(L + 1, .9, W + 1.2, 0, Y * .7, 0, PALE), box(L + .8, .7, W + 1, 0, Y - .3, 0, PALE)];
  for (const s of [-1, 1]) for (const k of three ? [-.47, -.2, .2, .47] : [-.42, .42]) P.push(...column(k * L, s * (W / 2 + .8), 0, Y * .68, .5, '#d9c08c'), ...(three ? figure(k * L, Y * .74, s * (W / 2 + .5), 1.3, PALE) : []));
  w.put(F, P, y);
}
const arch = (...a) => ({ open: true, build: w => triumph(w, ...a) });

/** The Basilica of Maxentius: of three naves, the vaults of one still stand. */
const vaults = { open: true, build(w) {
  const S = new THREE.Shape([[-47, 0], [47, 0], [47, 25], [-47, 25]].map(p => new THREE.Vector2(...p))), F = { x: 1875, z: 1826, yaw: -.418 };
  for (const c of [-30, 0, 30]) { const p = new THREE.Path(); p.moveTo(c - 11.5, .01); p.lineTo(c - 11.5, 11); p.absarc(c, 11, 11.5, Math.PI, 0, true); p.lineTo(c + 11.5, .01); p.closePath(); S.holes.push(p); }
  w.put(F, [tint(new THREE.ExtrudeGeometry(S, { depth: 18, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -11), '#a87f62'), box(92, 24, 1, 0, 12, -10.6, '#946a50'), ...[-30, 0, 30].flatMap(c => [-5, 0, 5].map(x => box(2.4, 4, .4, c + x, 9, -9.9, '#5a4031')))]);
} };

// ---- walls of arches: the Theater of Marcellus, the Mausoleum of Augustus
const arcades = once(() => { const s = new Sheet(5.6, 28, 44); s.stone('#b7a27f', 1.3, .6, 'rgba(60,40,20,.3)', 0, 0, 5.6, 28, .18); for (const y of [.2, 10]) { s.fill(1.2, y, 3.2, 7, 'round', '#2a231c').r(0, y, .8, 8, '#c4b18e'); s.band(y + 8.2, .9, '#c9b793'); } s.r(0, 19.4, 5.6, 8.6, '#cf9f74').win(1.9, 21, 1.5, 2.4).win(1.9, 25, 1.5, 1.8); return s.stains(24, .16); });
const old = once(() => { const s = new Sheet(10, 14, 40); s.stone('#a5795c', .5, .18, 'rgba(60,30,18,.24)', 0, 0, 10, 14, .2); for (const x of [1, 6]) s.fill(x, .4, 2.4, 6, 'round', '#5d4333'); return s.stains(30, .18); });
export const clad = (sheet, roof) => ({ build(w, units) { w.clad(units, sheet(), u => u.h).roofs(units, u => u.h, roof); } });

const both = (l, o) => Object.fromEntries(l.map(([b, q]) => [b, church(b, q)]).concat(o));
export const CENTRO = both([
  [6398456], [7364895], [979779], [8235120], [8129300, { look: [-.2, 1], wide: 18 }], [7315921, { look: [.77, .64], color: 1, wide: 40 }], [8208254], [1257086], [892985], [8339926], [472369, { look: [0, -1], wide: 20 }], [3182378, { look: [-.2, 1], color: 2, wide: 16 }], [17745],
  [5712715, { look: [0, -1], wide: 20 }], [879079], [4358015], [8707125], [5522965], [5904616], [2180548], [8515749], [8603434], [2350277], [6945941], [264411], [833094], [2711484], [3903131], [390704, { look: [-.6, .8], wide: 18 }], [5511332, { plain: true, color: 1 }],
  [5397084, { look: [1, -.05], color: 1, wide: 36 }], [4235425, { at: { ...facing(1446.5, 242.4, -.966, .258), w: 12 }, color: 1 }], [285406, { look: [1, 0], wide: 22 }], [2911210, { look: [-1, 0], color: 2, wide: 20 }], [1288108, { plain: true, color: 1 }], [5718636, { plain: true, color: 2 }],
], [[2011128, arch(1560, 1729, .942, 23, 7, 21, true)], [4541435, vaults], [8508455, clad(arcades, TILE)], [6371418, clad(old, '#8b8a63')], [6371419, clad(old, '#8b8a63')], [6371420, clad(old, '#7d8a55')], 
  ...[3769728, 5943306, 377091, 1876705, 2514222, 6751927, 2708409, 5688636].map(b => [b, tower]), ...[4989684, 3841383, 2536707, 1878656, 4608398, 6362956, 2432321, 4270357, 4922859, 8401752, 4538587, 6291954, 8132696, 493376, 7326135, 4309786, 5244366, 4461037, 127897, 6316795].map(b => [b, later])]);

// ---- what stops a wheel at the Colosseum
const TURN = 19 * Math.PI / 180, oval = (a, b, t) => [COLOSSEUM[0] + a * Math.cos(t) * Math.cos(TURN) - b * Math.sin(t) * Math.sin(TURN), COLOSSEUM[1] + a * Math.cos(t) * Math.sin(TURN) + b * Math.sin(t) * Math.cos(TURN)];
const loop = (a, b, n) => Array.from({ length: n }, (_, i) => oval(a, b, i / n * Math.PI * 2));

/** A place told from a front: metres along it and before it. */
export const place = ({ x, z, yaw }, [u, v]) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];

// ---- the Spanish Steps, laid over the slope the map gives
const STEPS = { from: [1367, 279], to: [1421, 254], n: 72 };
function scalinata(w) {
  const { from: [a, b], to: [c, d], n } = STEPS, l = Math.hypot(c - a, d - b), F = facing(0, 0, (a - c) / l, (b - d) / l), low = street(a, b), high = street(c, d) + .1; let last = low;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a + (c - a) * t, z = b + (d - b) * t, land = t > .3 && t < .36 || t > .62 && t < .7, u = low + (high - low) * t; const W = 20 + 4 * Math.cos(t * 9), G = { x, z, yaw: F.yaw }; last = Math.max(last, land ? last : u, ...[-.5, -.25, 0, .25, .5].map(k => street(...place(G, [k * W, 0])) + .06)); w.put(G, [box(W, 6, l / n + .02, 0, last - 3, 0, i % 2 ? TRAVERTINE : PALE), ...i % 9 ? [] : [-1, 1].map(s => box(1, 1.1, 1, s * (W / 2 + .4), last + .3, 0, PALE))]); }
}

// ---- obelisks, columns and fountains
export function obelisk(w, x, z, h, foot = 4, c = PINK) { const y = street(x, z), r = h * .055; w.add(box(r * 3.4, foot * .5, r * 3.4, x, y + foot * .25, z, PALE), box(r * 2.3, foot * .5, r * 2.3, x, y + foot * .75, z, PALE), tint(new THREE.CylinderGeometry(r * .8, r * 1.4, h, 4).rotateY(Math.PI / 4).translate(x, y + foot + h / 2, z), c), tint(new THREE.ConeGeometry(r * .8, r * 1.5, 4).rotateY(Math.PI / 4).translate(x, y + foot + h + r * .75, z), c), box(.2, 1.8, .2, x, y + foot + h + r * 1.5 + .9, z, BRONZE)); }
const relief = once(() => { const s = new Sheet(12, 30, 40); s.r(0, 0, 12, 30, '#d9cfb9'); for (let j = 0; j < 23; j++) for (let i = 0; i < 30; i++) { const k = Math.abs(Math.sin(i * 7.1 + j * 3.7)); s.r(i * .4, j * 1.3 + i * 1.3 / 30 + .15, .14 + k * .12, .5 + k * .5, i % 2 ? '#b3a78e' : '#efe7d4'); } for (let j = 0; j < 23; j++) s.line([[0, j * 1.3], [12, (j + 1) * 1.3]], .12, '#9c907a'); return s; });
function pillar(w, x, z, h, foot, r, c) { const y = street(x, z), n = 16; w.add(box(r * 3.4, foot, r * 3.4, x, y + foot / 2, z, PALE), drum(r * 1.35, r * 1.1, 1.2, x, y + foot, z, PALE, 16), box(r * 2.8, 1.4, r * 2.8, x, y + foot + h + .5, z, PALE), drum(r * .7, r * .6, 2, x, y + foot + h + 1.2, z, PALE, 10), ...figure(x, y + foot + h + 3.2, z, 1.9, c));
  for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => [x + r * Math.cos(k / n * 6.2832), z + r * Math.sin(k / n * 6.2832)]), m = (i + .5) / n * 6.2832; w.tri(relief(), [[q[0], y + foot, q[1]], [p[0], y + foot, p[1]], [p[0], y + foot + h, p[1]], [q[0], y + foot + h, q[1]]], [[1 - (i + 1) / n, 0], [1 - i / n, 0], [1 - i / n, 1], [1 - (i + 1) / n, 1]], [Math.cos(m), 0, Math.sin(m)]); } }
/** A round basin with a bowl or figures in the middle, where the map has a fountain; in the `sea` one stands a scan instead. */
export function fountain(w, x, z, r, kind = 'bowl') { const y = street(x, z); w.add(drum(r, r, .75, x, y - .1, z, PALE, 20), drum(r * .9, r * .9, .06, x, y + .63, z, WATER, 20)); const k = Math.min(1.6, r / 4);
  if (kind === 'bowl') w.add(drum(.5 * k, .35 * k, 2 * k, x, y, z, TRAVERTINE, 8), drum(.5 * k, 1.9 * k, .5 * k, x, y + 2 * k, z, TRAVERTINE, 14), drum(.2 * k, .1 * k, 1 * k, x, y + 2.5 * k, z, '#cfe0e2', 6));
  else for (let i = 0; i < (kind === 'sea' ? 0 : 5); i++) { const a = i * 1.257, q = i ? r * .5 : 0; w.add(tint(new THREE.IcosahedronGeometry(k * (i ? .9 : 1.5), 0).scale(1.2, .8, 1).translate(x + q * Math.cos(a), y + .9, z + q * Math.sin(a)), '#c5b999'), ...figure(x + q * Math.cos(a), y + (i ? 1.2 : 1.8), z + q * Math.sin(a), k * (i ? 1 : 1.5), PALE)); } }
/** What is left of temples: columns under a piece of their beam. */
function ruin(w, x, z, turn, n, step, h, r, c = '#d6cab0') { const y = street(x, z), F = { x, z, yaw: turn }; w.put(F, [box(n * step + 1, 1.6, 4, 0, .8, 0, '#a8957a'), ...Array.from({ length: n }, (_, i) => column((i - (n - 1) / 2) * step, 0, 1.6, h, r, c)).flat(), box((n - 1) * step + r * 3, h * .14, r * 2.6, 0, 1.6 + h * 1.07, 0, c)], y); }
const RINGS = [[865.6, -256, 3], [595.4, 1050, 3.4], [1522.4, 1399.5, 3.2], [1167.2, 839.5, 3.2], [1057.7, 858.3, 2.4], [2774.7, 1264.8, 2.6], [1723.8, 1032.4, 5], [2514.3, 633.6, 15], [1870.7, 526.9, 5], [898.2, 1010.2, 4.4], [364.5, 2098, 3.6]];
/** What stops a wheel. */
export const BARRIERS = [...sidesOf(loop(94, 78, 56)), ...RINGS.flatMap(q => sidesOf(circle(...q)))];
/** Far blocks that would stand inside a dome. */
export const domed = (x, z, h) => h > 23 && DOMES.some(d => Math.abs(d[1] - x) < 3 && Math.abs(d[2] - z) < 3 && h > d[5] + 6);
/** Everything that stands by itself, whichever squares are up; `stand` gives each its own group, drawn from so many metres on. */
export function centro(stand) {
  stand(w => { for (const d of DOMES) dome(w, d); }); stand(scalinata, 700);
  stand(w => {
    obelisk(w, 865.6, -256, 24, 9); obelisk(w, 1424, 252, 14, 5); obelisk(w, 595.4, 1050, 16.5, 9); obelisk(w, 1057.7, 858.3, 22, 7); obelisk(w, 1718.7, 1037.8, 14.6, 6); obelisk(w, 898.2, 1010.2, 6.3, 5);
    pillar(w, 1522.4, 1399.5, 29.8, 5.4, 1.9, BRONZE); pillar(w, 1167.2, 839.5, 29.6, 8, 1.9, BRONZE); { const x = 2774.7, z = 1264.8, y = street(x, z); w.add(box(4, 5, 4, x, y + 2.5, z, PALE), ...column(x, z, y + 5, 14.5, 1, MARBLE, 14), ...figure(x, y + 19.6, z, 2, BRONZE)); }
    fountain(w, 590, 956.1, 7.4, 'sea'); fountain(w, 601, 1143.5, 7.4, 'gods'); fountain(w, 595.4, 1050, 9, 'gods'); fountain(w, 797.2, -233.8, 5.5, 'gods'); fountain(w, 934.1, -278.6, 5.5, 'gods'); fountain(w, 1354.2, 288.9, 4.6); fountain(w, 1870.7, 526.9, 5, 'gods'); fountain(w, 2514.3, 633.6, 15, 'gods'); fountain(w, 1192.2, 830.8, 3.6);
    // the Roman Forum: what still stands of its temples, and the arch on the way to the Colosseum
    ruin(w, 1547, 1752, .94, 6, 3.6, 11, .7, GRANITE); ruin(w, 1637, 1862, .94, 3, 3.8, 14.8, .74); ruin(w, 1524, 1721, .94, 3, 3.6, 14, .7); ruin(w, 1716, 1817, -.57, 6, 3.6, 14, .72, '#9fa58f'); ruin(w, 1590, 1764.5, 0, 1, 3, 13.6, .7);
    triumph(w, 1879.8, 1970.4, 1.17, 13.5, 5.5, 15.4, false, street(1879.8, 1970.4));
    fountain(w, 364.5, 2098, 3.6); fountain(w, 1723.8, 1032.4, 5); fountain(w, 967.5, 1619.1, 2.8); fountain(w, 1250.6, 1549.3, 4.4); fountain(w, 700.3, 1306.8, 5); fountain(w, 2344.7, 955, 5.5); fountain(w, 2067.1, 1503.4, 2.6);
  }, 800);
}
