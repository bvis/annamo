/* What stands on the open ground round the three chimneys: the walls of the empty field beside them and the switchyard behind. Traced from the ICGC
   orthophoto; heights, and the gaps left in the walls to walk through, are estimates. */
import { XEMENEIES } from './skylinePlan.js';
/** The boiler house under each chimney: an oval of A by B half widths, turned by YAW, with a passage GAP wide to either side of its middle. */
export const BOILER = { YAW: .75, A: 14.6, B: 19.7, GAP: 8.8 };
/** Each wall: its corners, and its height. */
export const WALLED = [
  [[[6000, -4899], [6069, -4857], [6139, -4814]], 2.3], [[[6144, -4811], [6241, -4751], [6212, -4704]], 2.3], [[[6209, -4696], [6211, -4681], [6190, -4646], [6118, -4555]], 2.3],
  [[[6112, -4988], [6120, -4986], [6176, -5044], [6187, -5068], [6137, -5106], [6109, -5102], [6073, -5047]], 2.6]];
/** The switchyard's own axes: a corner, and the way its rows run. */
export const YARD = { x: 6131, z: -5047, yaw: .748, l: 48, w: 44, ring: WALLED[3][0] };
const { YAW, A, B, GAP } = BOILER, from = Math.asin(GAP / B), c = Math.cos(YAW), s = Math.sin(YAW);
const shells = XEMENEIES.flatMap(([x, z]) => [-1, 1].map(k => { const r = Array.from({ length: 11 }, (_, i) => { const t = from + (Math.PI - 2 * from) * i / 10, a = A * Math.cos(t) * k, b = B * Math.sin(t) * k; return [x + a * c + b * s, z - a * s + b * c]; }); return [...r, r[0]]; }));
export const YARD_WALLS = [...WALLED.map(([p]) => p), ...shells].flatMap(p => p.slice(1).map((q, i) => [...p[i], ...q]));
