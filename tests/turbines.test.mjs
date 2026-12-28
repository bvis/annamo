import test from 'node:test';
import assert from 'node:assert/strict';
import { land, H } from '../src/shared/land.js';
import { XEMENEIES } from '../cities/barcelona/drawings/skylinePlan.js';
import { YARD_WALLS } from '../cities/barcelona/drawings/yardPlan.js';
import { DOOR, GATE, HALL, HALL_WALLS, PITS, STAIR, WELL, ground, hollow, spot } from '../cities/barcelona/drawings/turbinesPlan.js';
import { steps } from '../cities/barcelona/drawings/steps.js';
import { corners, crosses, world } from './support.mjs';
import { gone } from '../cities/barcelona/drawings/skylinePlan.js';

land.load(world('heights.json'));

test('one can walk from the beach up the stairs and through the door of the turbine hall', () => {
  const u = (STAIR.u0 + STAIR.u1) / 2, door = (DOOR[0] + DOOR[1]) / 2, way = [[u, STAIR.v0 - 3], [u, door], [-HALL.l + 8, door]]; let last = H(...spot(...way[0]));
  for (let k = 0; k < 2; k++) {
    const [a, b] = [way[k], way[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4);
    for (let i = 1; i <= n; i++) { const p = spot(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), y = Math.max(H(...p), steps(...p)); assert.ok(Math.abs(y - last) < .35, `a step of ${(y - last).toFixed(2)} m`); last = y; }
    const line = [...spot(...a), ...spot(...b)]; assert.ok(!HALL_WALLS.some(w => w.hi > last && crosses(w, line)), 'a wall in the way');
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
test('one can walk in from the street, up both flights inside and out of the upper door, and falls through no rail', () => {
  const a = (WELL.v0 + WELL.v1) / 2, b = (WELL.v1 + WELL.v2) / 2, g = (GATE.u0 + GATE.u1) / 2, d = (DOOR[0] + DOOR[1]) / 2;
  const way = [[g, -HALL.w - 5], [g, -9], [WELL.u1 + 2, -9], [WELL.u1 + 2, b], [WELL.u0 - 2, b], [WELL.u0 - 2, a], [WELL.u1 + 2, a], [WELL.u1 + 2, 6], [WELL.u1 - 8, d], [-HALL.l - 2, d]]; let y = H(...spot(...way[0]));
  const shut = (p, q) => HALL_WALLS.some(w => (w.lo === undefined || y > w.lo - .8 && y < w.hi) && crosses(w, [...spot(...p), ...spot(...q)]));
  for (let k = 1; k < way.length; k++) {
    const [p, q] = [way[k - 1], way[k]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 4), at = i => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n];
    for (let i = 1; i <= n; i++) { assert.ok(!shut(at(i - 1), at(i)), `a wall at ${at(i)}, ${y - ground()}`); const s = spot(...at(i)), h = Math.max(H(...s), steps(...s, y)); assert.ok(Math.abs(h - y) < .35, `a step of ${h - y} at ${at(i)}`); y = h; }
  }
  assert.ok(Math.abs(y - ground() - HALL.floor) < .01);
  for (const h of [HALL.floor, HALL.mid]) { y = ground() + h; for (const [p, q, r, t] of PITS) assert.ok(shut([(p + r) / 2, q - 1], [(p + r) / 2, q + 1]) && shut([r + 1, (q + t) / 2], [r - 1, (q + t) / 2])); assert.ok(shut([0, HALL.w - 1], [0, HALL.w + 1])); assert.ok(shut([g, -HALL.w + 1], [g, -HALL.w - 1])); }
});
test('For Aranya, who takes a drawing for solid, the hall is empty from its door to the far end, and its walls are not', () => {
  const v = (DOOR[0] + DOOR[1]) / 2; for (let u = -HALL.l - .5; u < HALL.l - 1; u += .5) { const p = spot(u, v); assert.ok(hollow(...p).every(([lo, hi]) => lo > ground() + HALL.floor + 2 || hi < ground() + HALL.floor), `shut at ${u}`); }
  for (const p of [[-HALL.l, 0], [0, HALL.w], [0, -HALL.w], [HALL.l, 0]]) assert.equal(hollow(...spot(...p)), undefined);
});
