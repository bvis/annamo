/* The turbine hall of the old power station in Sant Adrià: where it stands, how high its floor is, the stairs up to it, and what stops a foot.
   Along the hall runs u, towards Badalona; across it v, towards the sea. The outline is the Catastro's and the height the laser survey's.
   Three floors round open shafts, as in photographs of its public openings; how high they lie, the stairs and the size of the shafts are estimates. */
import { H } from '../../../src/shared/land.js';
export const HALL = { x: 6218.7, z: -4961.2, yaw: .748, l: 86.7, w: 16.55, top: 34.6, floor: 12, mid: 6.2, low: .4, bays: 22 };
/** The stairs lie along the end wall: u0 to u1, from the foot at v0 to the landing between v1 and v2. */
export const STAIR = { u0: -91.4, u1: -87, v0: -23, v1: 5, v2: 16 }, DOOR = [8.5, 12.5];
/** The door in the street, in the side towards the chimneys, u0 to u1, with a ramp `out` metres long; and the stairs inside. From the upper floor one goes
    down between v0 and v1 to the middle one at u0, and from there between v1 and v2 back to the ground at u1. */
export const GATE = { u0: -78.2, u1: -71.5, top: 5.2, out: 3.5 }, WELL = { u0: -80, u1: -68, v0: -4, v1: -1, v2: 2 };
/** Shafts through both floors, [u0, v0, u1, v1]. */
export const PITS = [[-62, -4, -34, 7], [-20, -4, 12, 7], [28, -4, 60, 7]];
const c = Math.cos(HALL.yaw), s = Math.sin(HALL.yaw);
const out = (u, v) => [HALL.x + u * c + v * s, HALL.z - u * s + v * c];
/** From the hall's own metres to the city's. */
export const spot = out;
const local = (x, z) => [(x - HALL.x) * c - (z - HALL.z) * s, (x - HALL.x) * s + (z - HALL.z) * c];
const inHall = (u, v) => Math.abs(u) < HALL.l && Math.abs(v) < HALL.w, onStair = (u, v) => u > STAIR.u0 && u <= STAIR.u1 + .4 && v > STAIR.v0 && v < STAIR.v2;
/** The ground in the middle of the hall, from which everything here is measured. */
export const ground = () => H(HALL.x, HALL.z);
/** Heights of what one can stand on inside, from the top down. */
function floors(u, v) {
  const { top, floor, mid, low } = HALL, k = (u - WELL.u0) / (WELL.u1 - WELL.u0);
  if (k > 0 && k < 1 && v > WELL.v0 && v < WELL.v2) return v < WELL.v1 ? [mid + (floor - mid) * k, low] : [mid + (low - mid) * k];
  return PITS.some(([a, b, c, d]) => u > a && u < c && v > b && v < d) ? [low] : [floor, mid, low];
}
const onRamp = (u, v) => u > GATE.u0 && u < GATE.u1 && v <= -HALL.w && v > -HALL.w - GATE.out;
/** Height over the sea of the floor or the stairs under whoever is at height y, the upper floor if that is unknown, or -Infinity beside them. */
export function hallFloor(x, z, y = Infinity) {
  if (Math.abs(x - HALL.x) + Math.abs(z - HALL.z) > 150) return -Infinity;
  const [u, v] = local(x, z), g = ground(), up = g + HALL.floor; if (inHall(u, v)) { const all = floors(u, v); return g + (all.find(h => g + h < y + 1) ?? all.at(-1)); }
  if (onRamp(u, v)) { const foot = H(...out((GATE.u0 + GATE.u1) / 2, -HALL.w - GATE.out)); return foot + (g + HALL.low - foot) * (1 + (v + HALL.w) / GATE.out); }
  if (!onStair(u, v)) return -Infinity;
  const k = Math.min(1, (v - STAIR.v0) / (STAIR.v1 - STAIR.v0)), foot = H(...out((STAIR.u0 + STAIR.u1) / 2, STAIR.v0)); return foot + (up - foot) * k;
}
/** For Aranya: what is solid at a point of the hall, [from, to] over the sea, the roof first and then the floors; nothing where it is wall from top to bottom. */
export function hollow(x, z) {
  const [u, v] = local(x, z), g = ground(), { low } = HALL;
  if (Math.abs(u) < HALL.l - .6 && Math.abs(v) < HALL.w - .6) return [[g + HALL.top - 1.4, Infinity], ...(Math.abs(u - (WELL.u0 + WELL.u1) / 2) < 6.8 && Math.abs(v - WELL.v1) < 3.2 ? [] : floors(u, v).filter(h => h > low).map(h => [g + h - 1.1, g + h - .02]))];
  if (u < 0 && u > -HALL.l - .6 && v > DOOR[0] + .3 && v < DOOR[1] - .3) return [[g + 14.9, Infinity]];
  return v < 0 && v > -HALL.w - .6 && u > GATE.u0 + .3 && u < GATE.u1 - .3 ? [[g + GATE.top, Infinity]] : undefined;
}
export const inTurbines = (x, z) => { const [u, v] = local(x, z); return Math.abs(u) < HALL.l + 1 && Math.abs(v) < HALL.w + 1 || onStair(u, v) || onRamp(u, v); };
const line = (a, b) => [...out(...a), ...out(...b)], round = ([a, b, e, d]) => [line([a, b], [e, b]), line([e, b], [e, d]), line([e, d], [a, d]), line([a, d], [a, b])];
const { l, w } = HALL, { u0, u1, v0, v2 } = STAIR;
/** Walls that stand from `lo` to `hi` over the ground of the hall. One looks over a rail. */
const from = (lo, hi, list, rail) => list.map(s => Object.defineProperties(s, { lo: { get: () => ground() + lo }, hi: { get: () => ground() + hi }, top: { value: rail ? -Infinity : undefined } }));
export const HALL_WALLS = [
  ...from(-2, 15, [line([-l, -w], [GATE.u0, -w]), line([GATE.u1, -w], [l, -w]), line([l, -w], [l, w]), line([l, w], [-l, w]), line([-l, -w], [-l, DOOR[0]]), line([-l, DOOR[1]], [-l, w]), line([u0, v2], [u1, v2]), line([u1, v0], [u1, -w])]),
  ...from(-2, 15, [line([u0, v0], [u0, v2]), ...PITS.flatMap(round), line([WELL.u0, WELL.v0], [WELL.u1, WELL.v0]), line([WELL.u0, WELL.v1], [WELL.u1, WELL.v1]), line([WELL.u0, WELL.v2], [WELL.u1, WELL.v2])], true),
  ...from(GATE.top, 15, [line([GATE.u0, -w], [GATE.u1, -w])]), ...from(-2, 11, [line([-l, DOOR[0]], [-l, DOOR[1]])]),
  ...from(-2, 11, [line([WELL.u1, WELL.v0], [WELL.u1, WELL.v1])], true), ...from(4, 15, [line([WELL.u1, WELL.v1], [WELL.u1, WELL.v2])], true),
  ...from(HALL.floor, 15, [line([WELL.u0, WELL.v0], [WELL.u0, WELL.v2])], true), ...from(-2, 4, [line([WELL.u0, WELL.v0], [WELL.u0, WELL.v2])], true)];
