import { Sheet, GLASS, THREE, box, tint, flat } from '../../../src/landmarks/kit.js';
import { frame } from './steps.js';
import { once, sides, walls, inside } from '../../../src/landmarks/shapes.js';
/* Fundació Joan Miró (Josep Lluís Sert, 1975): white walls that show the boards they were cast in, and quarter-round skylights that
   catch the light and throw it down into the halls. Outline from the city's map, the rest by eye. */
const WHITE = '#e9e7e0', SHADE = '#d2cfc6', GRID = Math.atan2(.66, .75);
const board = once(() => { const s = new Sheet(8, 8, 60); s.r(0, 0, 8, 8, WHITE); for (let j = 0; j < 40; j++) s.r(0, j * .2, 8, .012, 'rgba(90,86,76,.16)'); for (const y of [2.6, 5.3]) s.r(0, y, 8, .035, 'rgba(90,86,76,.35)'); for (const x of [0, 4]) s.r(x, 0, .03, 8, 'rgba(90,86,76,.3)'); s.tall = true; return s.stains(14, .035); });
const open = once(() => { const s = new Sheet(8, 8, 60); s.g.drawImage(board().c, 0, 0, 8, 8); s.r(.8, .3, 6.4, 3.4, '#b9b5aa').r(.95, .3, 6.1, 3.25, '#2c2f30').r(1, .35, 6, 3.15, GLASS); for (let i = 1; i < 4; i++) s.r(1 + i * 1.5, .3, .09, 3.2, '#4c4f50'); return s; });
/** A scoop of light: a quarter of a cylinder, glass on its upright side. */
function scoop(w, x, z, yaw, W, R, y) {
  const F = { x, z, yaw }, N = 7, P = [], q = t => [R * Math.cos(t), R * Math.sin(t)]; for (let i = 0; i < N; i++) { const a = i / N * Math.PI / 2, b = (i + 1) / N * Math.PI / 2, [d0, h0] = q(a), [d1, h1] = q(b), m = (a + b) / 2; P.push(flat([[-W / 2, y + h0, -d0 + R / 2], [-W / 2, y + h1, -d1 + R / 2], [W / 2, y + h1, -d1 + R / 2], [W / 2, y + h0, -d0 + R / 2]], [0, Math.sin(m), -Math.cos(m)], WHITE)); for (const e of [-1, 1]) { const T = [[e * W / 2, y, R / 2], [e * W / 2, y + h0, -d0 + R / 2], [e * W / 2, y + h1, -d1 + R / 2]]; P.push(flat(e > 0 ? T : T.reverse(), [e, 0, 0], SHADE)); } }
  P.push(box(W, .25, .25, 0, y + R, R / 2, WHITE), box(W, .3, .25, 0, y + .15, R / 2, WHITE)); w.hang(F, pane(), -W / 2, W / 2, y + .3, y + R - .1, R / 2 + .02, [0, 0, W / 3, 1]); w.put(F, P);
}
const pane = once(() => { const s = new Sheet(3, 2.4, 60); s.r(0, 0, 3, 2.4, '#dfe3e2').r(.06, .05, 1.4, 2.3, GLASS).r(1.56, .05, 1.38, 2.3, GLASS); return s; });
export function fundacioMiro(w, units) {
  const main = units.find(u => u.area > 2000); if (!main) return; const other = (u, x, z) => units.find(o => o !== u && inside(o.ring, x, z) && !(o.holes ?? []).some(h => inside(h, x, z)));
  for (const u of units) { const y0 = u.base - w.base, top = y0 + (u === main ? 6.4 : u.h > 9 ? 9.4 : u.h < 5 ? 4 : 6.4);
    for (const F of sides(u.ring)) { const m = frame(F, 0, .7), glass = F.w > 6.5 && !other(u, m.x, m.z), s = glass ? open() : board(), n = F.w / 8, k = glass ? Math.max(1, Math.round(n)) : n; w.hang(F, board(), -F.w / 2, F.w / 2, y0 - 16, y0, 0, [0, 0, n, 2]); w.hang(F, s, -F.w / 2, F.w / 2, y0, top, 0, [0, 0, k, (top - y0) / 8]); if (F.w > .6) w.put(F, [box(F.w + .1, .35, .35, 0, top + .1, -.1, WHITE)]); }
    const holes = (u.holes ?? []).filter(h => h.length); for (const h of holes) { const yard = u === main; if (yard) walls(w, h, open(), y0 - 1, top, true); } w.cap(u.ring, top, '#c9c5ba', holes);
    if (u.h > 9) { const long = u.ring.map((p, i) => { const q = u.ring[(i + 1) % u.ring.length]; return [Math.hypot(q[0] - p[0], q[1] - p[1])]; }); const W = Math.min(9, Math.sqrt(u.area) * .95, Math.max(...long.map(l => l[0])) * 1.05); for (const d of u.area > 75 ? [-2.9, .9] : [-1]) { const c = frame({ x: u.x, z: u.z, yaw: GRID + Math.PI / 2 }, 0, d + .9); if (inside(u.ring, c.x, c.z)) scoop(w, c.x, c.z, GRID + Math.PI / 2, W * .8, 2.6, top); } }
  }
  const y = main.base - w.base + 6.4; for (let a = -60; a <= 60; a += 10.5) for (let d = -60; d <= 60; d += 7) { const c = frame({ x: -92, z: 1489, yaw: GRID }, a, d), ok = [[-4, -1.6], [4, -1.6], [4, 1.6], [-4, 1.6], [0, 0]].every(([p, q]) => { const e = frame(c, p, q); return inside(main.ring, e.x, e.z) && !main.holes.some(h => inside(h, e.x, e.z)) && !other(main, e.x, e.z); }); if (ok) scoop(w, c.x, c.z, GRID, 7.6, 2.6, y); }
}
