import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBin } from '../src/shared/bin.js';

test('the bin is emptied in order, a little at a time, and always by at least one job', () => {
  const bin = makeBin(), done = [];
  bin.add([1, 2, 3].map(n => () => done.push(n)));
  bin.empty(0);
  assert.deepEqual(done, [1]);
  assert.equal(bin.left, 2);
  bin.add([() => done.push(4)]);
  bin.empty(1000);
  assert.deepEqual(done, [1, 2, 3, 4]);
  assert.equal(bin.left, 0);
  bin.empty(1);
});
