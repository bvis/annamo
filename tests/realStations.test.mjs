import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cities, load, worldOf } from '../tools/city.mjs';
import { arrive, changing, floor, leaving, plan } from '../src/subway/plan.js';
import { entrances, links } from '../src/subway/net.js';
import { TRAIN, room } from '../src/subway/service.js';

/** Everywhere one can walk to from a spot, in steps of G metres. */
function reach(p, a, G = .3) {
  const key = q => Math.round((q.x - a.x) / G) + ',' + Math.round((q.z - a.z) / G) + ',' + Math.round(q.y), seen = new Set([key(a)]), out = new Set(), to = new Set(), decks = new Set(), todo = [a];
  while (todo.length) {
    const q = todo.pop(), k = leaving(p, q), l = changing(p, q); if (k || l) { k ? out.add(k) : to.add(l); continue; } if (q.y < .01 && Math.abs(q.x) < 30) decks.add(Math.sign(q.z));
    for (const [dx, dz] of [[G, 0], [-G, 0], [0, G], [0, -G]]) { const y = floor(p, q.x + dx, q.z + dz, q.y); if (y === null) continue; const n = { x: q.x + dx, z: q.z + dz, y }, c = key(n); if (!seen.has(c)) { seen.add(c); todo.push(n); } }
  }
  return { out, to, decks };
}
for (const id of cities()) {
  const { facts } = await load(id), read = f => JSON.parse(readFileSync(new URL(f, worldOf(id)))), lines = read('subway.json'), ways = entrances(lines, read('metro.json'));
  for (const [key, spec] of Object.entries(facts.PLATFORMS)) test(`${id}: ${key}, read from photographs, can be walked and its trains boarded`, () => {
    const line = lines.find(l => l.line === spec.line); assert.ok(line?.ways[0].stops.some(s => s[0] === spec.name), 'no such station on that line'); assert.ok(key === spec.name || key === `${spec.line} ${spec.name}`);
    const p = plan(spec, line, ways.filter(w => w.line === line && w.name === spec.name), links(lines, line, spec.name)), r = reach(p, { x: 0, z: p.edge + .6, y: 0 });
    assert.equal(r.decks.size, 2); assert.equal(r.out.size, p.exits.length); assert.equal(r.to.size, p.links.length); assert.ok(p.exits.length);
    assert.ok(TRAIN.long <= 2 * p.half + .1); assert.ok(p.edge - p.gap / 2 >= TRAIN.wide / 2 + .05); assert.ok(p.gap > TRAIN.wide + .2); assert.ok(p.lane >= p.edge && p.shut <= p.wall);
    for (const k of p.exits) { const a = arrive(p, k); assert.ok(floor(p, a.x, a.z, a.y) !== null); }
    for (const x of TRAIN.doors) { let gap = 0; for (let z = p.edge + .6; z > p.gap / 2 + .9; z -= .01) if (floor(p, x, z, 0) === null && !room(x, z - p.gap / 2, true)) gap++; assert.equal(gap, 0, `door at ${x}`); }
  });
}
for (const id of cities()) {
  const { facts: { METRO, PLATFORMS } } = await load(id), lines = JSON.parse(readFileSync(new URL('subway.json', worldOf(id)))), long = METRO.cars * TRAIN.car;
  test(`${id}: every line has trains, and they fit its platforms and windows`, () => {
    for (const [key, p] of Object.entries(PLATFORMS)) if (p.half) assert.ok(long <= 2 * p.half + .1, key);
    for (const { line } of lines) {
      const c = METRO.trains(line); assert.equal(METRO.trains(line), c, 'the same coat each time'); assert.equal(c.numbers.length, 3);
      for (const k of ['side', 'top', 'low', 'door', 'nose', 'edge', 'seam', 'rail', 'seat', 'kept']) assert.match(c[k], /^#[0-9a-f]{6}$/, `${line} ${k}`);
      assert.ok(['mask', 'screen'].includes(c.front)); assert.ok(c.floor.tone); if (c.front === 'screen') assert.ok(c.mask && c.windscreen && c.lamps.length);
      if (c.stripe) for (const w of [c.window, c.pane]) assert.ok(c.stripe.y0 < c.stripe.y1 && (c.stripe.y1 <= w.y0 || c.stripe.y0 <= w.y0 && w.y1 <= c.stripe.y1), 'the stripe runs below the windows or around them');
      assert.ok(c.window.y1 < 1.94 && c.pane.y1 < 1.94);
    }
  });
}
