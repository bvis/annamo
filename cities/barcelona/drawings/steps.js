import { FORT_WALLS, fort, inFort } from './fort.js';
import { H } from '../../../src/shared/land.js';
import { JAUME_FOOT } from './skylinePlan.js';
import { STORE_WALLS } from './cortePlan.js';
import { seafront, cleared } from './seafrontPlan.js';
import { HALL_WALLS, hallFloor, inTurbines } from './turbinesPlan.js';
import { YARD_WALLS } from './yardPlan.js';
import { terrace, onTerrace, onVila, VILA_WALLS } from './santadriaPlan.js';
import { ramp, inRiver } from './riverPlan.js';
import { pier, PIER_WALLS } from './petroliPlan.js';
import { jetty, SHORE_WALLS } from './marinaPlan.js';
import { insidePoints as within } from '../../../src/shared/ring.js';
/** The Cascada in the Ciutadella: a pool between two arms of steps that climb to the terrace round the arch. Heights over the ground. */
export const FALLS = { x: 2136.5, z: -882, yaw: 0, terrace: 6.8, ring: [[2109.4, -872], [2109.6, -876], [2122.6, -889.6], [2150.4, -889.5], [2163.6, -876.5], [2163.6, -872], [2150, -872], [2142.9, -879.9], [2128.4, -879.9], [2122.3, -872]],
  pool: [[2103.4, -834], [2110, -828], [2123, -816.4], [2132, -813.7], [2142, -813.6], [2154, -818], [2161, -825.5], [2169.6, -834], [2169.6, -844], [2149.7, -844], [2149.7, -872], [2142.8, -879.7], [2128.5, -879.7], [2122.4, -871], [2122.4, -844.6], [2103.4, -844.6]] };
/* Great flights of steps outdoors: a strip on the hillside that whoever walks there climbs. No graphics here. A flight runs from its
   head at (x, z) in the direction `yaw` (forward = sin, cos), `w` metres wide and `l` long, and never dips below the ground. */
const D = .5;
export const frame = (F, a, d, turn = 0) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return { x: F.x + a * c + d * s, z: F.z - a * s + d * c, yaw: F.yaw + turn }; };
/** Heights every half metre down the flight: at least the ground across its whole width, and falling all the way. */
export function profile(f, lift = .3) {
  const n = Math.ceil(f.l / D), y = [];
  for (let i = 0; i <= n; i++) { let h = -1e9; for (const a of [-.5, -.25, 0, .25, .5]) { const p = frame(f, a * f.w, i * D); h = Math.max(h, H(p.x, p.z)); } y.push(h + lift); }
  for (let i = n - 1; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1]);
  return y;
}
/** A flight that falls evenly from a terrace, `fall` above the ground at the head, to the ground at its foot. */
export const slope = f => { const n = Math.ceil(f.l / D), a = H(FALLS.x, FALLS.z) + f.fall, p = frame(f, 0, f.l), b = H(p.x, p.z) + .3; return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const PALACE = { x: -626.4, z: 1493.2, yaw: Math.PI + Math.atan2(.4615, .8871) };
export { PALACE };
/** The Palau Nacional's two flights beside the cascades. */
export const FLIGHTS = [-1, 1].map(s => ({ ...frame(PALACE, s * 21, 47), w: 10, l: 96 }));
/** Park Güell: the hall of columns faces the gate; `d` runs down to it. The square on its roof is level, its hill side lies on the ground. */
export const GUELL = { x: -683, z: -3522, yaw: Math.atan2(.69, .72), floor: 141.5, top: 149.2, foot: 133.2 };
export const SQUARE = [[-672.9, -3531.7], [-677, -3541], [-682, -3553], [-693, -3561], [-703, -3570], [-706, -3582], [-711, -3594], [-723, -3601], [-735, -3599], [-746, -3590], [-750, -3578], [-748, -3568], [-739, -3557], [-730, -3546], [-722, -3535], [-712, -3528], [-702, -3521], [-693, -3512]];
const RISE = 27; // metres from the hall down to the gate, with two landings on the way
const fall = t => { let s = 0; for (const [a, b] of [[0, .27], [.36, .63], [.72, 1]]) s += Math.max(0, Math.min(t, b) - a); return s / .82; };
FLIGHTS.push(...[-1, 1].map(s => ({ ...frame(GUELL, s * 5.2, 2.5), w: 4.6, l: RISE, y: Array.from({ length: RISE / D + 1 }, (_, i) => GUELL.floor - (GUELL.floor - GUELL.foot) * fall(i * D / RISE)) })));
FLIGHTS.push(...[2115.7, 2156.8].map(x => ({ x, z: -872, yaw: 0, w: 9, l: 20, fall: FALLS.terrace })));
/** The Fòrum building floats: only its glass cores touch the square. [x, z, width, depth], turned by 45°. */
export const FORUM = { ring: [[4919, -3256.6], [5040.5, -3128.5], [5091, -3310.6]], low: 17, high: 29, cores: [[4972, -3243, 22, 14], [5038, -3180, 16, 18], [5052, -3272, 24, 14], [5010, -3225, 16, 16]] };
/** The Teatre Nacional: the middle of its front, looking down its steps to the square. */
export const TNC = { x: 2099.5, z: -1960.1, yaw: Math.PI / 4 };
const STAIRS = [[-26.5, 0], [-26.5, 5.6], [26.5, 5.6], [26.5, 0]].map(([a, d]) => { const p = frame(TNC, a, d); return [p.x, p.z]; });
/** What stops a wheel or a foot: [x, z, x, z] in metres. */
const round = (r, open = []) => r.map((p, i) => [...p, ...r[(i + 1) % r.length]]).filter((_, i) => !open.includes(i));
export const WALLS = [...HALL_WALLS, ...YARD_WALLS, ...VILA_WALLS, ...PIER_WALLS, ...SHORE_WALLS, ...FORT_WALLS, ...STORE_WALLS, ...round(SQUARE, [6, 7, 8, 9, 10, 11, 17]), ...round(FALLS.pool), ...round(JAUME_FOOT), ...round(STAIRS, [3]), ...[-1, 1].map(s => { const p = frame(GUELL, s * 14, 0), q = frame(GUELL, s * 14, -9); return [p.x, p.z, q.x, q.z]; }),
  ...FORUM.cores.flatMap(([x, z, a, b]) => round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = frame({ x, z, yaw: Math.PI / 4 }, i * a / 2, j * b / 2); return [p.x, p.z]; })))];
