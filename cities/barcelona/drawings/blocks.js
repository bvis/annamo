import { once } from '../../../src/landmarks/shapes.js';
import { Sheet, GLASS, box, drum, rod, front, hash } from '../../../src/landmarks/kit.js';
/* Modern buildings that stand on the map's own outlines: each part gets a wall of its own and a roof with a parapet.
   The heights on the map are counted in floors of 3.2 m; `k` stretches them where the floors are higher. */
export function dress(w, units, sheet, { k = 1, roof = '#b9b7b0', from = null, rim = 0, edge = roof } = {}) {
  const of = typeof sheet === 'function' ? sheet : () => sheet;
  for (const u of units) {
    const y = u.h * k, up = u.base - w.base; w.clad([u], of(u), () => y, { from: (v, lo) => from?.(v) ?? (lo < .3 ? -6 : lo * k) }); w.cap(u.ring, y + up, roof, u.holes); if (from?.(u) > 0) w.cap(u.ring, from(u) + up + .05, '#6d7478', u.holes);
    if (rim) for (const [a, b, c, d, lo] of u.walls) { const F = front(a, b, c, d); if (F.w > 1.5 && lo * k < y - 1) w.put(F, [box(F.w + .1, rim, .35, 0, y + up + rim / 2, -.18, edge)]); }
  }
}
/* The Ciutat de la Justícia (David Chipperfield and b720, 2008): plain blocks of tinted concrete, each a colour of its own, with tall narrow
   windows sunk between the piers on every floor. A glazed hall four floors high winds between the four courts. The colours are from memory. */
const cages = new Map(), cage = c => { if (!cages.has(c)) { const s = new Sheet(7.6, 6.56, 70); s.tall = true; s.keep = true; s.r(0, 0, 7.6, 6.56, c); for (let j = 0; j < 2; j++) { const y = j * 3.28; for (let i = 0; i < 4; i++) { const x = i * 1.9 + .42; s.r(x, y + .3, 1.06, 2.68, 'rgba(20,14,10,.62)').r(x + .16, y + .3, .9, 2.5, '#22272a').r(x + .22, y + .36, .78, 2.4, GLASS).r(x + .22, y + 1.02, .78, .06, '#3b3f42').r(x + .16, y + .3, .9, .08, 'rgba(255,250,240,.35)'); } s.r(0, y, 7.6, .035, 'rgba(40,25,15,.35)'); } cages.set(c, s); } return cages.get(c); };
export const court = color => (w, units) => { dress(w, units, cage(color), { roof: color, rim: .5, edge: color }); const u = units[0]; w.put({ x: u.x, z: u.z, yaw: Math.atan2(u.ring[1][0] - u.ring[0][0], u.ring[1][1] - u.ring[0][1]) }, [box(5, 2.6, 9, 0, u.h + u.base - w.base + 1.3, 0, '#8d8f8e')]); };
const mesh = once(() => { const s = new Sheet(8, 3.5, 60); s.tall = true; s.r(0, 0, 8, 3.5, '#1e2224'); for (let i = 0; i < 4; i++) s.r(i * 2 + .05, .5, 1.9, 2.95, GLASS); for (let i = 0; i < 64; i++) if (hash(i >> 4, 3) < .62) s.r(i * .125, .5, .035, 2.95, '#a7aaa6'); return s.r(0, 0, 8, .5, '#d9d8d2').r(0, .42, 8, .08, '#8c8c87'); });
export const concourse = (w, units) => dress(w, units, mesh(), { roof: '#c9c8c2', rim: .3, edge: '#dcdbd6' });
/* Vall d'Hebron: the general hospital of 1955, a comb of thirteen floors against the hill; the women's and children's hospital, whose round
   tower wears a flat white disc (as on a street photograph); trauma and research beside them. */
