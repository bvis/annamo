import test from 'node:test';
import assert from 'node:assert/strict';
import {mountLanterns,attachToWall} from '../src/street/lampMount.js';

const start = () => mountLanterns({
  height: () => 12, W: {lamps: [[2,.09,0,1],[3,0,0,0]]}
});

test('open tram platforms and low or unrelated walls retain ground supports', () => {
  const lamps = start();
  assert.equal(lamps.length,1);
  attachToWall(lamps,5,0,-1,0,5,12,16);
  attachToWall(lamps,5,2,-1,0,5,12,22);
  attachToWall(lamps,0,0,1,0,5,12,22);
  attachToWall(lamps,5,0,-1,0,2,12,22);
  assert.equal(lamps[0].wall,undefined);
  assert.deepEqual(lamps[0].pose,[2,12,.09,0,1]);
});

test('a tall facing facade receives the recessed mounting plate', () => {
  const lamps = start();
  attachToWall(lamps,5,0,-1,0,5,12,22);
  assert.deepEqual(lamps[0].wall,[2,12,-.03,0,1]);
});
