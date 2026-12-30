/* A kind: the domed church of travertine, with its bell tower. A city gives the list of its domes, and says of each church which way it looks.
   Parish churches that need no list are drawn by common.js. */
import { THREE, Sheet, drum, cap, box, rod, tint } from './kit.js';
import { once } from './once.js';
import { TRAVERTINE, PALE, LEAD, TILE, BRONZE, street, facing, gable } from './classical.js';

const sum = (a, f) => a.reduce((s, v) => s + f(v), 0);
const flank = [['#d9b98c', '#cdb08a'], ['#d8ccb2', '#c9bb9d'], ['#c98f68', '#d8ccb2']].map(([c, l]) => once(() => { const s = new Sheet(9, 40, 30); s.r(0, 0, 9, 40, c).stains(36, .08).r(0, 0, 9, 1.2, l).r(0, 0, 1, 40, l); for (let y = 0; y < 40; y += 13) s.win(3.9, y + 6.4, 2, 3.8, { top: 'round', edge: l, rim: .3 }).band(y + 12.2, .5, l); s.tall = true; return s; }));
const tiers = [once(() => { const s = new Sheet(24, 12, 42); s.stone(TRAVERTINE, 1.5, .7, 'rgba(70,52,30,.16)'); s.fill(10, 0, 4, 7, 'round', PALE).fill(10.5, 0, 3, 6.2, 'round', '#3c2a1c'); for (const x of [3.6, 17.4]) s.fill(x, 0, 3, 5.2, 'flat', PALE).fill(x + .4, 0, 2.2, 4.6, 'flat', '#4a3423').fill(x + .4, 6.4, 2.2, 3, 'round', '#b7a98b'); return s.stains(20, .1); }),
  once(() => { const s = new Sheet(16, 11, 42); s.stone(TRAVERTINE, 1.5, .7, 'rgba(70,52,30,.16)'); s.win(6, 1.6, 4, 6.6, { top: 'round', edge: PALE, rim: .5 }); for (const x of [1.6, 12]) s.fill(x, 1.8, 2.4, 5, 'round', '#b7a98b'); return s.stains(14, .1); })];
const belfry = once(() => { const s = new Sheet(6, 6, 60); s.stone('#a86a4c', .4, .12, 'rgba(70,30,15,.25)', 0, 0, 6, 6, .16); for (const x of [.9, 2.5, 4.1]) s.fill(x, 1.4, 1.1, 2.9, 'round', '#2c221c').r(x - .16, 1.2, 1.4, .2, PALE); s.tall = true; return s.band(5.3, .35, PALE, .4); });
const plaster = once(() => { const s = new Sheet(5, 9, 50); s.r(0, 0, 5, 9, '#ddcba6').r(0, 0, .7, 9, PALE).r(4.3, 0, .7, 9, PALE).fill(1.6, 2.2, 1.8, 4.6, 'round', '#39332d').band(8.2, .5, PALE); s.tall = true; return s.stains(12, .1); });

