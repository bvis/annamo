import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pace } from '../src/render/pace.js';
import { floorScale, pictureSize } from '../src/shared/detail.js';
import { blocks, hidesItself, near, nearFirst } from '../src/render/shroud.js';

/** Rides for some seconds on a phone whose frame time follows from the scale. */
const ride = (pace, seconds, time) => { let changes = 0; for (let t = 0; t < seconds;) { const dt = time(pace.scale); t += dt; if (pace.step(dt)) changes++; } return changes; };

test('a computer picture softens no further than its floor', () => {
  const p = new Pace(); p.min = floorScale(2);
  ride(p, 60, s => .01 + .08 * s * s);
  assert.ok(p.scale >= p.min && p.scale < 1, String(p.scale));
  assert.equal(pictureSize(1440, 820, 2, .5).ratio, 1);
  assert.equal(pictureSize(1920, 1080, 1, .5).ratio, .85);
  assert.equal(pictureSize(1440, 820, 2, 1).ratio, 1.5);
});

test('a fast phone keeps the full sharpness', () => {
  const p = new Pace(); assert.equal(ride(p, 120, () => 1 / 60), 0); assert.equal(p.scale, 1);
});
test('a phone that is a little too slow gives up some sharpness for 60 a second', () => {
  const p = new Pace(); ride(p, 20, s => Math.max(1 / 60, .004 + .02 * s * s));
  assert.ok(p.scale < 1 && p.scale >= .75, String(p.scale));
});
test('between 33 and 50 a second the picture never gets blurred for speed', () => {
  const p = new Pace(); ride(p, 60, s => .012 + .015 * s * s); assert.ok(p.scale > .75, String(p.scale));
});
test('a very slow phone goes down to about half', () => {
  const p = new Pace(); ride(p, 60, s => .01 + .08 * s * s); assert.ok(p.scale < .55 && p.scale >= .5, String(p.scale));
});
test('when fewer dots do not help, the sharpness comes back and stays', () => {
  const p = new Pace(); ride(p, 20, () => 1 / 30); assert.equal(p.scale, 1); // a phone that saves power
  assert.ok(ride(p, 600, () => 1 / 30) < 20); assert.ok(p.scale > .7);
});
test('hitches do not count', () => {
  const p = new Pace(); let i = 0; ride(p, 60, () => ++i % 90 ? 1 / 60 : .2); assert.equal(p.scale, 1);
});
test('it does not swing up and down all the time', () => {
  const p = new Pace(); ride(p, 60, s => Math.max(1 / 60, .025 * s * s)); assert.ok(ride(p, 300, s => Math.max(1 / 60, .025 * s * s)) <= 8);
});
test('a hilly grid in blocks keeps every triangle, and each block knows its own extent', () => {
  const n = 60, P = [], I = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { P.push(a, (a * b) % 7, b); if (a < n - 1 && b < n - 1) { const k = b * n + a; I.push(k, k + n + 1, k + 1, k, k + n, k + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const list = blocks(g, n, 28), key = i => i.join(), all = new Set();
  for (const q of list) { const x = q.index.array; for (let i = 0; i < x.length; i += 3) { all.add(key([...x.slice(i, i + 3)])); for (let k = 0; k < 3; k++) assert.ok(q.boundingBox.containsPoint(new THREE.Vector3().fromBufferAttribute(g.attributes.position, x[i + k]))); } }
  assert.equal(list.length, 9); assert.equal(all.size, I.length / 3);
});
test('what is near is painted first, the sky last', () => {
  const o = (renderOrder, z, id) => ({ groupOrder: 0, renderOrder, z, id }), list = [o(1000, 0, 1), o(0, 50, 2), o(0, 5, 3), o(-9, 90, 4)];
  assert.deepEqual(list.sort(nearFirst).map(x => x.id), [4, 3, 2, 1]);
});

test('only touch devices with an Apple chip go without the bare shape of the houses', () => {
  assert.equal(hidesItself('Apple Computer, Inc.', true), true);
  assert.equal(hidesItself('Apple Computer, Inc.', false), false); // a Mac may have another graphics card
  assert.equal(hidesItself('Google Inc.', true), false);
  assert.equal(hidesItself(undefined, true), false);
});

test('drawings far apart go into meshes of their own, and none is lost', () => {
  const at = (x, z) => new THREE.BoxGeometry(4, 4, 4).translate(x, 2, z), all = [at(10, 10), at(1900, 10), at(30, 20), at(10, -1500)], parts = near(all);
  assert.deepEqual(parts.map(l => l.length), [2, 1, 1]);
  assert.deepEqual(new Set(parts.flat()), new Set(all));
});