/** Whoever is under the square, among the columns, stays there. */
function square(x, z, y) {
  if (x > 2100 && x < 2170 && z > -890 && z < -871) { const h = H(FALLS.x, FALLS.z) + FALLS.terrace; return y > h - 2 && within(FALLS.ring, x, z) ? h : -Infinity; }
  if (x < -751 || x > -668 || z < -3602 || z > -3508) return -Infinity;
  const h = H(x, z), c = Math.cos(GUELL.yaw), s = Math.sin(GUELL.yaw), a = (x - GUELL.x) * c - (z - GUELL.z) * s, d = (x - GUELL.x) * s + (z - GUELL.z) * c;
  if ((y ?? h) > GUELL.top - 2.5 && within(SQUARE, x, z)) return Math.max(GUELL.top, h + .2);
  return Math.abs(a) < 14 && d < 2.5 && d > -9 ? GUELL.floor : -Infinity;
}
/** Height of the steps in metres above the sea, or -Infinity beside them. */
export function steps(x, z, y) {
  const q = Math.max(square(x, z, y), fort(x, z), seafront(x, z), hallFloor(x, z, y), terrace(x, z), ramp(x, z), pier(x, z, y), jetty(x, z, y)); if (q > -Infinity) return q;
  for (const f of FLIGHTS) {
    const X = x - f.x, Z = z - f.z; if (Math.abs(X) + Math.abs(Z) > f.l * 1.5 + f.w) continue;
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), a = X * c - Z * s, d = X * s + Z * c;
    if (Math.abs(a) > f.w / 2 || d < 0 || d > f.l) continue;
    const y = f.y ??= f.fall ? slope(f) : profile(f), i = Math.min(y.length - 2, Math.floor(d / D)), k = d / D - i; return y[i] + (y[i + 1] - y[i]) * k;
  }
  return -Infinity;
}
/** Where the map's trees, lamps and benches have to make room: on the steps, in the hall and its forecourt, in the pool, on the terrace. */
export function taken(x, z) {
  if (x > 283 && x < 555 && z > 1955 && z < 2200 && inFort(x, z)) return true;
  if (cleared(x, z) || inTurbines(x, z) || onTerrace(x, z) || onVila(x, z) || inRiver(x, z)) return true;
  if (within(JAUME_FOOT, x, z) || within(STAIRS, x, z) || within(FALLS.pool, x, z) || within(FALLS.ring, x, z)) return true;
  if (within(SQUARE, x, z)) return H(x, z) < GUELL.top - .6;
  const local = F => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [(x - F.x) * c - (z - F.z) * s, (x - F.x) * s + (z - F.z) * c]; };
  const [a, d] = local(GUELL); if (Math.abs(a) < 14.5 && d > -10 && d < 3 || Math.abs(a) < 9 && d > 2 && d < 41) return true;
  return FLIGHTS.some(f => { const [a, d] = local(f); return Math.abs(a) < f.w / 2 + 1 && d > -1 && d < f.l + 1; });
}
export const PIECE = { steps, taken, walls: WALLS };
