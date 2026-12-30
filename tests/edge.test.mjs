import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { limitOf } from '../src/shared/limit.js';

const worlds = ['public/world', ...readdirSync('cities').map(c => `cities/${c}/public/world`).filter(d => existsSync(d))];
const read = f => JSON.parse(readFileSync(f, 'utf8'));

test('the city limit was drawn round the ground that stands (else: python tools/world/horizon.py edge, with CITY for another city)', () => {
  for (const dir of worlds) {
    const marks = [];
    for (const f of readdirSync(dir).filter(f => /^-?\d+_-?\d+\.json$/.test(f))) for (const [k, t] of Object.entries(read(`${dir}/${f}`))) marks.push([k, JSON.stringify(t.floor ?? null)]);
    marks.sort((a, b) => a[0] < b[0] ? -1 : 1);
    assert.equal(read(`${dir}/edge.json`).ground, createHash('sha1').update(marks.map(m => m.join('')).join('')).digest('hex').slice(0, 16), dir);
  }
});

test('one is stopped going out past the line, and never coming back', () => {
  const limit = limitOf([[0, 0, 100, 0]]); // the city on the left of this line: z > 0
  assert.ok(limit.past(50, 10) < 0 && limit.past(50, -10) > 0);
  assert.equal(limit.past(50, 500), -Infinity);
  assert.ok(limit.leaves(50, -2, 50, -4));
  assert.ok(!limit.leaves(50, 2, 50, 1), 'still in the city');
  assert.ok(!limit.leaves(50, -20, 50, -15), 'on the way back');
  assert.equal(Math.round(limit.distance(50, 30)), 30);
});
