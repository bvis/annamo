import test from 'node:test';
import assert from 'node:assert/strict';
import { haze, outlook } from '../src/sky/skyMath.js';

const seen = (d, up) => Math.exp(-((haze(up) * d) ** 2)); // what the haze leaves of a thing d metres away

test('In the street haze and houses are as they were', () => {
  for (const up of [0, 5, 10]) { assert.equal(haze(up), .00096); assert.equal(outlook(1900, 4500, up), 1900); assert.equal(outlook(3300, 6000, up), 3300); }
});

test('Whoever climbs sees further, without a jump, and never the end of the houses', () => {
  for (let up = 0; up < 700; up += 5) {
    assert.ok(haze(up + 5) <= haze(up) && haze(up) - haze(up + 5) < 3e-5);
    assert.ok(outlook(1900, 4500, up + 5) >= outlook(1900, 4500, up));
  }
  for (const edge of [1600, 3000, 4500, 9000]) assert.ok(Math.exp(-((haze(590, edge) * edge) ** 2)) < .16, `the end of the world ${edge} m away`);
  assert.equal(haze(590, 9000), haze(590));
  assert.ok(seen(2000, 590) > .6 && seen(2000, 0) < .03);
  for (const [street, high] of [[1900, 4500], [3300, 6000]]) for (let up = 0; up < 700; up += 5) assert.ok(seen(outlook(street, high, up), up) < .2, `${street} m, ${up} m up`);
});
