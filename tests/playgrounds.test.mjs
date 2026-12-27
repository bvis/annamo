import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KINDS, SIZES, TONES, bows, from, unpackPlay, walls } from '../src/playPlaces.js';
import { inRing } from '../src/postPlaces.js';

const root = new URL('../', import.meta.url), dir = new URL('public/world/', root), text = f => readFileSync(new URL(f, root), 'utf8');
const tiles = Object.assign({}, ...readdirSync(dir).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).map(f => JSON.parse(readFileSync(new URL(f, dir)))));
const abs = r => { let x = 0, z = 0; return r.map((v, i) => i % 2 ? (z += v) / 10 : (x += v) / 10); };
const inside = (rings, x, z) => rings.reduce((c, r) => inRing(r, x, z) ? !c : c, false);
const play = Object.entries(tiles).flatMap(([k, t]) => unpackPlay(t.play).map(p => ({ ...p, k, t })));

test('the city has its swings and slides, each of a kind that can be drawn', () => {
  assert.ok(play.length > 3000, `${play.length} things`);
  for (const p of play) assert.ok(SIZES[p.kind] && p.tone >= 0 && p.tone < TONES && p.x >= 0 && p.x <= 400 && p.z >= 0 && p.z <= 400);
  const src = text('src/playgrounds.js'), tool = text('tools/playgrounds.py').match(/KINDS=dict\(([\s\S]*?)\)\)\n/)[1];
  assert.deepEqual([...tool.matchAll(/(\w+)=\(([\d.]+),([\d.]+)/g)].map(m => [m[1], +m[2], +m[3]]), KINDS.map(k => [k, ...SIZES[k]]), 'the tool and the game count alike');
  for (const k of KINDS) { assert.match(src, new RegExp(`^  ${k}: \\(`, 'm')); assert.ok(play.some(p => p.kind === k) || k === 'swings', `no ${k} anywhere`); }
});
test('they stand on the ground of a play area, outside houses and clear of trees', () => {
  const green = new Map(), off = [], blocked = [];
  for (const p of play) {
    if (!green.has(p.k)) green.set(p.k, { ground: (p.t.green ?? []).filter(g => g[0] === 'playground').map(g => g[1].map(abs)), houses: (p.t.units ?? []).map(u => u[6].map(abs)) });
    const { ground, houses } = green.get(p.k), at = JSON.stringify([p.k, p.kind, p.x, p.z]);
    if (!ground.some(g => inside(g, p.x, p.z))) off.push(at);
    if (houses.some(h => inside(h, p.x, p.z)) || (p.t.trees ?? []).some(t => Math.hypot(t[0] / 10 - p.x, t[1] / 10 - p.z) < .7)) blocked.push(at);
  }
  assert.ok(off.length < play.length * .005, off.slice(0, 5).join()); assert.deepEqual(blocked, []);
});
test('no two of them stand in one another', () => {
  for (const t of Object.values(tiles)) {
    const l = unpackPlay(t.play);
    l.forEach((p, i) => { for (const q of l.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > Math.min(SIZES[p.kind][1], SIZES[q.kind][1]) / 2, `${p.kind} in ${q.kind}`); });
  }
});
test('the play area on Passeig de Sant Joan has what the city lists there', () => {
  const near = play.filter(p => { const [i, j] = p.k.split('_').map(Number); return Math.hypot(i * 400 + p.x - 691, j * 400 + p.z + 1966) < 16; }).map(p => p.kind).sort();
  assert.equal(near.length, 6); assert.equal(near.filter(k => k === 'seesaw').length, 2); assert.ok(near.includes('swing') && near.includes('rider'));
});
test('one walks through a swing but not through a slide, and people go round', () => {
  const at = kind => ({ x: 10, z: 20, yaw: .7, kind });
  assert.equal(walls(at('swing')).length, 2); assert.equal(walls(at('tower')).length, 4); assert.equal(walls(at('sandbox')).length, 0);
  const [x, z] = from(at('slide'), 1, 0); assert.ok(Math.abs(x - 10 - Math.cos(.7)) < 1e-9 && Math.abs(z - 20 + Math.sin(.7)) < 1e-9);
  assert.equal(bows(at('rider')).length, 1); assert.ok(bows(at('bridge')).length >= 2);
});
