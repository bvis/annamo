import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LENGTH, LastVan, compass } from '../src/player/lastVan.js';

const plan = dir => JSON.parse(readFileSync(new URL(dir + 'courier.json', import.meta.url)));
const seeded = () => { let n = 7; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const me = { x: 0, z: 0 };

for (const [city, dir] of [['Barcelona', '../public/world/'], ['Rome', '../cities/roma/public/world/']]) test(`${city}: the van sets out a good way off and drives on for an hour, honking`, () => {
  const van = new LastVan(plan(dir), seeded()), start = van.routes[0].p[0];
  van.start(start.x, start.z);
  const far = Math.hypot(van.x - start.x, van.z - start.z);
  assert.ok(far > 400 && far < 1300, `${far} m`);
  let honks = 0, driven = 0, longest = 0;
  for (let i = 0; i < 3600 * 20; i++) {
    const { x, z } = van;
    van.step(.05, { rider: me });
    const step = Math.hypot(van.x - x, van.z - z);
    driven += step; longest = Math.max(longest, step);
    if (van.honk) honks++;
  }
  assert.ok(driven > 15000, `${driven} m`);
  assert.ok(longest < 6, `it never leaps: ${longest} m`); // two doors' ends of routes may lie a few metres apart
  assert.ok(honks > 400 && honks < 1500, `${honks} honks`);
});

test('the van is caught by touching it, at any side', () => {
  const van = new LastVan(plan('../public/world/'), seeded());
  van.start(0, 0);
  const s = Math.sin(van.yaw), c = Math.cos(van.yaw);
  assert.ok(van.touches(van.x, van.z, .4));
  assert.ok(van.touches(van.x - s * (LENGTH / 2 + .2), van.z - c * (LENGTH / 2 + .2), .4), 'its nose');
  assert.ok(!van.touches(van.x - s * (LENGTH / 2 + 1), van.z - c * (LENGTH / 2 + 1), .4));
  assert.ok(!van.touches(van.x + c * 2, van.z - s * 2, .4), 'beside it');
});

test('a caught van stands still and is quiet', () => {
  const van = new LastVan(plan('../public/world/'), seeded());
  van.start(0, 0); van.caught = true;
  const { x, z } = van;
  for (let i = 0; i < 400; i++) { van.step(.05, { rider: me }); assert.equal(van.honk, ''); }
  assert.deepEqual([van.x, van.z, van.v], [x, z, 0]);
});

test('it waits behind a vehicle, then pushes past', () => {
  const van = new LastVan(plan('../public/world/'), seeded());
  van.start(0, 0);
  const ahead = { x: van.x - Math.sin(van.yaw) * 6, z: van.z - Math.cos(van.yaw) * 6, yaw: van.yaw, half: 2, w: 1.8 };
  const step = () => van.step(.05, { rider: me, others: [{ ...ahead }] });
  for (let i = 0; i < 30; i++) step();
  assert.ok(van.v < .5, `${van.v}`);
  const { x, z } = van;
  for (let i = 0; i < 120; i++) step();
  assert.ok(Math.hypot(van.x - x, van.z - z) > 5);
});

test('directions by the compass', () => {
  assert.deepEqual([compass(0, -1), compass(1, 0), compass(0, 1), compass(-1, 0), compass(-1, -1)], ['north', 'east', 'south', 'west', 'northwest']);
});
