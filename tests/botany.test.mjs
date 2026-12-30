import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const world = new URL('../public/world/', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, world)));

test('every tree has its place in the list of species', () => {
  const botany = read('botany.json'); // a tile whose list has another length shows none of its species
  for (const f of readdirSync(world)) if (/^-?\d+_-?\d+\.json$/.test(f))
    for (const [k, t] of Object.entries(read(f))) if (t.trees?.length) assert.equal(botany[k]?.length, t.trees.length, `tile ${k}: run tools/world/build_botany.py`);
});
