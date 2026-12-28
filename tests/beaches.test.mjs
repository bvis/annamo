import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { H, land } from '../src/shared/land.js';

const at = new URL('../public/world/', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, at)));
land.load(json('heights.json'));
const run = (r, ox, oz) => { const o = []; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; o.push([x / 10 + ox, z / 10 + oz]); } return o; };
const sand = [];
for (const f of readdirSync(at).filter(f => /^-?\d+_-?\d+\.json$/.test(f)))
  for (const [k, t] of Object.entries(json(f))) { const [i, j] = k.split('_').map(Number); for (const [c, p] of t.green ?? []) if (c === 'beach') sand.push(p.map(r => run(r, i * 400, j * 400))); }
const inside = (x, z) => sand.some(p => p.reduce((c, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, false));

test('all nine beaches of the city have sand', () => {
  for (const [name, x, z] of [['Sant Sebastià', 2364, 1189], ['Sant Miquel', 2490, 724], ['Barceloneta', 2674, 302], ['Somorrostro', 2899, -154], ['Nova Icària', 3405, -908], ['Bogatell', 3818, -1324], ['Mar Bella', 4245, -1769], ['Nova Mar Bella', 4522, -2190], ['Llevant', 4758, -2485]])
    assert.ok(inside(x, z), name);
});

test('the beaches run down into the sea and stay dry behind', () => {
  let low = 0, high = 0;
  for (const p of sand) for (const [x, z] of p[0]) { const y = H(x, z) + .17; if (y < .3) low++; else if (y > 1.5) high++; }
  assert.ok(low > 100, `${low} corners under water`); assert.ok(high > 100, `${high} corners up on the dry sand`);
});
