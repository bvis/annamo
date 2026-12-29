import test from 'node:test';
import assert from 'node:assert/strict';
import { bearing, bend, corner, later, off, on, spot } from '../src/traffic/lane.js';
import { StreetNet } from '../src/traffic/streetNet.js';

/** Two streets of a tile: 100 m east with two lanes and both ways, then 80 m south, one way. */
const tile = (stop = []) => ({ ox: 0, oz: 0, W: { stop, edges: [
  [[0, 0], [100, 0], 0, 12, 'Long', [0, 0, 100, 0], [3], -1, null, 0],
  [[100, 0], [100, 80], 1, 8, 'Short', [100, 0, 100, 80], [0], -1, null, 0]] } });
const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} is not ${b}`));

test('A tile brings its streets, both ways where cars may go both ways, and takes them away', () => {
  const net = new StreetNet(), t = tile(), mine = net.add(t);
  assert.deepEqual(mine.map(e => [e.name, e.a, e.b]), [['Long', '0,0', '100,0'], ['Long', '100,0', '0,0'], ['Short', '100,0', '100,80']]);
  assert.equal(net.next({ e: mine[0] }), mine[2]); // never straight back
  assert.equal(net.next({ e: mine[2] }), null);
  net.drop(t); assert.equal(net.all.length, 0); assert.equal(net.next({ e: mine[0] }), null);
});

test('A stop line on the map says where to wait at a red light', () => {
  const net = new StreetNet(), [east] = net.add(tile([[90, -4, 90, 4]])); assert.equal(Math.round(east.halt), 10);
  const red = [0, 0]; assert.equal(Math.round(net.light(red, 60, 3, 1, 0)), 30);
  assert.equal(net.light([2, 2], 60, 3, 1, 0), Infinity); assert.equal(net.light(red, 60, 3, 0, 1), Infinity);
});

test('A lane is found from beside it, and only the one that runs this way', () => {
  const net = new StreetNet(), [east] = net.add(tile()), o = off(east, 0), [, z] = on(east, 50, o);
  near([net.lane(50, z + 1, 1, 0)], [-1]); assert.equal(net.lane(50, 40, 1, 0), null);
});

test('A corner is one curve from lane to lane, and a car knows its way round it', () => {
  const [east, , south] = new StreetNet().add(tile()), c = { e: east, n: south, prev: null, s: 95, lane: 0, shift: 0 };
  near(corner(east, south, 0, 0).slice(0, 2), on(east, 100 - bend(east), off(east, 0)).slice(0, 2)); near(corner(east, south, 0, 1).slice(0, 2), on(south, bend(south), off(south, 0)).slice(0, 2));
  assert.ok(spot(c).turns); assert.ok(!spot({ ...c, s: 50 }).turns);
  const p = later(c, 25); near([p.x, p.z, p.dz], [on(south, 20, off(south, 0))[0], 20, 1]); assert.equal(later(c, 90), null);
  assert.equal(bearing({ ...c, s: 20 }, 80), 0); assert.notEqual(bearing(c, 5), 0);
});
