import { Work, Sheet, box, drum, rod } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/shapes.js';
import { hull } from './marina.js';
import { BAYS, FENCE, HULLS, KIOSK, LIFT, TUBS, YARD, along, inTile } from './gorgSouthPlan.js';
/* What stands in the streets south of the marina of Badalona, by eye after photographs: the green screens of the bridge over the railway,
   the fence of steel slats along the tracks, the boatyard with its blue hoist, a striped kiosk, parking bays among trees in tubs. */
const STEEL = '#aeb4b6', WHITE = '#eceeed', TEAL = '#1f6377', RUST = '#5a4038', OCHRE = '#c39a4b', LINE = '#4f9cc4';
const green = once(() => { const s = new Sheet(2.5, 1.7, 80).r(0, 0, 2.5, 1.7, '#1d7a55'); s.r(0, 1.62, 2.5, .08, '#2f9a6e'); s.g.fillStyle = 'rgba(210,255,235,.12)'; s.g.fillRect(.2, .1, .9, 1.4); return s; });
const pane = once(() => new Sheet(2.5, .7, 60).r(0, 0, 2.5, .7, '#9fb9b6').r(0, .64, 2.5, .06, WHITE).r(0, 0, .06, .7, WHITE).r(1.25, 0, .04, .7, WHITE));
const face = (x, z, dx, dz, w) => ({ x, z, w, yaw: Math.atan2(dz, -dx) });
/** `t`: the tile, with its heights. Adds to its walls what cannot be walked through. */
export function gorgSouth(g, t, ground) {
  const w = new Work([], 0), here = ([x, z]) => inTile(t, x, z), wall = (a, b, o) => t.solid.push(Object.assign([...a, ...b], o));
  // the bridge: screens on the side of the flats
  for (const [kind, X, Z, x2, z2, , , top, up] of t.W.road?.w ?? []) {
    if (kind !== 2) continue; const a = [t.ox + X / 100, t.oz + Z / 100], b = [t.ox + x2 / 100, t.oz + z2 / 100], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (l < .5 || m[0] < 6350 || m[0] > 6570 || m[1] < -5760 || m[1] > -5590) continue;
    const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, h = s => t.height(m[0] - dz * s - t.ox, m[1] + dx * s - t.oz), s = h(1.3) < h(-1.3) ? 1 : -1, n = [-dz * s, dx * s]; if (n[0] * (6400 - m[0]) + n[1] * (-5640 - m[1]) < 0) continue;
    const c = Math.max(1, Math.round(l / 2.5)); for (let i = 0; i < c; i++) { const k = (i + .5) / c, y = (top + (up - top) * k) / 100, F = face(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, dx, dz, l / c); for (const G of [F, { ...F, yaw: F.yaw + Math.PI }]) { w.hang(G, green(), -F.w / 2, F.w / 2, y + .95, y + 2.65, .03); w.hang(G, pane(), -F.w / 2, F.w / 2, y, y + .7, .03); } w.put(F, [box(.09, 2.8, .12, F.w / 2, 1.4, 0, WHITE), box(F.w, .07, .1, 0, .82, 0, WHITE)], y); }
  }
  // the fence along the tracks, and that of the boatyard
  for (const [line, s, high, color] of [[FENCE, .3, 2.2, STEEL], [YARD, .26, 2, WHITE]]) for (const [x, z, dx, dz] of along(line, s)) if (here([x, z])) w.put(face(x, z, dx, dz), [box(.13, high, .04, 0, high / 2, 0, color)], ground(x, z));
  for (const [line, high] of [[FENCE, 2.2], [YARD, 2]]) for (const [x, z, dx, dz, l] of along(line, 6)) if (here([x, z])) { const e = l / 2; w.put(face(x, z, dx, dz), [box(l, .07, .05, 0, high * .82, -.04, STEEL), box(l, .07, .05, 0, .35, -.04, STEEL)], ground(x, z)); wall([x - dx * e, z - dz * e], [x + dx * e, z + dz * e]); }
  if (here([LIFT.x, LIFT.z])) { // the hoist
    const P = []; for (const x of [-5.5, 5.5]) { for (const z of [-5, 5]) { P.push(box(1, 11, 1, x, 6.6, z, TEAL), box(.8, 1.1, 1.6, x, 1.3, z, '#15424f')); for (const e of [-.75, .75]) P.push(drum(.75, .75, .6, 0, -.3, 0, '#24272a', 14).rotateZ(Math.PI / 2).translate(x, .75, z + e * 1.4)); } P.push(box(.9, 1.1, 11, x, 11.6, 0, TEAL), box(.7, .7, 9, x, 2.4, 0, TEAL)); for (const z of [-2.5, 2.5]) P.push(rod([x * .8, 11, z], [x * .45, 4, z], .05, '#2b2e31', .05, 5)); }
    P.push(box(12, 1.3, 1.2, 0, 12.1, -5, TEAL)); for (const z of [-2.5, 2.5]) P.push(box(5, .08, .35, 0, 4, z, '#d8c14a')); w.put(LIFT, P, ground(LIFT.x, LIFT.z));
    const c = Math.cos(LIFT.yaw), s = Math.sin(LIFT.yaw), at = (u, v) => [LIFT.x + u * c + v * s, LIFT.z - u * s + v * c]; for (const x of [-5.5, 5.5]) wall(at(x, -6), at(x, 6), { low: true });
  }
  for (const [x, z, yaw, k, stripe] of HULLS) if (here([x, z])) { const y = ground(x, z), P = hull([], 2.4, 1.25, ['#22395c', '#8b2f2c', '#3b6f7c'][stripe]).map(q => q.scale(k * .8, k * .8, k).translate(0, 1 + k * .2, 0)); for (const v of [-2, 0, 2]) P.push(box(.3, 1.1 + k * .15, .3, 0, (1.1 + k * .15) / 2, v * k, '#6d5a44'), rod([-1.1 * k * .8, 0, v * k], [-.8 * k * .8, 1.2 + k * .4, v * k], .06, '#8a9094', .06, 5), rod([1.1 * k * .8, 0, v * k], [.8 * k * .8, 1.2 + k * .4, v * k], .06, '#8a9094', .06, 5)); P.push(box(1.3 * k * .7, .5 * k, 2.6 * k, 0, 1 + k * 1.4, -.2 * k, WHITE), box(1.32 * k * .7, .2 * k, 2.3 * k, 0, 1 + k * 1.45, -.15 * k, '#26313b')); w.put({ x, z, yaw }, P, y); const d = [Math.sin(yaw) * 3.4 * k, Math.cos(yaw) * 3.4 * k]; wall([x - d[0], z - d[1]], [x + d[0], z + d[1]]); }
  if (here([KIOSK.x, KIOSK.z])) { const P = [box(7, .1, 3, 0, 2.75, 0, WHITE)]; for (let i = 0; i < 28; i++) for (const s of [-1, 1]) P.push(box(.25, 2.7, .06, -3.375 + i * .25, 1.35, s * 1.47, i % 2 ? WHITE : '#6da7c6')); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) P.push(box(.06, 2.7, .25, s * 3.47, 1.35, -1.375 + i * .25, i % 2 ? WHITE : '#6da7c6')); w.put(KIOSK, P, ground(KIOSK.x, KIOSK.z)); const c = Math.cos(KIOSK.yaw), s = Math.sin(KIOSK.yaw), q = [[-3.5, -1.5], [3.5, -1.5], [3.5, 1.5], [-3.5, 1.5]].map(([u, v]) => [KIOSK.x + u * c + v * s, KIOSK.z - u * s + v * c]); q.forEach((p, i) => wall(p, q[(i + 1) % 4])); }
  for (const line of BAYS) for (const [x, z, dx, dz, l] of along(line, 2.6)) if (here([x, z])) { const F = face(x, z, dx, dz), y = ground(x, z); w.put(F, [box(l + .02, .02, 6.6, 0, .012, 0, OCHRE), box(.12, .02, 6.6, l / 2, .02, 0, LINE), box(l, .02, .12, 0, .02, 0, LINE)], y); }
  for (const [x, z] of TUBS) if (here([x, z])) { const F = { x, z, yaw: x > 6590 && z > -5810 ? -.26 : 1.02 }; w.put(F, [[0, 1.3, 2.7, .1], [0, -1.3, 2.7, .1], [1.3, 0, .1, 2.7], [-1.3, 0, .1, 2.7]].map(([u, v, a, b]) => box(a, 1.1, b, u, .55, v, RUST)).concat(box(2.6, .1, 2.6, 0, .9, 0, '#4a3b2c')), ground(x, z)); const r = 1.35; [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]].forEach(([a, b, c, d]) => wall([x + a, z + b], [x + c, z + d], { low: true })); }
  w.done(g);
}
/** The tiles that have any of it. */
export const SOUTH = new Set(['15_-14', '15_-15', '16_-15']);
/** Where it goes: see src/landmarks/pieces.js. */
export const PIECE = { tiles: SOUTH, street: (g, t, at) => gorgSouth(g, t, at.street) };
