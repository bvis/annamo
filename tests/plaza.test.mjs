import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { variants } from '../src/people/poses.js';
import { benchSitters, plazaPairs } from '../src/street/plaza.js';
import { F, SIDE, fill } from '../src/street/pavement.js';

const abs = r => {
  const o = new Array(r.length);
  let x = 0, z = 0;
  for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; o[i] = x * .1; o[i + 1] = z * .1; }
  return o;
};

function pointInPoly(x, z, rings) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
    }
  }
  return inside;
}

test('benchSitters populates dry benches off-center and clears in rain', () => {
  let dryCount = 0, pairCount = 0, rainCount = 0;
  for (let i = 0; i < 40; i++) {
    const b = [20 + i * 7.5, 40 + i * 5.2, .78, i % 2 ? 1 : -1];
    const dry = benchSitters(b, 0, 0, 0);
    const wet = benchSitters(b, 0, 0, 1);
    dryCount += dry.length;
    if (dry.length === 2) {
      pairCount++;
      assert.notEqual(Math.floor(dry[0].seed*variants), Math.floor(dry[1].seed*variants));
    }
    rainCount += wet.length;
    for (const s of dry) {
      const dist = Math.hypot(s.x - b[0], s.z - b[1]);
      // Offset away from central divider (~0.46-0.48 m) and well inside 0.85 m bench half-width.
      assert.ok(dist > .38 && dist < .65, `unexpected bench offset ${dist}`);
    }
  }
  assert.ok(dryCount > 15, `expected dry bench sitters, got ${dryCount}`);
  assert.ok(pairCount > 0, 'expected some benches with pairs');
  assert.equal(rainCount, 0, 'benches should empty in full rain');
});

test('plazaPairs finds open paved spots on shipped Barcelona tiles outside buildings', () => {
  const raw = JSON.parse(readFileSync('public/world/0_-1.json'))['1_-2'];
  const raised = raw.raised.map(p => p.map(abs));
  const mask = new Uint8Array(SIDE * SIDE);
  for (const p of raised) fill(mask, p);
  const tile = {
    W: {
      units: raw.units.map(u => ({ rings: u[6].map(abs) })),
      trees: raw.trees.map(([x, z, k]) => [x * .1, z * .1, k]),
      things: {
        bench: (raw.things.bench ?? []).map(r => [r[0] * .1, r[1] * .1, ...r.slice(2)]),
        fount: (raw.things.fount ?? []).map(r => [r[0] * .1, r[1] * .1, ...r.slice(2)]),
      },
    },
    tables: (raw.things.table ?? []).map(r => [r[0] * .1, 0, r[1] * .1, r[2], 1]),
    paved(x, z) {
      const i = Math.floor(x * F), j = Math.floor(z * F);
      return i >= 0 && j >= 0 && i < SIDE && j < SIDE && mask[j * SIDE + i] > 0;
    },
  };
  const pairs = plazaPairs(tile);
  assert.ok(pairs.length >= 2, `expected plaza pairs near Plaça Catalunya, got ${pairs.length}`);
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    const sep = Math.hypot(p.a.x - p.b.x, p.a.z - p.b.z);
    assert.ok(sep > .9 && sep < 1.25, `unexpected pair separation ${sep}`);
    assert.ok(tile.paved(p.a.x, p.a.z) && tile.paved(p.b.x, p.b.z));
    for (const u of tile.W.units) {
      assert.equal(pointInPoly(p.a.x, p.a.z, u.rings), false);
      assert.equal(pointInPoly(p.b.x, p.b.z, u.rings), false);
    }
    for (let j = i + 1; j < pairs.length; j++) {
      assert.ok(Math.hypot(p.cx - pairs[j].cx, p.cz - pairs[j].cz) >= 14);
    }
  }
});
