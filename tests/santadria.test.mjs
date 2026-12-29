import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, H } from '../src/shared/land.js';
import { steps, taken, WALLS } from '../cities/barcelona/drawings/steps.js';
import { CHURCH, TERRACE, VILA } from '../cities/barcelona/drawings/santadriaPlan.js';
land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
const c = Math.cos(CHURCH.yaw), s = Math.sin(CHURCH.yaw), at = (a, d) => [CHURCH.x + a * c + d * s, CHURCH.z - a * s + d * c], foot = (a, d) => { const p = at(a, d); return Math.max(H(...p), steps(...p)); };

test('One walks up the steps to the church door from the front and from the side without a ledge', () => {
  assert.equal(foot(0, 2), TERRACE.top);
  for (const way of [t => [0, 12 - t], t => [-6, 12 - t], t => [7, 12 - t], t => [-16 + t, 1.5], t => [-14 + t, 9 - t * .6]]) {
    let was = foot(...way(0)); for (let t = .1; t < 10; t += .1) { const y = foot(...way(t)); assert.ok(Math.abs(y - was) < .1, `${way(t)}: ${was} to ${y}`); was = y; }
  }
});
test('No tree or lamp grows out of the steps or the benches of Plaça de la Vila', () => {
  assert.ok(taken(...at(0, 2)) && taken(...at(-9, 2)) && !taken(...at(0, 12)));
  for (const p of [...VILA.benches, ...VILA.masts, VILA.lift]) assert.ok(taken(...p) && WALLS.some(([a, b, e, f]) => Math.hypot((a + e) / 2 - p[0], (b + f) / 2 - p[1]) < 1.5));
});
