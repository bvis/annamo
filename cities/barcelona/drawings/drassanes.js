import { Sheet, GLASS, box } from '../../../src/landmarks/kit.js';
import { once, sides, walls, halls } from '../../../src/landmarks/shapes.js';
/* Drassanes Reials, the royal shipyards: long stone halls side by side, each under a tiled gable, open to the sea through great
   round arches that are glazed today. Outline from the city's map, the width of the halls from OpenStreetMap contributors (ODbL). */
const STONE = '#c4a878', PALE = '#d9c398', LONG = Math.atan2(.915, .404), P = 9.4, ACROSS = LONG - Math.PI / 2, v = (x, z) => x * Math.sin(ACROSS) + z * Math.cos(ACROSS), V0 = v(1323.4, 747.6);
const side = once(() => { const s = new Sheet(6, 7, 80); s.stone(STONE, .85, .42, 'rgba(80,55,25,.26)', 0, 0, 6, 7, .14).stains(8, .06); s.r(0, 0, .9, 6.2, '#b89a68').r(0, 6.2, .9, .2, PALE); s.win(2.9, 3.4, 1.1, 2, { top: 'round', edge: PALE, cols: 1, rows: 3, bar: '#4a3a2a' }); return s.r(0, 6.7, 6, .3, PALE); });
const gable = once(() => { const s = new Sheet(P, 7, 90); s.stone(STONE, .85, .42, 'rgba(80,55,25,.26)', 0, 0, P, 7, .14).stains(8, .05); s.fill(1.5, 0, P - 3, 6.5, 'round', PALE).fill(1.95, 0, P - 3.9, 6.05, 'round', '#2c241c').fill(2.05, .1, P - 4.1, 5.9, 'round', GLASS); for (let i = 1; i < 5; i++) s.r(2 + i * (P - 4) / 5 - .05, 0, .1, i === 1 || i === 4 ? 4.9 : 5.8, '#4c3f31'); s.r(2, 2.7, P - 4, .14, '#4c3f31'); for (const x of [0, P - .55]) s.r(x, 0, .55, 7, '#b89a68'); return s; });
export function drassanes(w, units) {
  const big = units.find(u => u.area > 10000); if (!big) return; const eave = 7, c = Math.cos(ACROSS), s = Math.sin(ACROSS);
  for (const u of units) { const tall = u.h > 8 && u.area > 1000, e = tall ? 9.4 : eave, y0 = u.base - w.base; if (u.area < 60) continue;
    halls(w, u.ring, { yaw: ACROSS, P: tall ? 18.2 : P, v0: tall ? v(...u.ring[0]) : V0, eave: y0 + e, rise: tall ? 4.6 : 3, color: '#ab7a60', gable: '#bdab8b' });
    for (const F of sides(u.ring)) { const end = Math.abs(Math.cos(F.yaw - LONG)) > .9; if (!end) { const n = F.w < 3 ? F.w / 6 : Math.round(F.w / 6); w.hang(F, side(), -F.w / 2, F.w / 2, y0 - 3, y0, 0, [0, 0, n, .4]).hang(F, side(), -F.w / 2, F.w / 2, y0, y0 + e, 0, [0, 0, n, 1]); continue; }
      const cs = Math.cos(F.yaw), sn = Math.sin(F.yaw), k = u => (v(F.x + u * cs, F.z - u * sn) - V0) / P, a = k(-F.w / 2), b = k(F.w / 2); w.hang(F, gable(), -F.w / 2, F.w / 2, y0 - 3, y0, 0, [a, 0, b, .02]).hang(F, gable(), -F.w / 2, F.w / 2, y0, y0 + e, 0, [a, 0, b, 1]); const Q = [box(F.w, .25, .3, 0, y0 + e, .05, '#d2c4a6')]; for (let i = Math.ceil(Math.min(a, b)); i <= Math.max(a, b); i++) { const x = -F.w / 2 + (i - a) / (b - a) * F.w; Q.push(box(1.1, e - .6, .9, x, y0 + (e - .6) / 2 - .5, .3, '#b5a484'), box(1.2, .25, 1, x, y0 + e - 1, .3, '#d2c4a6')); } w.put(F, Q); } }
}
