import test from 'node:test';
import assert from 'node:assert/strict';
import { land, H } from '../src/shared/land.js';
import { FORT_WALLS, PASS, CUT, DECK, deck, fort } from '../cities/barcelona/drawings/fort.js';
import { corners, crosses, square, world } from './support.mjs';
import { areaOf } from '../src/shared/ring.js';

land.load(world('heights.json'));
const court = [PASS.x - Math.sin(PASS.yaw) * (PASS.l + 8), PASS.z - Math.cos(PASS.yaw) * (PASS.l + 8)], blocked = (...way) => way.slice(1).some((q, i) => FORT_WALLS.some(w => crosses([...way[i], ...q], w)));

test('one can go through the outer gate of the castle and the passage into its courtyard, and no other way', () => {
  assert.ok(!blocked([340, 2124], [360, 2112], [PASS.x + Math.sin(PASS.yaw) * 4, PASS.z + Math.cos(PASS.yaw) * 4], court));
  assert.ok(blocked([340, 2030], [380, 2060])); assert.ok(blocked([380, 2060], court)); assert.ok(blocked([600, 2080], court));
});
test('the ground within the castle walls is even and never below the hill', () => {
  let last = null; for (let t = 0; t <= 1; t += .01) { const x = 352 + (398 - 352) * t, z = 2117 + (2100 - 2117) * t, y = fort(x, z); assert.ok(y >= H(x, z)); if (last !== null) assert.ok(Math.abs(y - last) < .3); last = y; }
  assert.ok(deck(480, 2050) >= DECK - .01); assert.equal(fort(300, 2000), -Infinity); assert.equal(CUT.length, 12);
});
test('the large landmarks are on the map under the numbers they are looked up by', () => {
  for (const [i, j, id, min] of [[1, 5, 1834103, 7000], [-2, 4, 5609279, 40000], [-3, 2, 4965023, 2000], [3, 1, 3663924, 10000], [4, -2, 6224741, 900], [2, 0, 790986, 300], [0, -3, 2634141, 380], [-1, 3, 6104686, 2000]]) {
    const t = square(i, j);
    assert.ok(t.units.some(u => { if (u[2] !== id) return false; return Math.abs(areaOf(corners(u[6][0]))) > min; }), `${id}`);
  }
});
