import { Sheet, GLASS, THREE, box, rod, tint, flat, front, hash } from '../../../src/landmarks/kit.js';
import { once, sides } from '../../../src/landmarks/shapes.js';
import { dress } from './blocks.js';
import { H } from '../../../src/shared/land.js';
import { middleOf } from '../../../src/shared/ring.js';
/* L'Auditori (Rafael Moneo, 1999): one long, strict box, a grid of pale concrete filled with sheets of dark steel, with pairs of windows strewn
   over it, and a lantern of glass above the covered square at the entrance. The front follows a street photograph. */
const STEEL = ['#4d4448', '#574b4b', '#453f45', '#5a4a47', '#4a4a52'], GRID = '#c4bfb4', K = 1.22;
const grid = once(() => { const s = new Sheet(28.8, 17.08, 60), w = 3.6, h = 1.22; s.tall = true; s.r(0, 0, 28.8, 17.08, GRID); for (let i = 0; i < 8; i++) for (let j = 0; j < 14; j++) s.r(i * w + .11, j * h + .05, w - .22, h - .1, STEEL[Math.floor(hash(i, j, 3) * 5)]).r(i * w + .11, j * h + h - .16, w - .22, .11, 'rgba(15,10,10,.35)').r(i * w + .11 + hash(i, j, 8) * 2, j * h + .05, .5, h - .1, 'rgba(255,240,225,.05)');
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { if (hash(i, k, 5) > (k ? .5 : .72)) continue; const j = 1 + k * 3 + (hash(i, k, 6) < .5 ? 0 : 1); for (const q of [0, 1]) s.r(i * w + .11, (j + q) * h + .02, w - .22, h - .06, '#2b2a2c').r(i * w + .22, (j + q) * h + .13, w - .44, h - .28, GLASS); } for (const y of [0, 5.6, 11.4]) s.r(0, y, 28.8, .22, GRID); return s; });
const pane = once(() => { const s = new Sheet(6, 6, 60); s.r(0, 0, 6, 6, '#8d9a9c'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) s.r(i * 1.5 + .06, j * 1.5 + .06, 1.38, 1.38, GLASS); return s; });
const name = once(() => { const s = new Sheet(3.4, 9, 60); s.r(0, 0, 3.4, 9, '#1c2350').r(0, 5, 3.4, 4, '#2c7f9a').disc(1.7, 3.9, .95, '#f0cf3a').text("L'AUDITORI", 1.7, 1.9, .7, '#f4f2ea', '700 1px Arial, sans-serif', 3).text('MÚSICA', 1.7, 7.2, .8, '#f4f2ea', '600 1px Arial, sans-serif', 2.9); return s; });
const CANOPIES = [[2063.2, -1776.4, 2041.3, -1798.4], [1981, -1858.7, 1992, -1847.7], [2099.9, -1813, 2078, -1835], [2002.2, -1910.8, 2028.4, -1884.5]];
export function auditori(w, units) {
  const well = u => u.holes.length && u.area < 1000; dress(w, units, grid(), { k: K, roof: '#a9a7a1', rim: .5, edge: GRID });
  const u = units.find(well); if (u) { const h = u.holes[0], y = u.h * K + u.base - w.base; w.block(h, 8, y + 2.6, '#c9d2d2', pane()); const [X, Z] = middleOf(h); for (const F of sides(h)) w.put(F, [box(F.w, .3, .3, 0, y + 2.6, 0, '#d9d7cf')]); w.add(box(13.4, .3, .3, X, y + 2.8, Z, '#8d9a9c'), box(.3, .3, 13.4, X, y + 2.8, Z, '#8d9a9c')); }
  CANOPIES.forEach(([a, b, c, d], i) => { let F = front(a, b, c, d); if (Math.sin(F.yaw) * (F.x - 2043) + Math.cos(F.yaw) * (F.z + 1835) < 0) F = { ...F, yaw: F.yaw + Math.PI }; const l = F.w / 2, D = i ? 3.2 : 7.5, g = Math.min(...[-l, 0, l].map(u => H(F.x + u * Math.cos(F.yaw) + Math.sin(F.yaw), F.z - u * Math.sin(F.yaw) + Math.cos(F.yaw)))) - w.base, S = new THREE.Shape(); S.moveTo(0, 5.4); S.lineTo(D, 6.6); S.lineTo(D, 6.9); S.lineTo(0, 7); S.closePath(); w.put(F, [tint(new THREE.ExtrudeGeometry(S, { depth: l * 2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(l, 0, 0), '#ecebe6'), box(l * 2 - 1, 5.6 - g, .3, 0, 2.8 + g / 2, .06, '#241f20')]); if (!i) { w.hang(F, pane(), -l + .5, l - .5, g, 5.3, .24, [0, 0, 5, (5.3 - g) / 6]); for (const e of [-1, 1]) w.hang(F, name(), e * (l - 3.6) - 1.7, e * (l - 3.6) + 1.7, 7.4, 16.2, .16); } });
}