const wards = (wall, sill, W = 7.2, frame = '#e9ebea') => once(() => { const s = new Sheet(W, 6.4, 50); s.tall = true; s.r(0, 0, W, 6.4, wall); for (let j = 0; j < 2; j++) { const y = j * 3.2; s.r(0, y, W, .32, sill).r(0, y - .06, W, .06, 'rgba(60,55,45,.35)'); for (let i = 0; i < 3; i++) { const l = W / 3, x = i * l + .4; s.win(x, y + 1.05, l - .8, 1.55, { edge: frame, rim: .07, bar: '#cfd4d5', cols: 2, rows: 1, deep: .12 }); if (hash(i, j, 9) < .4) s.r(x + .1, y + 1.05 + 1.55 - .55, l - 1, .5, '#d8dcd9'); } } return s; });
const cream = wards('#ddd2bb', '#cdbfa3'), white = wards('#dfe1de', '#f0f1ef', 6), concrete = wards('#b9b6ab', '#cbc8bd', 6.6, '#8f9392'), ribbon = once(() => { const s = new Sheet(6, 3.2, 60); s.tall = true; s.r(0, 0, 6, 3.2, '#e6e8e6').r(0, 1.05, 6, 1.55, '#5b6468'); for (let i = 0; i < 4; i++) s.r(i * 1.5 + .05, 1.12, 1.4, 1.42, GLASS); return s.r(0, 0, 6, .04, '#a9adab'); });
const WOMEN = [-1465.7, -5239.8];
export function vallHebron(w, units) {
  const round = u => Math.hypot(u.x - WOMEN[0], u.z - WOMEN[1]) < 6 && u.h > 50, women = u => u.x > -1545 && u.z < -5120, k = 1.04;
  dress(w, units, u => round(u) ? ribbon() : women(u) ? white() : u.h > 30 ? (u.x < -1625 && u.h > 50 ? concrete() : cream()) : u.h > 12 ? concrete() : white(), { k, roof: '#bdbab0', rim: .7, edge: '#e2e2dc' });
  const t = units.filter(round).sort((a, b) => b.h - a.h)[0]; if (t) { const y = t.h * k + t.base - w.base, P = [drum(9, 9, 4.2, 0, y, 0, '#cfd3d2', 28), drum(18.6, 18.6, .9, 0, y + 4.2, 0, '#f0f1ef', 48), drum(18.6, 17.4, .5, 0, y + 5.1, 0, '#dfe1de', 48)]; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; P.push(rod([Math.cos(a) * 16.6, y - .2, Math.sin(a) * 16.6], [Math.cos(a) * 16.6, y + 4.3, Math.sin(a) * 16.6], .28, '#e8eae8', .28, 8)); } w.put({ x: WOMEN[0], z: WOMEN[1], yaw: 0 }, P); }
}
/* The World Trade Center on the Moll de Barcelona (Pei Cobb Freed, 1999): four blocks in one circle around a square, like a ship at the end of the
   pier. Pale stone outside, bands of windows on every floor, more glass toward the court. */
const quay = once(() => { const s = new Sheet(9, 6.4, 60); s.tall = true; s.stone('#e4dfd3', 1.5, .8, 'rgba(90,80,65,.28)', 0, 0, 9, 6.4, .05); for (let j = 0; j < 2; j++) { const y = j * 3.2; s.r(0, y + .95, 9, 1.75, '#7b8387'); for (let i = 0; i < 6; i++) s.r(i * 1.5 + .08, y + 1.02, 1.34, 1.6, GLASS).r(i * 1.5 + .08, y + 1.5, 1.34, .05, '#8d9598'); for (let i = 0; i < 2; i++) s.r(i * 4.5, y + .9, .75, 1.85, '#ddd7ca'); s.r(0, y + .86, 9, .1, '#f1eee6'); } return s; });
const inner = once(() => { const s = new Sheet(6, 3.2, 60); s.tall = true; s.r(0, 0, 6, 3.2, '#c9cdcc'); for (let i = 0; i < 4; i++) s.r(i * 1.5 + .05, .5, 1.4, 2.6, GLASS); return s.r(0, 0, 6, .42, '#e9e6dd'); });
export function tradeCenter(w, units) {
  const C = [1717.6, 1186.5]; for (const u of units) { const y = u.h * 1.12 + u.base - w.base, S = [[], []]; for (const q of u.walls) { const F = front(q[0], q[1], q[2], q[3]), out = Math.sin(F.yaw) * (F.x - C[0]) + Math.cos(F.yaw) * (F.z - C[1]) > 0 && Math.hypot(F.x - C[0], F.z - C[1]) > 48; S[out ? 0 : 1].push(q); } dress(w, [{ ...u, walls: S[0] }], quay(), { k: 1.12, roof: '#d5d0c4', rim: .9, edge: '#ece8de' }); w.clad([{ ...u, walls: S[1] }], inner(), v => v.h * 1.12, { from: (v, lo) => lo < .3 ? -6 : lo * 1.12 }); if (u.area > 5000) for (const [x, z] of [[1700, 1140], [1762, 1172], [1734, 1226], [1684, 1194]]) w.put({ x, z, yaw: .54 }, [box(12, 2.8, 7, 0, y + 1.4, 0, '#c4c6c3'), box(12.4, .3, 7.4, 0, y + 2.9, 0, '#dcdcd7')]); }
}
