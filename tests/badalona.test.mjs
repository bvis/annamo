import assert from 'node:assert/strict';
import test from 'node:test';
import { H, land, lower } from '../src/shared/land.js';
import { walls } from '../cities/barcelona/drawings/riverPlan.js';
import { BOATS, LINES, ROCKS, jetty } from '../cities/barcelona/drawings/marinaPlan.js';
import { pier, PIER } from '../cities/barcelona/drawings/petroliPlan.js';
import { world } from './support.mjs';

const harbor = world('harbor.json'); land.load(world('heights.json')); for (const b of Object.values(harbor)) land.split(b);

test('the quays of the canal and the marina lie some three metres under the streets', () => {
  for (const [name, b] of Object.entries(harbor)) {
    const fall = []; for (const { a, b: c, nx, nz } of walls(4, b.line)) { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; assert.ok(lower(m[0] + nx * .5, m[1] + nz * .5) && !lower(m[0] - nx * .5, m[1] - nz * .5), `${name}: sides at ${m}`); fall.push(H(...m, false) - H(...m, true)); }
    fall.sort((p, q) => p - q); const half = fall[fall.length >> 1]; assert.ok(half > 1.8 && half < 5, `${name} ${half}`); assert.ok(fall[0] > -.6, `${name} ${fall[0]}`);
  }
  assert.ok(H(6500, -6240) < 2 && H(6790, -6112) < 2.2);
});
test('every jetty can be walked, and no boat lies across one', () => {
  for (const J of LINES) for (let s = .5; s < J.l; s += 5) assert.ok(jetty(J.a[0] + J.ux * s, J.a[1] + J.uz * s) > 1);
  assert.ok(BOATS.length > 300); for (const b of BOATS) assert.equal(jetty(b.x, b.z), -Infinity);
  assert.ok(ROCKS.length > 500);
});
test('the pier runs level from the promenade out over the sea', () => {
  assert.equal(pier(7250, -6522.5), PIER.y); assert.equal(pier(7250, -6500), -Infinity);
});
