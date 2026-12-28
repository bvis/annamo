import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flow, busiest, draw, present } from '../src/traffic/flow.js';

const street = (name, cx, lanes) => ({ name, cx, cz: 0, lan: Array(lanes).fill(0) });

test('a street takes the nearest count along it, and a guess by its lanes without one', () => {
  const counts = { A: [[0, 0, 5000], [900, 0, 40000]] };
  assert.equal(flow(street('A', 800, 2), counts), 40000);
  assert.equal(flow(street('A', 100, 2), counts), 5000);
  assert.equal(flow(street('A', 9000, 1), counts), 3000);
  assert.equal(flow(street('B', 0, 5), null), 11000);
});

test('the busier the street, the likelier', () => {
  const list = [1, 0, 3], of = v => v, pick = draw(list, of);
  assert.deepEqual([0, .2, .3, .99].map(r => pick(r)), [1, 1, 3, 3]);
  assert.deepEqual([0, .2, .3, .99].map(r => busiest(list, of, r)), [1, 1, 3, 3]);
});

test('the counts of the city are by street name, with the busy ones busy', () => {
  const counts = JSON.parse(readFileSync(new URL('../public/world/traffic.json', import.meta.url)));
  const most = name => Math.max(...counts[name].map(q => q[2]));
  assert.ok(most("Carrer d'Aragó") > 3 * most("Carrer del Comte d'Urgell"));
});

test('where a city estimates every street, quiet quarters have few cars, and elsewhere nothing changes', () => {
  const counts = { '*': [1000, 1800, 2600], A: [[0, 0, 30000]] }, near = (name, lanes) => ({ ...street(name, 0, lanes), L: 200, flow: flow(street(name, 0, lanes), counts) });
  assert.equal(near('B', 1).flow, 1000);
  assert.equal(near('B', 5).flow, 2600);
  assert.ok(present([near('B', 1), near('C', 2)], counts, 0, 0, 215) < 3);
  assert.ok(present([near('A', 3)], counts, 0, 0, 215) > 15);
  assert.equal(present([near('A', 3)], counts, 5000, 0, 215), 0);
  assert.equal(present([near('B', 1)], { A: counts.A }, 0, 0, 215), Infinity);
  assert.equal(present([near('B', 1)], null, 0, 0, 215), Infinity);
});

test('the estimate for the second city has its main roads busy and its side streets quiet', () => {
  const counts = JSON.parse(readFileSync(new URL('../cities/roma/public/world/traffic.json', import.meta.url))), at = (name, cx, cz, lanes) => flow({ name, cx, cz, lan: Array(lanes).fill(0) }, counts);
  assert.ok(Object.values(counts).slice(1).every(l => l.every(r => r.length === 3 && r.every(Number.isFinite) && r[2] > 0)));
  const side = at('Via dei Gracchi', -230, 25, 2);
  for (const main of [at('Ponte del Risorgimento', 410, -1146, 3), at('Via Cristoforo Colombo', 2534, 4162, 3), at('Corso di Francia', 435, -3504, 3)]) assert.ok(main > 8 * side);
});
