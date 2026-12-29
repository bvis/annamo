import test from 'node:test';
import assert from 'node:assert/strict';
import { cities } from '../tools/city.mjs';
import { onPitch, toMap, strokes, fenceStretches } from '../src/street/pitchPlan.js';

test('Painted lines stay on the pitch, at every size', () => {
  for (const [L, W] of [[105, 68], [62, 41], [30, 16], [19, 11]])
    for (const [a, b, c, d] of strokes(L, W)) for (const [u, v] of [[a, b], [c, d]])
      assert.ok(Math.abs(u) <= L / 2 && Math.abs(v) <= W / 2, `${u}, ${v} is off a ${L} by ${W} pitch`);
});

test('A turned pitch knows what lies on it', () => {
  const p = [100, -50, Math.PI / 2, 60, 40], at = toMap(p);
  assert.ok(onPitch(p, ...at(29, 19))); assert.ok(onPitch(p, 100, -22)); assert.ok(!onPitch(p, 128, -50));
});

test('A fence has a gate, and none where the map says there is no room', () => {
  const all = fenceStretches([0, 0, 0, 40, 20]);
  assert.equal(all.length, 34 - 1);
  assert.equal(fenceStretches([0, 0, 0, 40, 20, '0'.repeat(34)]).length, 0);
});

test('Every city\'s pitches are whole', async () => {
  for (const id of cities()) {
    const { default: list } = await import(`../cities/${id}/pitches.js`);
    for (const p of list) {
      assert.equal(p.length, 6); assert.ok(p[3] >= p[4]);
      assert.equal(fenceStretches([...p.slice(0, 5), '']).length + 1, p[5].length, `${id}: the fence of the pitch at ${p[0]}, ${p[1]}`);
    }
  }
});
