/* What makes a city's squares and hills live, in every city that has it: jets, living statues, launches. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cities, load, worldOf } from '../tools/city.mjs';
import { land, H } from '../src/shared/land.js';
import { insidePoints as inside, toPoints } from '../src/shared/ring.js';
import { downhill } from '../src/player/glide.js';
import { placed, squares, world } from './support.mjs';

for (const id of cities()) {
  const { facts } = await load(id), dir = worldOf(id), tiles = Object.fromEntries(squares(dir)), key = (x, z) => Math.floor(x / 400) + '_' + Math.floor(z / 400);
  const within = (rings, x, z) => { const [a, ...holes] = rings.map(r => toPoints(placed(r))); return inside(a, x, z) && !holes.some(h => inside(h, x, z)); };
  const on = (list, x, z) => list?.some(r => within(r, (x - Math.floor(x / 400) * 400) * 10, (z - Math.floor(z / 400) * 400) * 10));

  test(`${id}: every pond has a kind, and jets rise from water`, () => {
    const water = world('water.json', dir); let jets = 0, dry = 0;
    for (const [k, t] of Object.entries(tiles)) assert.equal(water[k]?.k?.length ?? 0, t.pond?.length ?? 0, `square ${k}: write water.json again`);
    for (const [k, e] of Object.entries(water)) for (const [x, z] of e.j ?? []) { jets++; if (!tiles[k].pond?.some(([p]) => within(p, x, z)) && !e.b?.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) dry++; }
    assert.ok(jets > 1000, `${jets} jets`); assert.ok(dry < jets * .02, `${dry} of ${jets} jets stand on dry ground`);
  });
  test(`${id}: living statues stand on pavement, not in a house`, () => {
    for (const [x, z] of facts.STATUES ?? []) { const t = tiles[key(x, z)]; assert.ok(on(t?.raised, x, z), `${x}, ${z}`); assert.ok(!on(t.units?.map(u => u[6]), x, z), `${x}, ${z}`); }
  });
  test(`${id}: every launch without a lift leads downhill`, () => {
    land.load(world('heights.json', dir));
    for (const s of facts.LAUNCHES ?? []) if (!s.roof) assert.ok(downhill({ ...s, y: H(s.x, s.z) }, H, (x, z) => key(x, z) in tiles), s.name);
  });
}
