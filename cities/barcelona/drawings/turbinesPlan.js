/* The turbine hall of the old power station in Sant Adrià: where it stands, how high its floor is, the stairs up to it, and what stops a foot.
   Along the hall runs u, towards Badalona; across it v, towards the sea. The outline is the Catastro's and the height the laser survey's.
   The floor stands high, as in photographs of its public openings; how high exactly, the stairs and the pits are estimates. */
import { H } from '../../../src/shared/land.js';
export const HALL = { x: 6218.7, z: -4961.2, yaw: .748, l: 86.7, w: 16.55, top: 34.6, floor: 12, bays: 22 };
/** The stairs lie along the end wall: u0 to u1, from the foot at v0 to the landing between v1 and v2. */
export const STAIR = { u0: -91.4, u1: -87, v0: -23, v1: 5, v2: 16 }, DOOR = [8.5, 12.5];
/** Openings in the floor, [u0, v0, u1, v1]. */
export const PITS = [[-62, -4, -34, 7], [-20, -4, 12, 7], [28, -4, 60, 7]];
const c = Math.cos(HALL.yaw), s = Math.sin(HALL.yaw);
const out = (u, v) => [HALL.x + u * c + v * s, HALL.z - u * s + v * c];
/** From the hall's own metres to the city's. */
export const spot = out;
const local = (x, z) => [(x - HALL.x) * c - (z - HALL.z) * s, (x - HALL.x) * s + (z - HALL.z) * c];
const inHall = (u, v) => Math.abs(u) < HALL.l && Math.abs(v) < HALL.w, onStair = (u, v) => u > STAIR.u0 && u <= STAIR.u1 + .4 && v > STAIR.v0 && v < STAIR.v2;
/** The ground in the middle of the hall, from which everything here is measured. */
export const ground = () => H(HALL.x, HALL.z);
/** Height over the sea of the floor or the stairs, or -Infinity beside them. */
export function hallFloor(x, z) {
  if (Math.abs(x - HALL.x) + Math.abs(z - HALL.z) > 150) return -Infinity;
  const [u, v] = local(x, z), y = ground() + HALL.floor; if (inHall(u, v)) return y;
  if (!onStair(u, v)) return -Infinity;
  const k = Math.min(1, (v - STAIR.v0) / (STAIR.v1 - STAIR.v0)), foot = H(...out((STAIR.u0 + STAIR.u1) / 2, STAIR.v0)); return foot + (y - foot) * k;
}
/** How high over the sea the hall is empty at a point, up to its roof or to the lintel of its door; nothing where it is wall. */
export function hollow(x, z) {
  const [u, v] = local(x, z); if (Math.abs(u) < HALL.l - .6 && Math.abs(v) < HALL.w - .6) return ground() + HALL.top - 1.4;
  return u < 0 && u > -HALL.l - .6 && v > DOOR[0] + .3 && v < DOOR[1] - .3 ? ground() + 14.9 : undefined;
}
export const inTurbines = (x, z) => { const [u, v] = local(x, z); return Math.abs(u) < HALL.l + 1 && Math.abs(v) < HALL.w + 1 || onStair(u, v); };
const line = (a, b) => [...out(...a), ...out(...b)], round = ([a, b, e, d]) => [line([a, b], [e, b]), line([e, b], [e, d]), line([e, d], [a, d]), line([a, d], [a, b])];
const { l, w } = HALL, { u0, u1, v0, v2 } = STAIR;
export const HALL_WALLS = [line([-l, -w], [l, -w]), line([l, -w], [l, w]), line([l, w], [-l, w]), line([-l, -w], [-l, DOOR[0]]), line([-l, DOOR[1]], [-l, w]),
  line([u0, v0], [u0, v2]), line([u0, v2], [u1, v2]), line([u1, v0], [u1, -w]), ...PITS.flatMap(round)];
