import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, H } from '../src/shared/land.js';
import { SEBASTIA, JAUME, MIRAMAR, JAUME_FOOT } from '../cities/barcelona/drawings/skylinePlan.js';
import { taken, WALLS } from '../cities/barcelona/drawings/steps.js';
import { cable, rope, trip, ROPES } from '../cities/barcelona/drawings/cable.js';

land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
const tile = (i, j) => JSON.parse(readFileSync(new URL(`../public/world/${i >> 1}_${j >> 1}.json`, import.meta.url)))[`${i}_${j}`];
const heights = [ROPES[0] + H(...SEBASTIA), ROPES[1] + H(...JAUME), ROPES[2]];

test('the three stations of the cable car stand in one line, 1,300 m long', () => {
  assert.ok(Math.abs(cable.length - 1300) < 15); const a = Math.atan2(JAUME[1] - SEBASTIA[1], JAUME[0] - SEBASTIA[0]), b = Math.atan2(MIRAMAR[1] - JAUME[1], MIRAMAR[0] - JAUME[0]); assert.ok(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < .01);
});
test('the ropes meet their supports and the cabins clear the ground and the harbor by far', () => {
  assert.equal(rope(0, heights), heights[0]); assert.ok(Math.abs(rope(cable.mid, heights) - heights[1]) < 1e-6); assert.ok(Math.abs(rope(cable.length, heights) - heights[2]) < 1e-6);
  for (let d = 0; d < cable.length - 90; d += 5) { const t = d / cable.length, x = SEBASTIA[0] + (MIRAMAR[0] - SEBASTIA[0]) * t, z = SEBASTIA[1] + (MIRAMAR[1] - SEBASTIA[1]) * t; assert.ok(rope(d, heights) - 5.4 > Math.max(0, H(x, z)) + 15, `${d} m down the line`); }
});
test('a cabin travels end to end without a jump, rests, and comes back', () => {
  let last = trip(0), lo = 1, hi = 0; for (let t = 0; t < 1500; t += .5) { const p = trip(t); assert.ok(p >= 0 && p <= 1); assert.ok(Math.abs(p - last) * cable.length < 3); last = p; lo = Math.min(lo, p); hi = Math.max(hi, p); } assert.equal(lo, 0); assert.ok(hi > .9999);
});
test('the buildings of the old town round are on the map, and riders go round the tower on the quay', () => {
  for (const [i, j, id] of [[5, 2, 4493784], [5, 3, 3638361], [3, -1, 7898246], [3, -1, 6824102], [3, -1, 4580161], [3, -1, 7560200], [3, -1, 4428565], [3, -1, 1206458], [1, 1, 4676363], [-11, -4, 1927463], [4, -1, 5289418], [2, -1, 4400589], [2, -2, 4698295], [2, -2, 554639], [2, 0, 743855], [1, -1, 6454685], [3, 1, 1222386], [5, -1, 8338919]]) assert.ok(tile(i, j).units.some(u => u[2] === id), `${id}`);
  assert.ok(taken(...JAUME)); assert.ok(WALLS.filter(w => JAUME_FOOT.some(p => p[0] === w[0] && p[1] === w[1])).length >= JAUME_FOOT.length);
});
