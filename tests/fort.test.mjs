import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, H } from '../src/shared/land.js';
import { FORT_WALLS, PASS, CUT, DECK, deck, fort } from '../cities/barcelona/drawings/fort.js';

land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
const cross = ([a, b, c, d], [e, f, g, h]) => { const s = (x, y, p, q, u, v) => Math.sign((p - x) * (v - y) - (q - y) * (u - x)); return s(a, b, c, d, e, f) !== s(a, b, c, d, g, h) && s(e, f, g, h, a, b) !== s(e, f, g, h, c, d); };
const court = [PASS.x - Math.sin(PASS.yaw) * (PASS.l + 8), PASS.z - Math.cos(PASS.yaw) * (PASS.l + 8)], blocked = (...way) => way.slice(1).some((q, i) => FORT_WALLS.some(w => cross([...way[i], ...q], w)));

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
    const t = JSON.parse(readFileSync(new URL(`../public/world/${i >> 1}_${j >> 1}.json`, import.meta.url)))[`${i}_${j}`];
    assert.ok(t.units.some(u => { if (u[2] !== id) return false; let x = 0, z = 0; const P = []; for (let k = 0; k < u[6][0].length - 1; k += 2) P.push([x += u[6][0][k], z += u[6][0][k + 1]]); return Math.abs(P.reduce((a, p, n) => { const q = P[(n + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 200 > min; }), `${id}`);
  }
});
