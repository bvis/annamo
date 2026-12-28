import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, H } from '../src/shared/land.js';
import { DOOR, HALL, HALL_WALLS, PITS, STAIR, ground, spot } from '../cities/barcelona/drawings/turbinesPlan.js';
import { steps } from '../cities/barcelona/drawings/steps.js';
import { gone } from '../cities/barcelona/drawings/skylinePlan.js';

land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
const crosses = ([ax, az, bx, bz], [cx, cz, dx, dz]) => { const s = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px)); return s(ax, az, bx, bz, cx, cz) !== s(ax, az, bx, bz, dx, dz) && s(cx, cz, dx, dz, ax, az) !== s(cx, cz, dx, dz, bx, bz); };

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
  const units = Object.values(JSON.parse(readFileSync(new URL('../public/world/7_-7.json', import.meta.url)))).flatMap(t => t.units ?? []).filter(u => u[2] === 5583304); assert.ok(units.length);
  for (const u of units) { let x = 0, z = 0, X = 0, Z = 0; const r = u[6][0]; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; X += x; Z += z; } assert.ok(gone(X / r.length * .2 + 6000, Z / r.length * .2 - 5200, u[0] / 10)); }
});
