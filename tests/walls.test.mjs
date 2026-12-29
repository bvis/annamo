import test from 'node:test';
import assert from 'node:assert/strict';
import { land } from '../src/shared/land.js';
import { Walls } from '../src/street/walls.js';

land.load({ nx: 2, nz: 2, x0: 0, z0: 0, d: [0, 0, 0, 0] }); // flat ground
const built = (...walls) => { const w = new Walls(); for (const [s, tag] of walls) w.push(Object.assign(s, { top: 10 }), tag); return w; };

test('A wall pushes out what comes too close, straight away from it', () => {
  const walls = built([[-5, 0, 5, 0], 'a']), p = { x: 1, z: .2 };
  assert.deepEqual(walls.out(p, .5, 0).map(Math.round), [0, 1]);
  assert.ok(Math.abs(p.z - .5) < 1e-9 && p.x === 1);
  assert.equal(walls.out({ x: 1, z: .6 }, .5, 0), null);
});

test('One sees as far as the nearest wall, and past those that are lower than the eye', () => {
  const walls = built([[-5, 4, 5, 4], 'a'], [[-5, 6, 5, 6], 'b']);
  assert.ok(Math.abs(walls.ray(0, 0, 0, 8, 0) - .5) < 1e-9);
  assert.equal(walls.ray(0, 0, 0, 3, 0), 1);
  walls.drop('a');
  assert.ok(Math.abs(walls.ray(0, 0, 0, 8, 0) - .75) < 1e-9);
  const low = new Walls(); low.push(Object.assign([-5, 4, 5, 4], { top: .5 }));
  assert.equal(low.ray(0, 0, 0, 8, 0), 1);
});

test('A wall of the ring road counts only at its own height', () => {
  const walls = new Walls(); walls.push(Object.assign([-5, 0, 5, 0], { top: 9, lo: 5, hi: 8 }));
  assert.equal(walls.out({ x: 0, z: .1 }, .5, 0), null);
  assert.ok(walls.out({ x: 0, z: .1 }, .5, 6));
});
