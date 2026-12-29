import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PLACES, TAKEN, takes } from '../cities/barcelona/drawings/placedPlan.js';

const root = new URL('../', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, root)));

test('Every finished landmark of Barcelona has a rough and a fine shape', () => {
  const names = Object.keys(PLACES).sort();
  assert.deepEqual(Object.keys(read('cities/barcelona/monuments.json')).sort(), names);
  assert.deepEqual(readdirSync(new URL('public/monuments/', root)).sort(), names.map(n => n + '.json'));
});

test('A house gives way only where its outline says so', () => {
  assert.equal(takes(TAKEN[3079706])({ x: 1015, z: -978 }), true);
  assert.equal(takes(TAKEN[3079706])({ x: 1060, z: -978 }), false);
  assert.equal(takes(TAKEN[4684575])({ x: 0, z: 0 }), true);
});
