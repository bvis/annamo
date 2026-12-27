import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fence, inRing, unpack } from '../src/postPlaces.js';
import { SIZES, unpackPlay } from '../src/playPlaces.js';
import { cities } from '../tools/city.mjs';

/* What tools/street_posts.py, tools/playgrounds.py and tools/mapped_signs.py put into the squares of cities without inventories of their own. */
const root = new URL('../', import.meta.url), json = p => JSON.parse(readFileSync(new URL(p, root)));
const names = json('tools/signs/faces.json').map(f => f[0]), abs = r => { let x = 0, z = 0; return r.map((v, i) => i % 2 ? (z += v) / 10 : (x += v) / 10); };
const inside = (rings, x, z) => rings.reduce((c, r) => inRing(r, x, z) ? !c : c, false);
/** How far a point is from a line of points [x, z, ...]. */
const off = (l, x, z) => { let d = Infinity; for (let i = 0; i + 3 < l.length; i += 2) { const u = l[i + 2] - l[i], w = l[i + 3] - l[i + 1], k = Math.max(0, Math.min(1, ((x - l[i]) * u + (z - l[i + 1]) * w) / (u * u + w * w || 1))); d = Math.min(d, Math.hypot(l[i] + u * k - x, l[i + 1] + w * k - z)); } return d; };

for (const id of cities().filter(c => c !== 'barcelona')) {
  const dir = `cities/${id}/public/world/`, tiles = Object.assign({}, ...readdirSync(new URL(dir, root)).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).map(f => json(dir + f)));
  test(`${id}: play areas, dog areas and bollards of the map are in the squares`, () => {
    let play = 0, posts = 0, dogs = 0; const lost = [];
    for (const [k, t] of Object.entries(tiles)) {
      const ground = (t.green ?? []).filter(g => g[0] === 'playground').map(g => g[1].map(abs));
      for (const p of unpackPlay(t.play)) { play++; assert.ok(SIZES[p.kind], k); if (!ground.some(g => inside(g, p.x, p.z))) lost.push([k, p.kind]); }
      for (const row of t.posts ?? []) for (const [x, z] of unpack(row, 2)) { posts++; assert.ok(row[0] >= 0 && row[0] < 7 && x >= 0 && x <= 400 && z >= 0 && z <= 400, k); }
      for (const d of t.dogs ?? []) { dogs++; assert.ok(fence(abs(d)).gate, k); }
    }
    assert.ok(play > 200 && posts > 1500 && dogs > 20, `${play} things to play on, ${posts} bollards, ${dogs} dog areas`); assert.ok(lost.length <= play * .01, lost.slice(0, 5).join(' '));
  });
  test(`${id}: stop and give way signs stand to the right of the traffic they speak to, outside the houses`, () => {
    let count = 0, right = 0;
    for (const [k, t] of Object.entries(tiles)) {
      const houses = (t.units ?? []).map(u => u[6].map(abs)), lines = (t.edges ?? []).map(e => abs(e[5]));
      for (const [X, Z, kind, top, y, yaw, face, ...rest] of t.signs ?? []) {
        const x = X / 10, z = Z / 10; count++; assert.ok([1, 6].includes(kind) && top === 277 && y === 246 && !rest.length, k); assert.ok(['stop', 'yield'].includes(names[face]), names[face]);
        assert.ok(!houses.some(h => inside(h, x, z)), `${k}: a sign in a house at ${x}, ${z}`);
        // the plate looks at the traffic; seen from there, the street lies to its left
        const a = yaw / 100, u = -Math.cos(a), w = Math.sin(a), near = s => Math.min(...lines.map(l => off(l, x + s * u, z + s * w))); if (near(3) < near(-3)) right++;
      }
    }
    assert.ok(count > 600, `${count} signs`); assert.ok(right > count * .85, `${right} of ${count} on the right`);
  });
}
