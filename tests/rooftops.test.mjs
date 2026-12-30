import test from 'node:test';
import assert from 'node:assert/strict';
import { planRoof } from '../src/buildings/roofPlan.js';
import { shed } from '../src/buildings/roofShed.js';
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

test('the walls of a stair house or penthouse face outwards, so none of them is left out of the picture', () => {
  const ring = plans.flatMap(p => p.sheds)[0].ring, faces = [];
  shed({ quad: (a, b, c, d, n) => faces.push({ a, b, c, n }), poly() {} }, ring, 10, 13, null, 0, null);
  assert.equal(faces.length, 8);
  for (const { a, b, c, n } of faces) {
    const u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
    // The side of a triangle that is drawn is the one its corners go round anticlockwise on.
    const front = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    assert.ok(front[0] * n[0] + front[2] * n[2] > 0);
    const middle = [0, 1].map(i => (ring[i] + ring[i + 4]) / 2);
    assert.ok((a[0] - middle[0]) * n[0] + (a[2] - middle[1]) * n[2] > 0);
  }
});
