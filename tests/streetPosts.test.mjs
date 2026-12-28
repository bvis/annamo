import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { along, fence, unpack } from '../src/shared/postPlaces.js';
import { inside as inRing } from '../src/shared/ring.js';

const dir = new URL('../public/world/', import.meta.url), tiles = readdirSync(dir).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).flatMap(f => Object.values(JSON.parse(readFileSync(new URL(f, dir)))));
test('bollards and separators of the city lie inside their squares', () => {
  let posts = 0, seps = 0;
  for (const t of tiles) for (const [name, n, kinds] of [['posts', 2, 7], ['seps', 3, 4]]) for (const row of t[name] ?? []) {
    assert.ok(row[0] >= 0 && row[0] < kinds && (row.length - 1) % n === 0);
    for (const [x, z, a = 0] of unpack(row, n)) { assert.ok(x >= 0 && x <= 400 && z >= 0 && z <= 400 && a >= 0 && a <= 3.15); name === 'posts' ? posts++ : seps++; }
  }
  assert.ok(posts > 95000, `${posts} bollards`); assert.ok(seps > 24000, `${seps} separators`);
});
test('every dog area gets a closed fence with one way in', () => {
  let areas = 0;
  for (const t of tiles) for (const d of t.dogs ?? []) {
    let x = 0, z = 0; const ring = d.map((v, i) => i % 2 ? (z += v) / 10 : (x += v) / 10), { rails, gate } = fence(ring); areas++;
    let l = 0; for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, s = Math.hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]); if (s >= .3) l += s; }
    const open = l - rails.reduce((s, r) => s + along(r).l, 0); assert.ok(gate && open > .9 && open < 3.1, `${open} m open`); assert.ok(!inRing(ring, gate.x + Math.sin(gate.yaw) * .3, gate.z + Math.cos(gate.yaw) * .3) || ring.length > 8);
  }
  assert.equal(areas, 89);
});
