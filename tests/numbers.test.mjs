import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, lerp, smooth, smoothstep, turnTo, wrap } from '../src/shared/numbers.js';
import { noise, trait } from '../src/shared/hash.js';

test('clamp holds a number between its ends, 0 and 1 unless told otherwise', () => {
  assert.deepEqual([-2, .4, 7].map(v => clamp(v)), [0, .4, 1]);
  assert.deepEqual([-2, .4, 7].map(v => clamp(v, -1, 5)), [-1, .4, 5]);
  assert.equal(lerp(10, 20, .25), 12.5);
});
test('smooth steps start and end level and stay there', () => {
  assert.deepEqual([-1, 0, .5, 1, 2].map(smooth), [0, 0, .5, 1, 1]);
  assert.equal(smoothstep(10, 20, 15), .5);
  assert.equal(smoothstep(20, 10, 9), 1); // the ends may run downwards
});
test('headings turn the shorter way round, and no further than allowed', () => {
  assert.ok(Math.abs(wrap(Math.PI * 1.5) + Math.PI / 2) < 1e-12);
  assert.ok(Math.abs(turnTo(3, -3, .1) - 3.1) < 1e-12); // across the seam at π
  assert.ok(Math.abs(turnTo(0, .05, .1) - .05) < 1e-12);
});
test('fixed chance gives the same number for the same place, from 0 up to 1', () => {
  for (const f of [noise, trait]) for (let i = -50; i < 50; i++) { const v = f(i * .7, i); assert.equal(v, f(i * .7, i)); assert.ok(v >= 0 && v < 1); }
});