/** `domes`: [house, x, z, radius, top and the height of the roof below, both above the street]; the houses in `squareDomes` have a dome on four sides. */
export function churches({ domes: DOMES, squareDomes = [] }) {
  /** They are seen from all over town, so they stand whether or not the house below is up. */
  function dome(w, [b, x, z, r, top, base]) {
    const y = street(x, z), foot = y + base - 5, wall = b % 3 ? PALE : '#d9b98c', four = squareDomes.includes(b), spring = y + Math.max(base + 3, top - r * 1.06);
    if (four) { w.add(box(r * 1.8, spring - foot, r * 1.8, 0, 0, 0, PALE).rotateY(-.4).translate(x, (spring + foot) / 2, z), tint(new THREE.SphereGeometry(1, 4, 7, Math.PI / 4, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(r * 1.25, y + top - spring, r * 1.25).rotateY(-.4).translate(x, spring, z), '#a9b2ae'), drum(1.6, 1.6, 2.6, x, y + top - .2, z, PALE, 8), cap(1.7, 1.4, x, y + top + 2.4, z, '#a9b2ae', 8)); return; }
    w.add(drum(r * .97, r * .97, spring - foot, x, foot, z, wall, 16), drum(r * 1.05, r * 1.05, .8, x, spring - .8, z, PALE, 16), cap(r, y + top - spring, x, spring, z, LEAD, 16));
    const h = Math.min(5.5, (spring - y - base) * .62); if (h > 1.2) for (let i = 0; i < 8; i++) w.add(box(.3, h, r * .2, r * .965, 0, 0, '#333a40').rotateY((i + .5) * Math.PI / 4).translate(x, spring - 1.6 - h / 2, z));
    const t = y + top - .4, k = r * .17; w.add(drum(k, k, k * 2.4, x, t, z, wall, 8), cap(k * 1.15, k * 1.2, x, t + k * 2.4, z, LEAD, 8), box(.16, 2, .16, x, t + k * 3.6 + 1, z, BRONZE), box(.9, .16, .16, x, t + k * 3.6 + 1.3, z, BRONZE));
  }

  /** Where a church looks: the walls furthest out on that side, and how wide they are. */
  function frontOf(units, [dx, dz]) {
    const l = Math.hypot(dx, dz), W = units.flatMap(u => u.walls).map(([a, b, c, d]) => ({ a, b, c, d, w: Math.hypot(c - a, d - b) })).filter(q => q.w > 1.5 && Math.abs(((q.d - q.b) * dx - (q.c - q.a) * dz) / q.w / l) > .8), out = q => ((q.a + q.c) * dx + (q.b + q.d) * dz) / 2 / l;
    if (!W.length) return null; const far = Math.max(...W.map(out)), near = W.filter(q => out(q) > far - 4), big = near.reduce((a, q) => q.w > a.w ? q : a); let nx = (big.d - big.b) / big.w, nz = -(big.c - big.a) / big.w; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
    const along = (x, z) => x * nz - z * nx, A = near.flatMap(q => [along(q.a, q.b), along(q.c, q.d)]), a = Math.min(...A), b = Math.max(...A), o = Math.max(...near.map(q => Math.max(q.a * nx + q.b * nz, q.c * nx + q.d * nz))), m = (a + b) / 2;
    return { ...facing(o * nx + m * nz, o * nz - m * nx, nx, nz), w: b - a };
  }
  /** Two storeys of travertine with pilasters, a gable on top: the usual face of a baroque church. */
  function facade(w, F, W, Y) {
    const low = Y * .54, up = Y - low, n = W * .62, P = [box(W, low, 1.4, 0, low / 2, -.4, TRAVERTINE), box(n, up, 1.4, 0, low + up / 2, -.4, TRAVERTINE), box(W + .8, .9, 2.2, 0, low, -.1, PALE), box(n + .8, .8, 2.2, 0, Y, -.1, PALE), gable(n + .8, n * .2, 1.8, Y + .4, .8, PALE), box(W * .5, .3, 2.6, 0, .15, 1.4, PALE), box(W * .44, .3, 1.8, 0, .45, 1, PALE)];
    for (const x of [-.47, -.3, -.14, .14, .3, .47]) { P.push(box(W * .045, low - .6, .5, x * W, low / 2, .5, PALE)); if (Math.abs(x) < .4) P.push(box(W * .04, up - .4, .5, x * W * .96, low + up / 2, .5, PALE)); }
    for (const s of [-1, 1]) P.push(tint(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [W * .17, 0], [W * .05, up * .22], [0, up * .62]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: .9, bevelEnabled: false }).scale(s, 1, 1).translate(s * n / 2, low + .4, -.8), PALE));
    w.put(F, P); w.hang(F, tiers[0](), -W / 2, W / 2, .3, low, .36); w.hang(F, tiers[1](), -n / 2, n / 2, low, Y, .36);
  }
  /** `look`: which way it faces; `color`: a row of `flank`; `at`: its front, where the map does not tell; `plain`: without a front of its own. */
  const church = (b, { look = null, at = null, color = b % 3, plain = false, wide = 34 } = {}) => ({ build(w, units) {
    const D = DOMES.filter(d => d[0] === b), under = u => D.find(d => u.area < d[3] ** 2 * Math.PI * 1.6 && u.h > d[5] + 6 && Math.hypot(u.x - d[1], u.z - d[2]) < 4), T = u => { const d = under(u); return d ? d[5] : u.h; };
    w.clad(units, flank[color](), T).roofs(units, T, TILE); if (plain) return;
    const A = sum(units, u => u.area), cx = sum(units, u => u.x * u.area) / A, cz = sum(units, u => u.z * u.area) / A, F = at ?? frontOf(units, look ?? [cx - D[0][1], cz - D[0][2]]); if (!F || F.w < 6) return;
    const nave = Math.max(...units.filter(u => !under(u) && u.area > A * .12).map(u => u.h)), W = Math.min(F.w, wide); facade(w, F, W, Math.min(nave, W * 1.15));
  } });
  /** Entries for the lists of who draws which building: a church without a front of its own, one that looks a given way, and several buildings drawn alike. */
  const plain = (b, color) => [b, church(b, { plain: true, color })], front = (b, look, wide, color) => [b, church(b, { look, wide, color })], all = (l, v) => l.map(b => [b, v]);

  // ---- bell towers: of the Middle Ages, in brick with small arches in every storey, and later ones in plaster under a small dome
  const later = { build(w, units) { w.clad(units, plaster(), u => u.h - 3); for (const u of units) { const r = Math.sqrt(u.area) * .5; w.cap(u.ring, u.h - 3, PALE); w.add(cap(r * .95, r * 1.2, u.x, u.h - 3, u.z, LEAD, 8), rod([u.x, u.h - 3 + r, u.z], [u.x, u.h + r, u.z], .1, BRONZE, .05, 5)); } } };
  const tower = { build(w, units) { w.clad(units, belfry(), u => u.h); for (const u of units) w.add(drum(Math.sqrt(u.area) * .76, .1, Math.sqrt(u.area) * .8, u.x, u.h, u.z, TILE, 4, Math.PI / 4)); } };
  /** They are seen from all over town, so they stand whether or not the house below is up. */
  const domes = w => { for (const d of DOMES) dome(w, d); };
  /** Far blocks that would stand inside a dome. */
  const domed = (x, z, h) => h > 23 && DOMES.some(d => Math.abs(d[1] - x) < 3 && Math.abs(d[2] - z) < 3 && h > d[5] + 6);
  return { church, plain, front, all, later, tower, domes, domed };
}
