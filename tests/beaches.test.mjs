import assert from 'node:assert/strict';
import test from 'node:test';
import { H, land } from '../src/shared/land.js';
import { corners, origin, squares, world } from './support.mjs';
import { insidePoints } from '../src/shared/ring.js';

land.load(world('heights.json'));
const sand = [];
for (const [k, t] of squares()) for (const [c, p] of t.green ?? []) if (c === 'beach') sand.push(p.map(r => corners(r, ...origin(k))));
const inside = (x, z) => sand.some(p => p.filter(r => insidePoints(r, x, z)).length % 2);

test('all nine beaches of the city have sand', () => {
  for (const [name, x, z] of [['Sant Sebastià', 2364, 1189], ['Sant Miquel', 2490, 724], ['Barceloneta', 2674, 302], ['Somorrostro', 2899, -154], ['Nova Icària', 3405, -908], ['Bogatell', 3818, -1324], ['Mar Bella', 4245, -1769], ['Nova Mar Bella', 4522, -2190], ['Llevant', 4758, -2485]])
    assert.ok(inside(x, z), name);
});

test('the beaches run down into the sea and stay dry behind', () => {
  let low = 0, high = 0;
  for (const p of sand) for (const [x, z] of p[0]) { const y = H(x, z) + .17; if (y < .3) low++; else if (y > 1.5) high++; }
  assert.ok(low > 100, `${low} corners under water`); assert.ok(high > 100, `${high} corners up on the dry sand`);
});
