import { Sheet, GLASS, THREE, box, rod, drum, flat, front } from '../../../src/landmarks/kit.js';
import { frame } from './steps.js';
import { H } from '../../../src/shared/land.js';
import { once, outward, sides, walls, inside } from '../../../src/landmarks/shapes.js';
import { OUTLINE, KEEP, PATIO, PASS, CUT, GATE, gate, crest, deck } from './fort.js';
/* Montjuïc Castle: star-shaped ramparts, the outer gate, and the square fort with its courtyard and watchtower. */
const STONE = '#b9a27c', PALE = '#cdbb97', DARK = '#8d7a5c';
const scarp = once(() => { const s = new Sheet(9, 9, 60); s.tall = true; return s.stone(STONE, .95, .45, 'rgba(60,42,22,.32)', 0, 0, 9, 9, .16).stains(16, .08); });
const wall = once(() => { const s = new Sheet(7, 9, 70); s.stone(PALE, .8, .4, 'rgba(70,50,26,.26)', 0, 0, 7, 9, .13).r(0, 0, 7, .7, STONE).stains(12, .06); s.win(3, 4.6, 1, 1.7, { edge: '#ddceae', bar: '#4b3c2c', cols: 2, rows: 2 }).r(3.35, 1.7, .3, 1.1, '#1d1712'); return s.band(7.9, .35, '#d8c8a5'); });
const arcade = once(() => { const s = new Sheet(5, 9, 80); s.stone(PALE, .8, .4, 'rgba(70,50,26,.24)', 0, 0, 5, 9, .1); s.fill(.65, 0, 3.7, 4.6, 'round', '#ddceae').fill(.95, 0, 3.1, 4.3, 'round', '#3a3026').fill(1.15, 0, 2.7, 4, 'round', '#5a4c3a'); s.win(1.95, 5.6, 1.1, 1.7, { edge: '#ddceae', cols: 2, rows: 2 }); return s.band(5, .25, '#d8c8a5').band(7.9, .35, '#d8c8a5'); });
export function montjuicCastle(w) {
  const up = y => y - w.base, R = outward(OUTLINE);
  // ramparts: a stone face to the ditch, a broad top with its breastwork, broken by the gate
  for (let i = 0; i < R.length; i++) {
    const p = R[i], q = R[(i + 1) % R.length], isGate = [p, q].some(v => v[0] === GATE.a[0] && v[1] === GATE.a[1]) && [p, q].some(v => v[0] === GATE.b[0] && v[1] === GATE.b[1]);
    const near = isGate && Math.hypot(gate[0][0] - p[0], gate[0][1] - p[1]) < Math.hypot(gate[1][0] - p[0], gate[1][1] - p[1]) ? gate : [...gate].reverse();
    for (const [a, b] of isGate ? [[p, near[0]], [near[1], q]] : [[p, q]]) {
      const F = front(...a, ...b); if (F.w < .3) continue; const T = up(crest(F.x, F.z)), y0 = up(Math.min(H(...a), H(...b), H(F.x, F.z)) - 4), t = 3;
      const s = scarp(); w.hang(F, s, -F.w / 2, F.w / 2, y0, T, 0, [0, y0 / 9, F.w / 9, T / 9]); w.hang({ ...F, yaw: F.yaw + Math.PI }, s, -F.w / 2, F.w / 2, y0, T, t, [0, y0 / 9, F.w / 9, T / 9]);
      w.put(F, [box(F.w + .5, .4, .5, 0, T - 1.3, .1, PALE), box(F.w, .3, .9, 0, T + .1, -.3, PALE), box(F.w, 1, t - .6, 0, T - .7, -t / 2 - .2, STONE)]);
      if (isGate) for (const e of [-1, 1]) w.put(F, [box(.12, T - y0, t, e * F.w / 2, (T + y0) / 2, -t / 2, STONE)]);
    }
  }
  // little sentry boxes on the points of the star
  for (const [x, z] of [OUTLINE[2], OUTLINE[9], OUTLINE[12], OUTLINE[18]]) { const T = up(crest(x, z)); w.add(drum(.3, 1.15, 1.6, x, T - 2, z, STONE, 10), drum(1.15, 1.15, 2.2, x, T - .4, z, PALE, 10), drum(1.35, 1.35, .2, x, T + 1.8, z, STONE, 10), drum(1.2, .1, 1, x, T + 2, z, STONE, 10)); }
  // the outer gate
  { const G = front(...gate[1], ...gate[0]), F = Math.sin(G.yaw) < 0 ? G : { ...G, yaw: G.yaw + Math.PI }, g = up(H(F.x, F.z)), s = new Sheet(11, 9.5, 70); s.stone(PALE, .9, .45, 'rgba(70,50,26,.28)', 0, 0, 11, 9.5, .1); for (const x of [1.2, 9]) s.r(x, 0, .9, 7, '#dccdab'); s.band(7, .5, '#dccdab').shape([[1.2, 7.6], [9.9, 7.6], [5.55, 9.3]], '#d2c19b').disc(5.55, 8.2, .42, DARK);
    w.put(F, [-1, 1].map(e => box(2.6, 9.5, 3.4, e * 4.3, g + 4.25, -1.5, PALE)).concat([box(6, 4.4, 3.4, 0, g + 7.4, -1.5, PALE), box(11.6, .4, 3.9, 0, g + 9.6, -1.4, STONE)])); for (const [a, b, y] of [[-5.6, -3, 0], [3, 5.6, 0], [-3, 3, 5.2]]) w.hang(F, s, a, b, g + y, g + 9.5, .23, [(a + 5.5) / 11, y / 9.5, (b + 5.5) / 11, 1]); }
  // the levelled ground
  const D = (x, z) => up(deck(x, z) + .24); for (let x = 283; x < 555; x += 3) for (let z = 1955; z < 2200; z += 3) { if (!inside(OUTLINE, x + 1.5, z + 1.5)) continue; w.add(flat([[x, D(x, z), z], [x, D(x, z + 3), z + 3], [x + 3, D(x + 3, z + 3), z + 3], [x + 3, D(x + 3, z), z]], [0, 1, 0], '#c4b18a')); }
  // the square fort: outside, courtyard, passage
  const y0 = up(183.4), T = y0 + 9, h = y0 + .6 + PASS.h, keep = wall(), yard = arcade();
  for (const F of sides(KEEP)) { const pass = Math.hypot(F.x - PASS.x, F.z - PASS.z) < 1, e = PASS.w / 2, n = Math.round(F.w / 7) / F.w, put = (a, b, lo) => w.hang(F, keep, a, b, lo, T, 0, [(a + F.w / 2) * n, (lo - y0) / 9, (b + F.w / 2) * n, 1]); if (pass) { put(-F.w / 2, -e, y0); put(e, F.w / 2, y0); put(-e, e, h); } else put(-F.w / 2, F.w / 2, y0); if (F.w > 1) w.hang(F, scarp(), -F.w / 2, F.w / 2, y0 - 12, y0, .02, [0, 0, F.w / 9, 12 / 9]); w.put(F, [box(F.w + .8, .45, .7, 0, T, .1, PALE), box(F.w, 1.1, .6, 0, T + .6, -.35, PALE)]); }
  for (const F0 of sides(PATIO)) { const F = { ...F0, yaw: F0.yaw + Math.PI }, n = Math.round(F.w / 5) / F.w, [px, pz] = [PASS.x - Math.sin(PASS.yaw) * PASS.l, PASS.z - Math.cos(PASS.yaw) * PASS.l], c = Math.cos(F.yaw), s = Math.sin(F.yaw), m = (px - F.x) * c - (pz - F.z) * s, d = Math.abs((px - F.x) * s + (pz - F.z) * c), put = (a, b, lo) => w.hang(F, yard, a, b, lo, T, 0, [(a + F.w / 2) * n, (lo - y0) / 9, (b + F.w / 2) * n, 1]); if (d < 3 && Math.abs(m) < F.w / 2) { put(-F.w / 2, m - PASS.w / 2, y0); put(m + PASS.w / 2, F.w / 2, y0); put(m - PASS.w / 2, m + PASS.w / 2, h); } else put(-F.w / 2, F.w / 2, y0); w.put(F, [box(F.w, .9, .4, 0, T + .4, -.2, PALE)]); }
  { const e = PASS.w / 2, L = PASS.l, q = PASS, side = s => { const F = { ...frame(q, s * e, -L / 2), yaw: q.yaw - s * Math.PI / 2 }; w.hang(F, scarp(), -L / 2, L / 2, y0, h, 0, [0, 0, L / 9, (h - y0) / 9]); }; side(1); side(-1); w.put(q, [box(PASS.w, .3, L, 0, h + .13, -L / 2, DARK), ...[-1, 1].map(s => box(.7, h - y0, .5, s * (e + .3), (h + y0) / 2, .2, PALE)), box(7, .7, .6, 0, h + .3, .25, PALE), box(1.6, 1.6, .3, 0, h + 1.6, .2, STONE)]); }
  w.cap(KEEP, T, '#b8a583', [PATIO]);
  // watchtower
  { const F = { x: 468.1, z: 2059.8, yaw: Math.PI / 6 }, t = new Sheet(8.4, 10, 70); t.stone(PALE, .8, .4, 'rgba(70,50,26,.26)', 0, 0, 8.4, 10, .13); for (const x of [1.9, 5.3]) t.win(x, 1.6, 1.1, 1.9, { edge: '#ddceae', cols: 2, rows: 2 }).win(x, 5.6, 1.1, 1.9, { edge: '#ddceae', cols: 2, rows: 2 }); t.band(4.6, .3, '#d8c8a5').band(9, .4, '#d8c8a5');
    for (let k = 0; k < 4; k++) w.hang({ ...F, yaw: F.yaw + k * Math.PI / 2 }, t, -4.2, 4.2, T, T + 10, 4.2); w.put(F, [box(9, .4, 9, 0, T + 10.1, 0, STONE), ...[0, 1, 2, 3].map(k => box(k % 2 ? .4 : 8.6, 1, k % 2 ? 8.6 : .4, k % 2 ? (k - 2) * 4.1 : 0, T + 10.7, k % 2 ? 0 : (k - 1) * 4.1, PALE)), box(4.6, 3, 4.6, 0, T + 11.7, 0, PALE), box(5.2, .3, 5.2, 0, T + 13.3, 0, STONE), rod([0, T + 13, 0], [0, T + 21, 0], .09, '#e8e8e4', .05, 6), box(2.6, 1.5, .04, 1.3, T + 20, 0, '#e8b91a'), ...[-.45, -.15, .15, .45].map(y => box(2.62, .14, .06, 1.3, T + 20 + y, 0, '#c61a26'))]); }
  // the governor's house by the entrance ditch
  { const D = [[323.6, 2067], [310.2, 2071.6], [313.7, 2082.3], [325.1, 2078.4], [334.7, 2075.7], [345.8, 2071.5], [342.4, 2060.8]], u = { ring: D }, b = up(deck(328, 2071)), s = new Sheet(4, 7, 70); s.r(0, 0, 4, 7, '#e3d3b0').r(0, 0, 4, .8, STONE).win(1.4, 1.2, 1.2, 1.8, { edge: '#c9b48c' }).win(1.4, 4.2, 1.2, 1.7, { edge: '#c9b48c' }); walls(w, D, s, b, b + 7); w.ridge(u, b + 7, 1.8, '#a9593a'); }
}
