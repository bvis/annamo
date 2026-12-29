import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LizardWalk, FOOT, SIZE, TAIL, beside} from '../src/player/lizardWalk.js';
import {LizardBody, shape} from '../src/player/lizardBody.js';
import {Walls} from '../src/street/walls.js';
import {land} from '../src/shared/land.js';
import {drive, switchTravel, integrateMove, travel} from '../src/player/travel.js';
import {LIZARD as COAT} from '../src/landmarks/plainScenery.js';
import * as THREE from 'three';

land.load({nx: 2, nz: 2, x0: 0, z0: 0, d: [0, 0, 0, 0]}); // flat ground
const beast = () => { const me = {x:0, z:0, yaw:0, y:0, gy:0, h:0}; switchTravel(me, 'lizard'); return me; };
const go = (me, walk, seconds, {forward = 1, turn = 0, run = false} = {}, each) => {
  for (let t = 0; t < seconds; t += 1 / 60) { drive(me, 1 / 60, forward, 0, turn, run); integrateMove(me, 1 / 60); walk.step(me, 1 / 60); each?.(); }
};
const planted = walk => walk.feet.filter(f => !f.from);

test('a foot that stands does not slide, and one foot is always on the ground at a walk', () => {
  const me = beast(), walk = new LizardWalk({height: () => 0});
  walk.rest(me);
  let was = walk.feet.map(f => ({...f}));
  go(me, walk, 6, {}, () => {
    assert.ok(planted(walk).length >= 1);
    walk.feet.forEach((f, i) => { if (!f.from && !was[i].from) assert.deepEqual([f.x, f.z], [was[i].x, was[i].z]); });
    was = walk.feet.map(f => ({...f}));
  });
  assert.ok(Math.abs(me.v - 4.6) < .01);
  for (const f of walk.feet) assert.ok(Math.hypot(f.x - me.x, f.z - me.z) < 3.5 * SIZE);
});

test('it runs, turns, and comes to stand with a foot under each hip', () => {
  const me = beast(), walk = new LizardWalk({height: () => 0});
  walk.rest(me);
  go(me, walk, 3, {run: true});
  assert.ok(Math.abs(me.v - travel.lizard.max) < .01);
  go(me, walk, 2, {turn: 1});
  go(me, walk, 4, {forward: 0});
  assert.ok(walk.settled(me));
  for (const f of walk.feet) assert.ok(Math.abs(Math.hypot(f.x - me.x, f.z - me.z) - FOOT) < .4);
  assert.equal(walk.tail.length, TAIL.length);
  for (const [i, p] of walk.tail.entries()) if (i) assert.ok(Math.abs(Math.hypot(p.x - walk.tail[i - 1].x, p.z - walk.tail[i - 1].z) - (TAIL[i][0] - TAIL[i - 1][0])) < .01);
});

test('it ducks before a bridge and stands up after it', () => {
  const me = beast(), walk = new LizardWalk({height: () => 0, ceiling: (x, z) => z < -30 && z > -40 ? 5.5 : Infinity});
  walk.rest(me);
  let low = 0;
  go(me, walk, 14, {}, () => { if (me.z < -30 && me.z > -40) low = Math.max(low, walk.duck); });
  assert.ok(low > .7, `ducked ${low}`);
  assert.ok(walk.duck < .05);
});

test('it steps beside a car, over low fences and past trunks, but not through a house', () => {
  const p = {x:.2, z:0};
  assert.ok(beside(p, {x:0, z:0, yaw:0, w:1.8, l:4}, .45));
  assert.ok(Math.abs(p.x) >= 1.34 && p.z === 0);
  const walls = new Walls(), at = () => ({x:0, z:0});
  walls.push(Object.assign([-1, .5, 1, .5], {low:true}));
  assert.equal(walls.out(at(), .95, 0, true), null);
  assert.ok(walls.out(at(), .95, 0));
  walls.push(Object.assign([-.16, -.7, .16, -.7], {slim:true}));
  assert.equal(walls.out(at(), .95, 0, true), null);
  walls.push([-2, -.8, 2, -.8]);
  const q = at();
  assert.ok(walls.out(q, .95, 0, true));
  assert.ok(Math.abs(q.z - .15) < 1e-6);
});

test('the body is whole, and its soles stay where the feet were put', () => {
  for (const g of shape(COAT)) {
    for (const name of ['position', 'normal', 'color', 'skinWeight']) assert.ok(g.attributes[name].array.every(Number.isFinite), name);
    assert.equal(g.attributes.normal.count, g.attributes.position.count);
    assert.ok(g.index.array.every(i => i < g.attributes.position.count));
  }
  const me = beast(), walk = new LizardWalk({height: () => 0}), body = new LizardBody(new THREE.Group(), COAT);
  walk.rest(me);
  go(me, walk, 2.3, {}, () => body.update(me, walk, false));
  walk.feet.forEach((f, i) => {
    const bone = body.bones[[14, 17][i]], at = bone.position.clone().multiplyScalar(SIZE).add(body.g.position);
    if (!f.from) assert.ok(Math.hypot(at.x - f.x, at.z - f.z) < .15, `sole ${i} is ${Math.hypot(at.x - f.x, at.z - f.z)} m off`);
  });
});
