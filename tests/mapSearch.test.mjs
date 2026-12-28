import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPlaces, searchPlaces, nearestLabel, formatDistance, recordTrail, normalize } from '../src/ui/mapSearch.js';

const city = JSON.parse(readFileSync(new URL('../public/world/city.json', import.meta.url)));
const metro = JSON.parse(readFileSync(new URL('../public/world/metro.json', import.meta.url)));
const places = buildPlaces({ ...city, metro });

test('Search matches accents, partial words and ranks landmarks/metro/streets cleanly', () => {
  assert.equal(normalize('Plaça de Catalunya'), 'placa de catalunya');
  const sagrada = searchPlaces(places, 'sagrada familia');
  assert.ok(sagrada.length > 0);
  assert.equal(sagrada[0].name, 'Sagrada Família');
  assert.equal(sagrada[0].kind, 'landmark');

  const sepulveda = searchPlaces(places, 'sepulveda');
  assert.ok(sepulveda.some(p => p.name.includes('Sepúlveda')));

  const gracia = searchPlaces(places, 'gracia');
  assert.ok(gracia.some(p => p.kind === 'hood'));

  const l3 = searchPlaces(places, 'catalunya');
  assert.ok(l3.some(p => p.kind === 'metro'));

  assert.deepEqual(searchPlaces(places, '   '), []);
});

test('Deduplicates streets and metro entrances into single searchable entries', () => {
  const streetEntries = places.filter(p => p.kind === 'street');
  const keys = new Set(streetEntries.map(p => p.key));
  assert.equal(streetEntries.length, keys.size);
  assert.ok(streetEntries.length > 500 && streetEntries.length < city.streets.length);

  const metroEntries = places.filter(p => p.kind === 'metro');
  const mkeys = new Set(metroEntries.map(p => normalize(p.name)));
  assert.equal(metroEntries.length, mkeys.size);
});

test('Nearest label and distance formatting describe clicked map spots', () => {
  assert.ok(nearestLabel(city, 0, 0).length > 0);
  assert.equal(formatDistance(146), '150 m');
  assert.equal(formatDistance(1460), '1.5 km');
});

test('Trail recording filters jitter, splits teleports and bounds length', () => {
  const trail = [];
  assert.equal(recordTrail(trail, 0, 0), true);
  assert.equal(recordTrail(trail, 5, 5), false);
  assert.equal(recordTrail(trail, 20, 0), true);
  assert.equal(recordTrail(trail, 500, 0), true);
  assert.equal(trail[2], null);
  assert.deepEqual(trail[3], [500, 0]);
  for (let i = 1; i <= 30; i++) recordTrail(trail, 500 + i * 20, 0, 14, 12);
  assert.ok(trail.length <= 12);
  assert.notEqual(trail[0], null);
});

test('Every public building is found by its own name, and by its kind in three languages', async () => {
  const { setPlaces, listed } = await import('../src/buildings/places.js');
  setPlaces(JSON.parse(readFileSync(new URL('../public/world/places.json', import.meta.url))));
  const all = [...listed()], full = buildPlaces({ ...city, metro, public: all });
  assert.ok(all.length > 1300);
  const lost = all.filter(([name, x, z]) => !searchPlaces(full, name).some(p => Math.hypot(p.x - x, p.z - z) < 350));
  assert.deepEqual(lost, []);
  for (const [word, kind] of [['theatre', 'Theater'], ['mercado', 'Market'], ['escola', 'School'], ['museu', 'Museum'], ['comisaría', 'Police'], ['bombers', 'Fire station']])
    assert.ok(searchPlaces(full, word).some(p => p.kindOf === kind), word);
  const near = searchPlaces(full, 'mercat', 3, { x: 0, z: 0 });
  assert.equal(near[0].name, 'Mercat de Sant Antoni');
});
