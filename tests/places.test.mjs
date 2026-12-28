import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, CHURCH, setPlaces, placesAt, civic, eaves, halves, nearby } from '../src/buildings/places.js';

const world = f => JSON.parse(readFileSync(new URL('../public/world/' + f, import.meta.url)));
const places = world('places.json');
const files = new Map();
// A file holds two by two tiles.
const tile = key => {
  const f = key.split('_').map(v => v >> 1).join('_');
  if (!files.has(f)) files.set(f, world(f + '.json'));
  return files.get(f)[key];
};

test('every named place has a kind, a finite spot and a name', () => {
  let names = 0;
  for (const [key, [houses, signs, halls]] of Object.entries(places)) {
    assert.match(key, /^-?\d+_-?\d+$/);
    for (const [, kind] of houses) assert.ok(KINDS[kind], `${key}: kind ${kind}`);
    for (const [x, z, yaw, width, kind, name] of signs) {
      names++;
      assert.ok([x, z, yaw, width].every(Number.isFinite) && width > 0);
      assert.ok(KINDS[kind] && name.trim().length > 1);
    }
    for (const h of halls) assert.ok(Math.abs(Math.hypot(h[4], h[5]) - 1) < .01 && h[6] >= h[7] * .5);
  }
  assert.ok(names > 1000);
});

test('the houses named in places.json stand in their tile', () => {
  let looked = 0;
  for (const key of Object.keys(places)) {
    const ids = new Set(tile(key).units.map(u => u[2]));
    for (const [b] of places[key][0]) { looked++; assert.ok(ids.has(b), `${key}: ${b}`); }
  }
  assert.ok(looked > 900);
});

test('a tile without places is empty, and a look comes out for each kind', () => {
  setPlaces(places);
  assert.equal(placesAt(9999, 9999).signs.length, 0);
  for (let k = 0; k < KINDS.length; k++) for (const r of [0, .3, .99]) {
    const c = civic(k, r, r);
    assert.equal(c.look.length, 3); assert.ok(c.bay > 2 && /^#/.test(c.color));
  }
});

test('a church roof splits along the ridge and stays between eaves and ridge', () => {
  const hall = { kind: CHURCH, x: 0, z: 0, dx: 1, dz: 0, L: 30, W: 12 };
  const parts = halves([[-15, -6], [15, -6], [15, 6], [-15, 6]], hall, 4);
  assert.equal(parts.length, 2);
  for (const p of parts.flat()) assert.ok(p[2] >= 0 && p[2] <= 4);
  assert.ok(eaves(hall, 4) >= 8);
});

test('the name of a building shows before its front, stays a little, and not behind it', () => {
  setPlaces({ '0_0': [[], [[100, 100, 0, 20, 0, 'Escola A', 1, 1], [160, 100, 0, 20, 1, 'Hospital B', 2, 1]], []] }); // both fronts look along +z
  assert.equal(nearby(100, 110), 'Escola A'); assert.equal(nearby(158, 110), 'Hospital B');
  assert.equal(nearby(100, 126), null); assert.equal(nearby(100, 126, 'Escola A'), 'Escola A'); assert.equal(nearby(100, 135, 'Escola A'), null);
  assert.equal(nearby(100, 90), null);
  setPlaces({ '0_0': [[], [[100, 100, 0, 6, 5, 'Chapel', 1, 0], [100, 100, 0, 20, 0, 'Escola A', 1, 1]], []] }); assert.equal(nearby(100, 110), 'Escola A');
  setPlaces(places);
  for (const [, signs] of Object.values(places)) for (const [x, z, yaw] of signs) assert.ok(nearby(x + Math.sin(yaw) * 6, z + Math.cos(yaw) * 6));
});
