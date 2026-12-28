import test from 'node:test';
import assert from 'node:assert/strict';
import { Flock, roosts, strolls } from '../src/people/flocks.js';
import { Walked, Loose, LEASH } from '../src/people/leash.js';
import { inside as inRing } from '../src/shared/ring.js';
import { loft } from '../src/shared/creature.js';

const chance = (seed = 7) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const flock = () => new Flock({ x: 0, z: 0, n: 12, spread: 2.4, room: 9 }, () => 0, () => true, chance());
const run = (f, s, movers = [], roost = false) => { let rose = 0; for (let t = 0; t < s; t += .05) rose += f.update(.05, movers, roost); return rose; };

test('pigeons stay while nobody comes near, and by a rider who stands still', () => {
  const f = flock();
  assert.equal(run(f, 30), 0);
  assert.equal(run(f, 10, [{ x: 0, z: 0, v: 0 }]), 0);
  assert.equal(f.flying, 0);
  for (const b of f.birds) assert.ok(Math.hypot(b.x, b.z) < 6);
});
test('a rider puts the flock to flight, and it settles again once the place is quiet', () => {
  const f = flock(), me = { x: 0, z: 8, v: 7 }; let rose = 0;
  for (let t = 0; t < 2.4; t += .05) { me.z -= 7 * .05; rose += f.update(.05, [me]); }
  assert.ok(rose >= 9, `${rose} took off`);
  assert.ok(f.birds.some(b => b.y > 2));
  for (const b of f.birds) assert.ok(Number.isFinite(b.x + b.y + b.z) && Math.hypot(b.x, b.z) < 16);
  run(f, 40);
  assert.equal(f.flying, 0);
  for (const b of f.birds) assert.equal(b.y, 0);
});
test('a walker only makes the nearest ones move', () => {
  const f = new Flock({ x: 0, z: 0, n: 40, spread: 9, room: 12 }, () => 0, () => true, chance(3)), w = { x: -9, z: 0, v: 1.2 }; let most = 0;
  for (let t = 0; t < 15; t += .05) { w.x += 1.2 * .05; f.update(.05, [w]); most = Math.max(most, f.flying); }
  assert.ok(most > 0 && most < 34, `${most} in the air at once`);
});
test('pigeons leave for the night', () => {
  const f = flock(); run(f, 12, [], true);
  assert.equal(f.flying, 12); assert.ok(f.birds.every(b => b.y > 8));
});
test('flocks gather on open pavement only, apart from each other', () => {
  const bench = Array.from({ length: 40 }, (_, i) => [30 + i % 8 * 45, 40 + (i / 8 | 0) * 70, 0, 1]);
  const t = { ox: 4000, oz: 4000, W: { things: { bench }, trees: [], units: [{ rings: [[200, 0, 400, 0, 400, 400, 200, 400]] }] }, tables: [], paved: () => true };
  const l = roosts(t); assert.ok(l.length > 1);
  l.forEach((a, i) => { assert.ok(a.x < 200); l.slice(0, i).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 34)); });
});
const plaza = () => ({ ox: 4000, oz: -800, W: { flocks: [1000, 1000, 90, 80, 1300, 1000, 60, 30, 3000, 3000, 40, 20], things: {}, trees: [[115, 91]], units: [{ rings: [[290, 290, 310, 290, 310, 310, 290, 310]] }] }, tables: [], paved: () => true });
test('every plaza has its flock, unless a house stands there', () => {
  const l = roosts(plaza()); assert.deepEqual(l.map(f => [f.x, f.z, f.n]), [[100, 100, 80], [130, 100, 30]]);
});
test('people stroll across a plaza, clear of its trees', () => {
  const [r, ...more] = strolls(plaza()); assert.equal(more.length, 0); assert.equal(r.length, 8);
  for (let i = 0; i < 8; i += 2) { const j = (i + 2) % 8, n = 40; for (let k = 0; k < n; k++) assert.ok(Math.hypot(r[i] + (r[j] - r[i]) * k / n - 4115, r[i + 1] + (r[j + 1] - r[i + 1]) * k / n + 709) > 1.4); }
});
test('pigeons land again among people who stroll by, and not on top of each other', () => {
  const f = new Flock({ x: 0, z: 0, n: 60, spread: 9, room: 12 }, () => 0, () => true, chance(11)), w = { x: 0, z: 0, v: 1.3 };
  for (const b of f.birds) f.scare(b);
  for (let t = 0; t < 60; t += .05) { w.x = 9 * Math.cos(t * .144); w.z = 9 * Math.sin(t * .144); f.update(.05, [w]); }
  assert.ok(f.flying < 25, `${f.flying} still in the air`);
  const down = f.birds.filter(b => !b.air), close = down.filter(b => down.some(o => o !== b && Math.hypot(o.x - b.x, o.z - b.z) < .12)); assert.ok(close.length < 9, `${close.length} in one another`);
});
test('a dog keeps within its leash, stops at a tree and comes along again', () => {
  const d = new Walked(0, .56, chance()), o = { x: 0, z: 0, yaw: 0 }, tree = { x: -.9, z: -30 }; let held = 0, least = 9;
  for (let t = 0; t < 90; t += .05) {
    if (!d.holds) o.z -= 1.25 * .05; else held += .05;
    d.update(.05, o, (x, z) => Math.hypot(x - tree.x, z - tree.z) < 60 ? { x: o.x - 1, z: o.z - .5, r: .2 } : null);
    const far = Math.hypot(d.x - o.x, d.z - o.z); assert.ok(far <= LEASH + 1e-6, `${far}`); least = Math.min(least, far);
  }
  assert.ok(held > 2 && held < 30, `${held} s at trees`); assert.ok(least > .3); assert.ok(d.v > .8);
});
test('dogs in a dog area stay inside the fence', () => {
  const ring = [0, 0, 20, 0, 20, 8, 8, 8, 8, 20, 0, 20], inside = (x, z) => inRing(ring, x, z), rnd = chance(5);
  const pack = Array.from({ length: 5 }, () => new Loose(0, .5, [0, 0, 20, 20], inside, rnd)); let fast = 0;
  for (let t = 0; t < 120; t += .05) for (const d of pack) { d.update(.05, pack); assert.ok(inside(d.x, d.z), `${d.x}, ${d.z}`); fast = Math.max(fast, d.v); }
  assert.ok(fast > 2.5);
});
test('the skin of a lofted body looks outward', () => {
  const g = loft([[0, 0, 0, .1, .1, '#fff'], [0, 0, -1, .2, .1, '#fff'], [0, .5, -1.5, .1, .1, '#fff']], 8), p = g.attributes.position, i = g.index.array; let v = 0;
  for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [0, 1, 2].map(n => [p.getX(i[k + n]), p.getY(i[k + n]), p.getZ(i[k + n])]); v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  assert.ok(v > 0);
});
