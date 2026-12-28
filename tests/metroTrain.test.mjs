import test from 'node:test';
import assert from 'node:assert/strict';
import { METRO } from '#city/facts';
import { TRAIN } from '../src/subway/service.js';
import { riders } from '../src/subway/trainRiders.js';
import { BAYS, HEAD, LOW, TOP, along, inner, isFree, openings, roofed, waist } from '../src/subway/trainShape.js';

test('A car is widest at the waist, its lining lies inside, and the roof begins where the side ends', () => {
  for (const y of [LOW, 0, HEAD, TOP]) assert.ok(waist(y) < waist(.75) && inner(y) < waist(y));
  assert.deepEqual(roofed(0), [waist(TOP), TOP]);
  assert.ok(Math.abs(roofed(Math.PI / 2)[1] - TRAIN.high) < 1e-9);
});

test('A share of the way along a list of points falls between two of them', () => {
  const list = [[0, 0], [2, 4], [10, 0]];
  assert.deepEqual([0, .25, .5, .75, 1].map(t => along(list, t)), [[0, 0], [1, 2], [2, 4], [6, 2], [10, 0]]);
});

test('Doors and windows follow one another along the side without touching', () => {
  for (const nose of [-1, 0, 1]) {
    const all = openings(METRO.trains['*'], nose);
    assert.equal(all.filter(h => h.door).length, TRAIN.doors.length);
    all.forEach((h, i) => {
      assert.ok(h.c0 <= h.x0 && h.x1 <= h.c1);
      if (i) assert.ok(all[i - 1].c1 <= h.c0 && all[i - 1].i1 <= h.i0);
    });
  }
});

test('Nobody sits where wheelchairs and bicycles go, or stands in the cab', () => {
  assert.deepEqual(BAYS.filter(x => isFree(1, x, -1)), [4.3]);
  assert.deepEqual(BAYS.filter(x => isFree(0, x, -1)), [0]);
  assert.equal(BAYS.some(x => isFree(0, x, 1)), false);
  for (const nose of [-1, 0, 1]) for (let i = 0; i < 40; i++) for (const q of riders(i, 0, nose, 0)) {
    if (q.sits && q.z < 0) assert.ok(Math.abs(q.x - (nose ? nose * 4.3 : 0)) > 1.2);
    if (nose) assert.ok(q.x * nose < 7);
  }
});
