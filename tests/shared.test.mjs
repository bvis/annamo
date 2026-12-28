import test from 'node:test';
import assert from 'node:assert/strict';
import { along, alongRing, measured, mix, nearestAlong, pieces, span } from '../src/shared/line.js';
import { bySquare, listAt } from '../src/shared/lists.js';
import { area, areaOf, bounds, circle, clip, middleOf, outward, sidesOf, toPoints } from '../src/shared/ring.js';

const flat = [0, 0, 4, 0, 4, 3, 0, 3], points = toPoints(flat);

test('An outline has a box, an area, a middle, sides and a way round, in either form', () => {
  assert.deepEqual(points, [[0, 0], [4, 0], [4, 3], [0, 3]]);
  assert.deepEqual(bounds([1, 5, -2, 7, 3, 6]), [-2, 5, 3, 7]);
  assert.equal(areaOf(points), 12);
  assert.equal(areaOf(points), area(flat));
  assert.deepEqual(middleOf(points), [2, 1.5]);
  assert.deepEqual(sidesOf(points)[3], [0, 3, 0, 0]);
  assert.equal(outward(points), points);
  assert.deepEqual(outward([...points].reverse()), points);
  assert.ok(circle(1, 2, 3).every(([x, z]) => Math.abs(Math.hypot(x - 1, z - 2) - 3) < 1e-9));
});

test('A straight cut keeps one side of an outline, or all or nothing of it', () => {
  assert.deepEqual(clip(points, p => 1 - p[0]), [[0, 0], [1, 0], [1, 3], [0, 3]]);
  assert.deepEqual(clip(points, () => 1), points);
  assert.deepEqual(clip(points, () => -1), []);
});

test('A place on a line is found by its metres, and on a ring also past the last point', () => {
  const line = measured([[0, 0], [3, 4], [3, 10]]);
  assert.deepEqual(line.map(p => p[2]), [0, 5, 11]);
  assert.equal(span(line), 11);
  assert.deepEqual(along(line, 8), [3, 7, 0, 1]);
  assert.deepEqual(along(line, 0).slice(0, 2), [0, 0]);
  assert.deepEqual(alongRing(measured(points), 13), [0, 1, 0, -1]);
  assert.deepEqual(mix([0, 0], [2, 4], .25), [.5, 1]);
});

test('The nearest spot of a stretch never lies beyond its ends', () => {
  assert.deepEqual([-5, 2, 50].map(x => nearestAlong(x, 7, 0, 0, 10, 0)), [0, .2, 1]);
  assert.equal(nearestAlong(3, 3, 1, 1, 0, 0), 0);
});

test('A long wall comes in short pieces that follow one another', () => {
  const all = pieces([0, 0, 30, 0]);
  assert.deepEqual(all, [[0, 0, 10, 0], [10, 0, 20, 0], [20, 0, 30, 0]]);
});

test('Things are gathered by key and by square of the map', () => {
  const map = new Map();
  listAt(map, 'a').push(1);
  listAt(map, 'a').push(2);
  assert.deepEqual([...map], [['a', [1, 2]]]);
  const squares = bySquare([[5, 0, -5], [120, 0, 10], [8, 0, -90]], 100);
  assert.deepEqual([...squares], [['0,-1', [[5, 0, -5], [8, 0, -90]]], ['1,0', [[120, 0, 10]]]]);
});
