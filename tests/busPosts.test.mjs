import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { HIGH, WIDE, placeStops, sheet, waiting } from '../src/transit/stopPlaces.js';

const dir = new URL('../public/world/', import.meta.url), tiles = Object.assign({}, ...readdirSync(dir).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).map(f => JSON.parse(readFileSync(new URL(f, dir)))));
const all = kind => Object.entries(tiles).flatMap(([k, t]) => { const [i, j] = k.split('_').map(Number); return (t.things?.[kind] ?? []).map(r => [r[0] / 10 + i * 400, r[1] / 10 + j * 400, ...r.slice(2)]); });
test('bus stops without a shelter are posts, in the old town above all', () => {
  const posts = all('flag'), shelters = all('bus'), near = (l, x, z) => l.some(r => Math.hypot(r[0] - x, r[1] - z) < 4);
  assert.ok(posts.length > 700 && shelters.length > 1200, `${posts.length} posts, ${shelters.length} shelters`);
  for (const [x, z] of [[231.6, 188.7], [457.2, 172.9]]) { assert.ok(near(posts, x, z)); assert.ok(!near(shelters, x, z)); } // both stops of Riera Alta
  for (const t of Object.values(tiles)) for (const [x, z, yaw, text] of t.things?.flag ?? []) { assert.ok(x >= 0 && x <= 4000 && z >= 0 && z <= 4000 && Number.isFinite(yaw)); assert.equal(text.split('#').length, 3); assert.ok(text.split('#')[2].split(' ').length < 10); }
});
test('the signs of a square fit their sheet and hang away from the road', () => {
  const most = Math.max(...Object.values(tiles).map(t => t.things?.flag?.length ?? 0));
  for (const n of [1, 5, most]) { const s = sheet(n); assert.equal(new Set(s.at.map(String)).size, n); assert.ok(s.w <= 2048 && s.h <= 2048); for (const [x, y] of s.at) assert.ok(x + WIDE < s.w && y + HIGH < s.h); }
  const { posts, faces } = placeStops([[10, 20, 0, 'a#b#c']], () => 5, sheet(1)); assert.equal(posts.length, 1); assert.equal(faces.length, 2); // yaw 0: the road lies towards -z
  for (const f of faces) assert.ok(f[2] > 20.2 && f[1] > 7);
  const w = waiting([10, 20, 0]); assert.ok(w.z > 20 && Math.cos(w.yaw) < -.99);
});
