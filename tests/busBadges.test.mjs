import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUS_BADGES } from '../cities/barcelona/drawings/busBadges.js';
import { BUSES as BARCELONA } from '../cities/barcelona/facts.js';
import { BUSES as ROMA } from '../cities/roma/facts.js';
import { paints } from '../src/transit/operators.js';

test('A city knows all the paints of its buses', () => {
  assert.deepEqual(paints(BARCELONA), ['#df292c', '#ecb82c', '#3399c3', '#3399c3']);
  assert.deepEqual(paints(ROMA), ['#8e2331', '#5d7488']);
});

test('Each paint in Barcelona has a badge of its own, and none is left in the shared code', () => {
  assert.deepEqual(new Set(Object.keys(BUS_BADGES)), new Set(paints(BARCELONA)));
  for (const b of Object.values(BUS_BADGES)) { assert.ok(b.width > 1); assert.equal(typeof b.draw, 'function'); }
  for (const f of ['fleet', 'busBadges']) assert.doesNotMatch(readFileSync(new URL(`../src/traffic/${f}.js`, import.meta.url), 'utf8'), /Aerob|AMB|Metropolit/);
});
