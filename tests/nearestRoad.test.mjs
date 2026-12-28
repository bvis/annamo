import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestRoad } from '../src/traffic/nearestRoad.js';

const main = { name: 'Main', p: [[0, 0], [100, 0]] }, side = { name: 'Side', p: [[0, 30], [100, 30]] };
const tunnel = { name: 'Tunnel', p: [[0, 5], [100, 5]], ys: [-4, -8] }, everywhere = () => true;

test('One comes back to the nearest road, facing along it and off its corners', () => {
  const at = nearestRoad([main, side], 50, 8, '', everywhere);
  assert.deepEqual([at.x, at.z, at.gy], [50, 0, undefined]);
  assert.equal(at.yaw, Math.PI / 2);
  assert.equal(nearestRoad([main], -20, 0, '', everywhere).x, 15);
  assert.equal(nearestRoad([], 0, 0, '', everywhere), null);
});

test('The road asked for by name is worth a detour, a tunnel is not, nor a road that is not built yet', () => {
  assert.equal(nearestRoad([main, side], 50, 8, 'Side', everywhere).z, 30);
  assert.equal(nearestRoad([main, tunnel], 50, 5, '', everywhere).z, 0);
  assert.equal(nearestRoad([tunnel], 50, 5, '', everywhere).gy, -6);
  assert.equal(nearestRoad([main, side], 50, 8, '', (x, z) => z > 10).z, 30);
});
