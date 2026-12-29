/* Sant Adrià de Besòs, the parts one walks on or runs into: the terrace of steps before the parish church and what stands on Plaça de la
   Vila. No graphics here. Outlines come from the Catastro, the rest from public photographs and the aerial one, by eye. */
import { H } from '../../../src/shared/land.js';
/** The middle of the church's front; x runs along it to the right, z comes out into the square. */
export const CHURCH = { x: 4443.45, z: -5763.35, yaw: Math.atan2(.5182, .8553) };
/** The terrace is level, the square falls to the west: the steps run out one by one towards the bell tower. */
export const TERRACE = { top: 14.5, x0: -8, x1: 9.2, z1: 3.2, tread: .38, rise: .16, n: 8 };
const c = Math.cos(CHURCH.yaw), s = Math.sin(CHURCH.yaw);
const local = (x, z) => [(x - CHURCH.x) * c - (z - CHURCH.z) * s, (x - CHURCH.x) * s + (z - CHURCH.z) * c];
/** How far beyond the edge of the terrace, or Infinity where there are no steps. */
const beyond = (x, z) => { const [a, d] = local(x, z), T = TERRACE; return d < -.6 || a > T.x1 ? Infinity : Math.max(0, d - T.z1, T.x0 - a); };
export function terrace(x, z) {
  if (Math.abs(x - CHURCH.x) > 16 || Math.abs(z - CHURCH.z) > 16) return -Infinity;
  const T = TERRACE, k = beyond(x, z) / T.tread; if (k > T.n) return -Infinity;
  const y = T.top - T.rise * k; return y > H(x, z) ? y : -Infinity;
}
export const onTerrace = (x, z) => Math.abs(x - CHURCH.x) < 16 && Math.abs(z - CHURCH.z) < 16 && beyond(x, z) < TERRACE.tread * TERRACE.n + .4;
/** Plaça de la Vila: two tall masts of floodlights, the glass lift of the car park and long benches of wood before the plane trees. */
export const VILA = { yaw: Math.atan2(.59, -.81), masts: [[4758.7, -5381.5], [4771.7, -5399.3]], lift: [4768.4, -5405.8], benches: [[4765.4, -5371.6], [4774.8, -5384.2], [4784.4, -5397]] };
const along = ([x, z], l) => { const X = Math.sin(VILA.yaw) * l / 2, Z = Math.cos(VILA.yaw) * l / 2; return [x - X, z - Z, x + X, z + Z]; };
const cube = ([x, z], r) => { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => [x + r * (a * Math.cos(VILA.yaw) + d * Math.sin(VILA.yaw)), z + r * (d * Math.cos(VILA.yaw) - a * Math.sin(VILA.yaw))]); return p.map((q, i) => [...q, ...p[(i + 1) % 4]]); };
export const VILA_WALLS = [...VILA.benches.map(b => along(b, 12)), ...VILA.masts.map(m => along(m, .4)), ...cube(VILA.lift, 1.4)];
/** Trees, lamps and tables of the map keep off the benches, the masts, the lift and the way into the town hall. */
export const onVila = (x, z) => Math.hypot(x - 4755, z + 5350) < 11 || VILA_WALLS.some(([a, b, e, f]) => { const l = (e - a) ** 2 + (f - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (z - b) * (f - b)) / l)); return Math.hypot(x - a - t * (e - a), z - b - t * (f - b)) < 1.5; });
