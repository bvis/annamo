import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, H } from '../src/shared/land.js';
import { FALLS, FLIGHTS, FORUM, GUELL, PALACE, SQUARE, WALLS, frame, profile, slope, steps, taken } from '../cities/barcelona/drawings/steps.js';

land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
const tile = (i, j) => JSON.parse(readFileSync(new URL(`../public/world/${i >> 1}_${j >> 1}.json`, import.meta.url)))[`${i}_${j}`];

test('every flight of steps falls all the way, without a jump, and starts and ends near something to stand on', () => {
  assert.equal(FLIGHTS.length, 6);
  for (const f of FLIGHTS) {
    const y = f.y ?? (f.fall ? slope(f) : profile(f));
    for (let i = 1; i < y.length; i++) { assert.ok(y[i] <= y[i - 1] + 1e-9); assert.ok(y[i - 1] - y[i] < .6, `drop of ${y[i - 1] - y[i]} m`); }
    const foot = frame(f, 0, f.l); assert.ok(Math.abs(y.at(-1) - H(foot.x, foot.z)) < .9, `foot ${y.at(-1)} over ${H(foot.x, foot.z)}`);
  }
});
test('one climbs from the gate of Park Güell to the hall, and the square on its roof is only for who is up there', () => {
  let last = -Infinity; for (let d = 29; d > 3; d -= .5) { const p = frame(GUELL, 5.2, d), y = steps(p.x, p.z); assert.ok(y >= last - 1e-9); last = y; }
  const hall = frame(GUELL, 0, -5); assert.equal(steps(hall.x, hall.z, GUELL.floor), GUELL.floor); assert.equal(steps(hall.x, hall.z, GUELL.top), GUELL.top);
  assert.equal(steps(-400, -3400), -Infinity);
});
test('the terrace of the Cascada meets the head of its steps', () => {
  const top = H(FALLS.x, FALLS.z) + FALLS.terrace; assert.ok(Math.abs(steps(2115.7, -871.8, top) - top) < .5); assert.equal(steps(2115.7, -874, top), top); assert.equal(steps(2115.7, -874, top - 6), -Infinity);
});
test('trees and lamps make room for the steps, and walls keep riders out of the pool', () => {
  const p = frame(PALACE, 21, 80); assert.ok(taken(p.x, p.z)); assert.ok(taken(2136, -850)); assert.ok(!taken(...SQUARE[8].map((v, k) => v + [10, 12][k])));
  assert.ok(WALLS.every(w => w.length === 4 && w.every(Number.isFinite))); assert.ok(FORUM.high - FORUM.low === 12);
});
test('the buildings drawn by hand are on the map under the numbers they are looked up by', () => {
  for (const [i, j, id] of [[-3, -6, 7695766], [-2, -9, 6137372], [5, -3, 20000092], [-3, 1, 8724002], [5, -6, 4144910], [12, -9, 4347845], [-2, 3, 5115153], [-8, 0, 738295], [-4, -13, 47446], [4, 2, 6912504], [6, -1, 3372536], [12, -9, 6023933], [5, -6, 5295891], [5, -6, 6447641], [4, -3, 2662504], [-7, 4, 20000190], [-6, 4, 20000397], [5, -2, 8970384], [5, -5, 2165056], [-5, 0, 2234470], [-5, 0, 20000182], [12, -9, 5856093]]) assert.ok(tile(i, j).units.some(u => u[2] === id), `${id}`);
});
