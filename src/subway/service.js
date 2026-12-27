/* When a train comes, how it brakes, when its doors open and when it is gone. Seconds and metres along the platform, 0 being the
   place where its middle stands still. No drawing here. */
import { METRO } from '#city/facts';
const clamp = t => Math.max(0, Math.min(1, t));
const CAR = 17.2;
export const TRAIN = { cars: METRO.cars, car: CAR, long: METRO.cars * CAR, wide: 3.1, high: 2.79, doors: [-6.45, -2.15, 2.15, 6.45], door: 1.24 };
export const WIRE = 3.42; // how high the current rail hangs above the platforms' floor
export const EVERY = 120, STAY = 26; // seconds between trains, sooner than in truth; seconds at the platform (a guess)
const V = 13, A = 1, STOP = V * V / 2 / A, FROM = 145, ROLL = (FROM - STOP) / V;
export const COMES = ROLL + V / A, GOES = COMES + STAY, GONE = GOES + V / A + ROLL;
const SLIDE = 1.3, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/** One train's visit, u seconds after it came into sight. null: the tunnel is empty. Whoever rides (through) also sees what lies before. */
export function visit(u, through = false) {
  if (u < 0 && !through || u >= GONE) return null;
  if (u < ROLL) return { x: -FROM + V * u, v: V, open: 0, brake: 0 };
  if (u < COMES) { const r = COMES - u; return { x: -A * r * r / 2, v: A * r, open: 0, brake: 1 }; }
  if (u < GOES) return { x: 0, v: 0, open: Math.min(smooth((u - COMES - .8) / SLIDE), smooth((GOES - 1.2 - u) / SLIDE)), brake: 0 };
  const t = u - GOES; return t < V / A ? { x: A * t * t / 2, v: A * t, open: 0, brake: 0 } : { x: STOP + V * (t - V / A), v: V, open: 0, brake: 0 };
}
/** Where the clock of each track stands. The two sides don't run together. */
export const since = (T, way) => (T + EVERY - 40 + way * 83) % EVERY;
/** Seconds until the next train stands at the platform; 0 while one is there. */
export const wait = u => u >= COMES && u < GOES ? 0 : u < COMES ? COMES - u : EVERY - u + COMES;
/** The warning before the doors close. */
export const closing = u => u > GOES - 4.6 && u < GOES - 2.4;
/** Seconds in the tunnel between the last sight of one station and the first of the next, that many metres on. */
export const between = metres => Math.max(0, metres - 2 * FROM) / V;
/** The steel poles between the doors, counted from the middle of a car. None by the cab, where wheelchairs come in. */
export const POLES = TRAIN.doors;
/** Whether one can stand there in a train: x along it from its middle, z towards its doors. 'sill': in the doorway. */
export function room(x, z, open = false) {
  const half = TRAIN.long / 2; if (Math.abs(x) > half - 1.7) return false;
  const u = ((x + half) % TRAIN.car) - TRAIN.car / 2, by = TRAIN.doors.find(d => Math.abs(u - d) < TRAIN.door / 2 + .2); if (Math.abs(u) > TRAIN.car / 2 - .75) return Math.abs(z) < .42; // the passage between two cars
  const door = by !== undefined && Math.abs(u - by) < TRAIN.door / 2 - .2;
  if (Math.abs(z) < (door ? 1.2 : by !== undefined || Math.abs(u) > 7 ? .85 : .42)) return true; // between the seats the knees of others leave less room
  return door && open && z > 0 && z < TRAIN.wide / 2 + .45 ? 'sill' : false;
}
/** Where one stands who would stand in a pole: beside it. */
export function beside(x, z) {
  const i = Math.floor((x + TRAIN.long / 2) / TRAIN.car), u = x + TRAIN.long / 2 - (i + .5) * TRAIN.car, p = POLES.find(d => Math.abs(d - u) < .24); if (p === undefined || !i && p === POLES[0] || i === TRAIN.cars - 1 && p === POLES.at(-1)) return [x, z];
  const a = u - p, l = Math.hypot(a, z); return l > .24 ? [x, z] : l < 1e-3 ? [x, .24] : [x + a / l * (.24 - l), z / l * .24];
}
/** The next stop on a way and how far it is, or null at the end of the line. */
export function next(line, way, name) {
  const l = line.ways[way].stops, i = l.findIndex(s => s[0] === name), s = l[i + 1];
  return i < 0 || !s ? null : { name: s[0], metres: s[1] - l[i][1] };
}
