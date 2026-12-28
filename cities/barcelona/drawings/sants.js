import { Sheet, GLASS, box, drum, front, hash } from '../../../src/landmarks/kit.js';
import { once, sides, outward } from '../../../src/landmarks/shapes.js';
/* Barcelona Sants (1979): a wide hall whose upper floor, clad in pale metal ribs, floats over an open ground floor, and beside it a concrete
   frame of three open levels, as on a street photograph of January 2025. The hotel stands on the roof: a block of six floors, and two long
   slabs of thirteen side by side. The map has no hotel; its outline comes from OpenStreetMap, its walls from general knowledge. */
const TOP = 13, FOOT = 5.8, METAL = '#a3a8ac';
const ribs = once(() => { const s = new Sheet(9, 7.2, 90); s.r(0, 0, 9, 7.2, METAL); for (let i = 0; i < 30; i++) s.r(i * .3, 0, .13, 7.2, '#b9bec1').r(i * .3 + .13, 0, .06, 7.2, '#62686c'); return s.r(0, 0, 9, .22, '#8d9296').r(0, 6.95, 9, .25, '#c2c6c8'); });
const hall = once(() => { const s = new Sheet(9, 6, 60); s.r(0, 0, 9, 6, '#3a3f42'); for (let i = 0; i < 6; i++) s.r(i * 1.5 + .06, .1, 1.38, 3.3, GLASS).r(i * 1.5 + .06, 3.6, 1.38, 1.9, GLASS); return s.r(0, 0, .7, 6, '#8f8d86').r(.7, 0, .1, 6, '#24272a'); });
const under = once(() => { const s = new Sheet(6, 6, 30); s.r(0, 0, 6, 6, '#55595c'); for (let i = 0; i < 4; i++) s.r(i * 1.5, 0, .06, 6, '#3f4346'); return s.r(2.4, 1, .25, 4, '#e9e6da'); });
const shade = once(() => { const s = new Sheet(8, 7, 30); s.r(0, 0, 8, 7, '#6c6e6d'); for (const y of [2.2, 4.6]) s.r(0, y, 8, .4, '#8d8b85'); for (let i = 0; i < 3; i++) s.r(1 + i * 2.6, 0, .4, 7, '#7e7d78'); return s; });
const rooms = once(() => { const s = new Sheet(7.2, 6.6, 60); s.tall = true; s.r(0, 0, 7.2, 6.6, '#c6c3ba'); for (let j = 0; j < 2; j++) { const y = j * 3.3; s.r(0, y + 1.05, 7.2, 1.6, '#4a4e50'); for (let i = 0; i < 4; i++) { s.r(i * 1.8 + .07, y + 1.12, 1.66, 1.46, GLASS); if (hash(i, j, 4) < .35) s.r(i * 1.8 + .07, y + 1.9, 1.66, .68, '#cfcabd'); } s.r(0, y + .98, 7.2, .08, '#d9d6cd').r(0, y, 7.2, .04, '#aba79c'); } return s; });
const sign = once(() => new Sheet(26, 2, 40).r(0, 0, 26, 2, '#2e3a46').text('BARCELONA SANTS', 13, 1, 1.6, '#f2f3f1', '700 1px Arial, sans-serif', 25));
const PODIUM = [[-1702.3, 361], [-1767.1, 279.7], [-1806, 310.6], [-1741.1, 391.9]], SLABS = [[[-1788.2, 296.4], [-1743.3, 352.7], [-1735.6, 346.5], [-1780.5, 290.3]], [[-1795.6, 302.3], [-1788.2, 296.4], [-1723.3, 377.7], [-1730.7, 383.7]], [[-1736.9, 388.6], [-1730.7, 383.7], [-1767.8, 337.2], [-1774, 342.1]]];
export const SIDE = u => u.area > 1900 && u.area < 2000; // the strip along Plaça de Joan Peiró, open at street level
const soffit = (w, r, y) => { for (let i = 1; i < r.length - 1; i++) { const T = [r[0], r[i], r[i + 1]]; w.tri(under(), T.map(p => [p[0], y, p[1]]), T.map(p => [p[0] / 6, p[1] / 6]), [0, -1, 0]); } };
const posts = (w, F, step, back, y, r, c) => { const n = Math.max(1, Math.round(F.w / step)), P = []; for (let i = 0; i < n; i++) P.push(box(r, y + 3, r, -F.w / 2 + (i + .5) * F.w / n, y / 2 - 1.5, -back, c)); w.put(F, P); };
export function overhang(w) {
  const r = [[-1829, 305.2], [-1840.1, 314.1], [-1754.2, 419.5], [-1743.4, 410.2]]; w.block(r, FOOT, TOP, METAL, ribs(), '#a5a8a7'); soffit(w, r, FOOT); const F = front(-1754.2, 419.5, -1840.1, 314.1), S = sides(outward(r)).reduce((a, f) => f.w > 100 && f.x + -f.z < a.x - a.z ? f : a, sides(outward(r)).find(f => f.w > 100)); posts(w, S, 11, 2, FOOT, .9, '#4b4f52'); w.hang(S, sign(), -13, 13, 9.4, 11.4, .12);
}
export function sants(w, units) {
  const big = units.reduce((a, u) => u.area > a.area ? u : a); w.clad([big], hall(), () => FOOT, { from: () => -6 }).clad([big], ribs(), () => TOP, { from: () => FOOT }); w.cap(big.ring, TOP, '#a3a49f');
  for (const F of sides(big.ring)) if (F.w > 60) w.put(F, [box(F.w, .5, 1.4, 0, FOOT, .6, '#8d9296'), box(F.w, .4, .5, 0, TOP + .15, -.1, '#dfe2e3')]);
  for (const u of units) if (u !== big && !SIDE(u)) { if (u.h > 9) w.block(u.ring, TOP, TOP + 2, '#cfd3d3', null, '#9fb0b8'); else { w.block(u.ring, 3.7, 4.2, '#d4d6d5'); w.clad([u], hall(), () => 3.7); } }
  w.block(PODIUM, TOP, 23.5, '#c6c3ba', rooms(), '#a6a39b'); SLABS.forEach((r, i) => { const y = [45, 46.5, 45][i]; w.block(r, 23.5, y, '#c6c3ba', rooms(), '#aaa79f'); for (const F of sides(r)) w.put(F, [box(F.w + .2, .9, .4, 0, y + .4, -.1, '#d6d3ca')]); });
  const F = front(-1788.2, 296.4, -1723.3, 377.7); w.put(F, [box(14, 3.4, 5, 0, 48, 0, '#cbc8be'), box(6, 2.6, 4, 26, 47.6, 0, '#b9b8b2')]); const N = sides(big.ring).filter(f => f.w > 60).reduce((a, f) => f.z < a.z ? f : a); w.hang(N, sign(), -13, 13, 9.4, 11.4, .14);
}
/** Three open levels of concrete posts and beams that also float over the street. */
export function deck(w, units) {
  const u = units[0], C = '#b7b3aa'; for (const y of [FOOT, 8.2, 10.6, TOP]) { w.cap(u.ring, y + .35, C, u.holes); for (const F of sides(u.ring)) w.put(F, [box(F.w + .1, .45, .5, 0, y + .15, -.2, C)]); }
  for (const F of sides(u.ring)) { if (F.w < 4) continue; const n = Math.round(F.w / 2.6), P = []; for (let i = 0; i <= n; i++) P.push(box(.32, TOP - FOOT, .45, -F.w / 2 + i * F.w / n, (TOP + FOOT) / 2, -.25, '#c4c0b6')); w.put(F, P); posts(w, F, 13, 2.2, FOOT, .9, '#a39f95'); }
  for (const F of sides(u.ring)) if (F.w > 40) w.hang(F, shade(), -F.w / 2 + 3, F.w / 2 - 3, FOOT + .3, TOP - .2, -3.4, [0, 0, F.w / 8, 1]);
}
/** The low roofs over the doors and the taxi stand. */
export const porch = (w, units) => { for (const u of units) { const y = Math.min(u.h, 4.6); w.block(u.ring, y - .45, y, '#d9dbd9'); for (const F of sides(u.ring)) if (F.w > 8) posts(w, F, 9, .8, y - .4, .3, '#7d8386'); } };
