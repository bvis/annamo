import test from 'node:test';
import assert from 'node:assert/strict';
import { land, H } from '../src/shared/land.js';
import { XEMENEIES } from '../cities/barcelona/drawings/skylinePlan.js';
import { YARD_WALLS } from '../cities/barcelona/drawings/yardPlan.js';
import { DOOR, HALL, HALL_WALLS, PITS, STAIR, ground, hollow, spot } from '../cities/barcelona/drawings/turbinesPlan.js';
import { steps } from '../cities/barcelona/drawings/steps.js';
import { corners, crosses, world } from './support.mjs';
import { gone } from '../cities/barcelona/drawings/skylinePlan.js';

land.load(world('heights.json'));

test('one can walk from the beach up the stairs and through the door of the turbine hall', () => {
  const u = (STAIR.u0 + STAIR.u1) / 2, door = (DOOR[0] + DOOR[1]) / 2, way = [[u, STAIR.v0 - 3], [u, door], [-HALL.l + 8, door]]; let last = H(...spot(...way[0]));
  for (let k = 0; k < 2; k++) {
    const [a, b] = [way[k], way[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4);
    for (let i = 1; i <= n; i++) { const p = spot(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), y = Math.max(H(...p), steps(...p)); assert.ok(Math.abs(y - last) < .35, `a step of ${(y - last).toFixed(2)} m`); last = y; }
    const line = [...spot(...a), ...spot(...b)]; assert.ok(!HALL_WALLS.some(w => crosses(w, line)), 'a wall in the way');
  }
  assert.ok(Math.abs(last - ground() - HALL.floor) < .01);
});
test('the pits lie inside the hall, and the plain house of the map gives way to the drawing', () => {
  for (const [a, b, c, d] of PITS) assert.ok(a > -HALL.l && c < HALL.l && b > -HALL.w && d < HALL.w);
  const units = Object.values(world('7_-7.json')).flatMap(t => t.units ?? []).filter(u => u[2] === 5583304); assert.ok(units.length);
  for (const u of units) { const r = corners(u[6][0], 6000, -5200), mid = k => r.reduce((t, p) => t + p[k], 0) / r.length; assert.ok(gone(mid(0), mid(1), u[0] / 10)); }
});
test('One can walk into the field beside the chimneys from the street and out of it to the sea, and not through its walls', () => {
  for (const [x, z] of XEMENEIES) { const way = [x - 25, z + 23.3, x + 25, z - 23.3]; assert.ok(!YARD_WALLS.some(w => crosses(w, way)), 'the passage under a chimney is shut'); }
  const free = (a, b) => !YARD_WALLS.some(w => crosses(w, [...a, ...b]));
  assert.ok(free([5975, -4925], [5970, -4870])); assert.ok(free([6190, -4702], [6225, -4699])); assert.ok(!free([6100, -4830], [6110, -4850]));
});
test('For Aranya, who takes a drawing for solid, the hall is empty from its door to the far end, and its walls are not', () => {
  const v = (DOOR[0] + DOOR[1]) / 2; for (let u = -HALL.l - .5; u < HALL.l - 1; u += .5) { const p = spot(u, v); assert.ok(hollow(...p) > ground() + HALL.floor + 2, `shut at ${u}`); }
  for (const p of [[-HALL.l, 0], [0, HALL.w], [0, -HALL.w], [HALL.l, 0]]) assert.equal(hollow(...spot(...p)), undefined);
});
