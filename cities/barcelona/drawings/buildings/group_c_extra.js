import { Sheet, GLASS, THREE, front, box, tint, hash, sides } from './kit.js';
/* What the university buildings of group c are drawn with: sheets painted whole, cladding with them, and a few solid pieces. */
const sheets = new Map();
export const paint = (key, W, H, draw, { ppm = 48, tall = false } = {}) => { let s = sheets.get(key); if (!s) { s = new Sheet(W, H, ppm); draw(s); s.tall = tall; sheets.set(key, s); } return s; };
export const mid = u => u.ring.reduce((a, p) => [a[0] + p[0] / u.ring.length, a[1] + p[1] / u.ring.length], [0, 0]);
/** One part: `ground` (one bay, as high as the ground floor) and `upper` (one bay of one storey) along its walls, up to `top`. */
export function clad(w, u, { ground, upper, top = u.h, roof = '#a8a39a', lip = null, lipH = .35, out = .2 }) {
  const up = u.base - w.base, gh = ground ? Math.min(ground.H, top) : 0, all = top > u.h + .05;
  const list = all ? sides(u.ring).map(F => ({ F, lo: 0 })) : u.walls.map(([x0, z0, x1, z1, lo]) => ({ F: front(x0, z0, x1, z1), lo }));
  for (const { F, lo } of list) {
    if (F.w < .05 || top - lo < .2) continue; const h = F.w / 2, n = s => F.w < s.W * .5 ? F.w / s.W : Math.round(F.w / s.W), foot = lo < .3;
    if (foot) w.hang(F, ground ?? upper, -h, h, up - 6, up, 0, [0, 0, .02, .02]);
    if (foot && ground) w.hang(F, ground, -h, h, up, up + gh, 0, [0, 0, n(ground), gh / ground.H]);
    const y0 = Math.max(foot ? gh : lo, gh);
    if (top > y0 + .05) { const floors = (top - gh) / upper.H, k = Math.max(1, Math.round(floors)) / Math.max(floors, .01); w.hang(F, upper, -h, h, y0 + up, top + up, 0, [0, (y0 - gh) / upper.H * k, n(upper), (top - gh) / upper.H * k]); }
    if (lip && F.w > .5) w.put(F, [box(F.w + out, lipH, .2 + out, 0, top, out / 2 - .02, lip)], up);
  }
  w.cap(u.ring, top + up - .04, roof, u.holes);
}
/** The wall of these units nearest to (x, z) that is at least `min` wide, and the unit it belongs to. */
export function wallAt(units, x, z, min = 6) {
  let best = null;
  for (const unit of units) for (const F of sides(unit.ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), a = (x - F.x) * c - (z - F.z) * s, v = Math.max(-F.w / 2, Math.min(F.w / 2, a)), d = Math.hypot(F.x + v * c - x, F.z - v * s - z); if (F.w >= min && (!best || d < best.d)) best = { d, F, at: v, unit }; }
  return best;
}
/** Lettering fixed to a wall, on nothing but the wall's own color. */
export const letters = (text, W, H, bg, ink) => paint('L' + text + W + bg, W, H, s => s.r(0, 0, W, H, bg).text(text, W / 2, H / 2, H * .85, ink, '700 1px Arial, sans-serif', W - .3), { ppm: 70 });
/** A gable end: a triangle `W` wide and `rise` high, `depth` thick, standing at y on a front. */
export const gableEnd = (W, rise, depth, u, y, z, color) => tint(new THREE.ExtrudeGeometry(new THREE.Shape([[-W / 2, 0], [W / 2, 0], [0, rise]].map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false }).translate(u, y, z), color);
export { GLASS, hash };
