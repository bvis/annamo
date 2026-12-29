import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE, PROW, CANOPY, FACE, UPPER, LOUVERS, TOPS, WINDOWS, SLIT, STORE_WALLS, Way, face } from '../cities/barcelona/drawings/cortePlan.js';
import { corners, square } from './support.mjs';

// El Corte Inglés stands on the city's own outline. A rebuilt map must not leave it behind.
const tile = square(2, -2);
const cornersOf = b => tile.units.filter(u => b.includes(u[2])).flatMap(u => u[6].flatMap(r => corners(r, 800, -800)));
const top = s => TOPS.find(([a, b]) => s >= a && s < b)?.[2];

test('the walls, the restaurant floor and the louvers follow the map', () => {
  for (const b of [STORE, PROW, CANOPY]) assert.ok(tile.units.some(u => u[2] === b), `${b} is missing`);
  const all = cornersOf([STORE, PROW, CANOPY]), off = p => Math.min(...all.map(c => Math.hypot(c[0] - p[0], c[1] - p[1])));
  for (const line of [FACE, UPPER, LOUVERS.slice(1)]) for (const p of line) assert.ok(off(p) < 1.1, `${p} is ${off(p).toFixed(1)} m off`);
});
test('the wall is one piece from end to end, and every window sits in it', () => {
  assert.equal(TOPS[0][0], face.from); for (let i = 1; i < TOPS.length; i++) assert.equal(TOPS[i][0], TOPS[i - 1][1]);
  for (const [s, y] of WINDOWS) assert.ok(y < Math.min(top(s - SLIT[0]), top(s + SLIT[0])) && y - SLIT[1] > 1, `window at ${s}, ${y}`);
});
test('the street side of a way is outside, and offsets keep their distance round the corners', () => {
  const w = new Way([[0, 0], [10, 0], [10, 10]]); assert.ok(Math.abs(w.at(5, 2)[1] - 2) < 1e-6); assert.deepEqual(w.at(10, 1, 0).map(v => +v.toFixed(6)), [9, 1]);
  const [x, z] = face.at(30, 3), [a, b] = face.at(30); assert.ok(x < a && z > b, 'the plaza lies to the southwest');
});
test('nobody walks through the shop windows', () => {
  for (let i = 1; i < STORE_WALLS.length; i++) assert.ok(Math.hypot(STORE_WALLS[i][0] - STORE_WALLS[i - 1][2], STORE_WALLS[i][1] - STORE_WALLS[i - 1][3]) < .05, `gap before piece ${i}`);
});
