import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cities, worldOf } from '../tools/city.mjs';
/* A city's drawings say how its places look; the game itself is in src/. Part 2 of docs/adr/0001-folders-and-typescript.md.
   What drawings may import is in .dependency-cruiser.js. */
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const scripts = dir => readdirSync(new URL(dir, root), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && !f.startsWith('tools/')).map(f => dir + f);
/** What a drawing must leave to the game: the page, the keys, sounds, saving and loading. */
const GAME = /\b(document|window|localStorage|sessionStorage|navigator|location)\s*[.[]|\b(addEventListener|fetch|AudioContext|requestAnimationFrame|setInterval)\s*\(|\bnew (Audio|Image|Worker)\b/;
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('what a city draws leaves page, keys, sound and storage to the game', () => {
  assert.ok(GAME.test("document.querySelector('#go')")); assert.ok(GAME.test('fetch(url)')); assert.ok(!GAME.test('w.window(3)'));
  for (const id of cities()) for (const f of scripts(`cities/${id}/`)) assert.equal(GAME.exec(code(read(f)))?.[0], undefined, f);
});

/** Numbers in src/ that a house bears by chance: 1664525 makes random numbers in src/render/bench.js. */
const CHANCE = [1664525];
test('the shared code knows no single house of any city', () => {
  const numbers = new Map(); for (const f of scripts('src/')) for (const [n] of code(read(f)).matchAll(/(?<![\w#.])\d{5,8}(?![\w.])/g)) if (!CHANCE.includes(+n)) numbers.set(+n, f);
  for (const id of cities()) { const dir = worldOf(id);
    for (const f of readdirSync(dir)) if (/^-?\d+_-?\d+\.json$/.test(f)) for (const tile of Object.values(JSON.parse(readFileSync(new URL(f, dir))))) for (const u of tile.units ?? [])
      assert.ok(!numbers.has(u[2]), `${numbers.get(u[2])} names house ${u[2]} of ${id}`); }
});
