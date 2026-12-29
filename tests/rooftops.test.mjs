import test from 'node:test';
import assert from 'node:assert/strict';
import { planRoof } from '../src/buildings/roofPlan.js';
import { within } from '../src/shared/ring.js';
import { hash } from '../src/shared/hash.js';

// An L-shaped house of 18 by 16 metres with its street along the north side.
const rings = [[0, 0, 18, 0, 18, 9, 9, 9, 9, 16, 0, 16]];
const walls = [[0, 0, 18, 0, 0, 0], [18, 0, 18, 9, 0, 3]];
const plans = Array.from({ length: 150 }, (_, b) => planRoof({ rings, walls, seed: k => hash(b, 1, k) }));

test('everything on a roof stands on it, and nobody stands inside a penthouse', () => {
  for (const { items, sheds, folk } of plans) {
    for (const s of sheds) for (let i = 0; i < 8; i += 2) assert.ok(within(rings, s.ring[i], s.ring[i + 1]));
    for (const { kind, x, z } of items) if (kind !== 'door' && kind !== 'canopy') assert.ok(within(rings, x, z), kind);
    for (const p of folk) assert.ok(within(rings, p.x, p.z) && !sheds.some(s => within([s.ring], p.x, p.z)));
  }
});
test('roofs differ, and a house has the same roof on every visit', () => {
  const some = kind => plans.filter(p => p.items.some(i => i.kind === kind)).length;
  for (const kind of ['table', 'parasol', 'line', 'panel', 'pergola', 'trough', 'door', 'chimney']) assert.ok(some(kind) > 3, kind);
  assert.ok(plans.some(p => p.sheds.some(s => s.kind === 'loft')) && plans.some(p => p.folk.length));
  assert.deepEqual(planRoof({ rings, walls, seed: k => hash(7, 1, k) }), plans[7]);
});
test('a penthouse the survey knows gets its doors and nothing inside it', () => {
  const setback = [3, 3, 9, 3, 9, 7, 3, 7];
  for (let b = 0; b < 40; b++) {
    const { items, sheds } = planRoof({ rings, walls, setback, seed: k => hash(b, 2, k) });
    assert.equal(sheds.length, 0);
    assert.ok(items.some(i => i.kind === 'door'));
    for (const i of items) if (i.kind !== 'door' && i.kind !== 'canopy') assert.ok(!within([setback], i.x, i.z), i.kind);
  }
});
