import test from 'node:test';
import assert from 'node:assert/strict';
import { soil, sow, patches, DECORATIVE } from '../src/nature/greeneryRules.js';

const square = (x, z, w) => [x, z, x + w, z, x + w, z + w, x, z + w];
const W = {
  green: [['park', [square(0, 0, 200)]], ['playground', [square(20, 20, 30)]], ['scrub', [square(200, 0, 100)]], ['flowerbed', [square(100, 100, 20)]]],
  edges: [[0, 1, 0, 8, 1, [0, 100, 400, 100]]], units: [{ rings: [square(150, 20, 30)] }], trees: [[80, 40]], things: { bench: [[60, 150]] }
};
const at = soil(W, () => true);

test('nothing grows on roads, houses, playgrounds, benches, trunks or outside the green', () => {
  for (const [x, z] of [[50, 100], [50, 103], [165, 35], [35, 35], [60, 150], [80, 40], [350, 350]]) assert.equal(at(x, z), 0, `${x},${z}`);
  assert.equal(at(50, 60), 'lawn');
  assert.equal(at(250, 50), 'wild');
  assert.equal(at(110, 112), 'bed');
  assert.equal(soil(W, () => false)(50, 60), 0);
  assert.equal(soil({ green: [['pitch', [square(0, 0, 50)]]] }, () => true), null);
});

test('a park under trees of the woodland map is wild, a flowerbed there stays a bed', () => {
  const woods = soil(W, () => true, undefined, () => true);
  assert.equal(woods(50, 60), 'wild');
  assert.equal(woods(110, 112), 'bed');
});

test('gardens get decorative shrubs, the wild gets bigger bushes and long grass, the same every time', () => {
  const a = sow(at, 2, -3);
  assert.deepEqual(a, sow(at, 2, -3));
  assert.ok(a.every(([x, z]) => at(x, z)));
  const shrubs = a.filter(p => p[2] === 'shrub'), of = where => shrubs.filter(([x, z]) => at(x, z) === where);
  assert.ok(of('lawn').length > 100 && of('lawn').every(p => p[3] < DECORATIVE));
  assert.ok(of('wild').length > 50 && of('wild').every(p => p[3] >= DECORATIVE));
  assert.ok(a.some(([x, z, what]) => what === 'tuft' && at(x, z) === 'lawn'));
  assert.ok(a.some(p => p[2] === 'tall') && a.filter(p => p[2] === 'tall').every(([x, z]) => at(x, z) === 'wild'));
});

test('blades cover the whole lawn and none reaches over its edge', () => {
  const [whole, quarter, bit] = patches(at, 0, 0, 0, 0);
  assert.ok(whole.length > 20);
  for (const [list, half] of [[whole, .8], [quarter, .4], [bit, .2]]) for (const [x, z] of list) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) assert.ok(at(x + a * (half - .05), z + b * (half - .05)), `${x},${z}`);
});

test('blades grow up to the very edge of the grass, in narrow beds and in cemeteries too', () => {
  const G = { green: [['flowerbed', [[10, 10, 40, 10, 40, 11, 10, 11]]], ['cemetery', [square(60, 10, 20)]]], edges: [[0, 1, 0, 8, 1, [0, 100, 400, 100]]] };
  const turf = soil(G, () => true, undefined, null, true), planted = soil(G, () => true);
  assert.ok(patches(turf, 0, 0, 0, 0)[2].some(([x, z]) => z > 10 && z < 11));
  assert.ok(turf(70, 20));
  assert.equal(planted(70, 20), 0);
  assert.ok(turf(120, 100) === 0 && turf(120, 104.5) === 0);
});
