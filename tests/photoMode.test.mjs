import test from 'node:test';
import assert from 'node:assert/strict';
import { makePhotoCamera, fovOf, focalOf, FOOT, CEILING, LENS } from '../src/player/photoCamera.js';

const flat = () => 3;

test('The photo camera starts where the ride looked from, and a lens and its view agree', () => {
  const c = makePhotoCamera();
  c.start({ x: 1, y: 5, z: 2 }, { x: 1, y: 0, z: 0 }, fovOf(35, 1.6), 1.6);
  assert.deepEqual([c.x, c.y, c.z, c.yaw, c.pitch].map(v => +v.toFixed(4)), [1, 5, 2, +(Math.PI / 2).toFixed(4), 0]);
  assert.ok(Math.abs(c.focal - 35) < 1e-9);
  assert.ok(Math.abs(focalOf(fovOf(50, .5), .5) - 50) < 1e-9);
});

test('It moves the way it looks and stays between the ground and the sky', () => {
  const c = makePhotoCamera();
  Object.assign(c, { x: 0, y: 5, z: 0, yaw: 0 });
  c.move(1, { ahead: 1 }, flat);
  assert.ok(c.z < -4 && Math.abs(c.x) < 1e-9);
  c.move(100, { up: -1 }, flat);
  assert.equal(c.y, 3 + FOOT);
  c.move(100, { up: 1, fast: true }, flat);
  assert.equal(c.y, CEILING);
  c.zoom(100);
  assert.equal(c.focal, LENS.max);
});
