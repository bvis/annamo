import test from 'node:test';
import assert from 'node:assert/strict';
import { MapView } from '../src/ui/mapView.js';
import { area, inside } from '../src/shared/ring.js';

const view = () => new MapView({ width: 1800, height: 1200, clientWidth: 900, clientHeight: 600 }, [-4000, -3000, 5000, 6000]);
const near = (a, b, by = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < by, `${a} is not ${b}`));

test('a pixel of the big map leads to a place and back', () => {
  const v = view(); v.to(120, -340, 1.5);
  near(v.scr(120, -340), [900, 600]); near(v.world(...v.scr(700, 80)), [700, 80]);
});
test('zooming keeps the place under the finger', () => {
  const v = view(); v.to(500, 500, 1); const at = v.world(300, 900); v.zoom(2.5, 300, 900);
  assert.equal(v.k, 2.5); near(v.world(300, 900), at);
});
test('the big map stays in the city, between all of it and a street corner', () => {
  const v = view(); v.to(99999, -99999, 1e-9); assert.deepEqual([v.x, v.z], [5000, -3000]); assert.ok(1200 / v.k > 9000 * .9);
  v.zoom(1e9); assert.equal(v.k, 5 * v.ratio);
});
test('a tour is shown whole', () => {
  const v = view(), leg = [0, 0, 900, 200, 1500, 1400]; v.frame([leg]);
  for (let i = 0; i < leg.length; i += 2) assert.ok(v.sees(...v.scr(leg[i], leg[i + 1]), 0));
});
test('a place in the court of a U-shaped house is not inside it', () => {
  const u = [0, 0, 30, 0, 30, 30, 20, 30, 20, 10, 10, 10, 10, 30, 0, 30];
  assert.ok(inside(u, 5, 20)); assert.ok(inside(u, 15, 5)); assert.ok(!inside(u, 15, 20)); assert.ok(!inside(u, 40, 5)); assert.equal(Math.abs(area(u)), 700);
});
