/* What several tests need: the files of the map, the way its outlines are written down, and fixed chance. */
import { readFileSync, readdirSync } from 'node:fs';
import { changing, floor, leaving } from '../src/subway/plan.js';
const BARCELONA = new URL('../public/world/', import.meta.url);
/** A file of a city's map; `dir` where it is not Barcelona's. */
export const world = (name, dir = BARCELONA) => JSON.parse(readFileSync(new URL(name, dir)));
/** All squares of a map: [key, square] of each, and where it begins, in metres. */
export const squares = (dir = BARCELONA) => readdirSync(dir).filter(f => /^-?\d+_-?\d+\.json$/.test(f)).flatMap(f => Object.entries(world(f, dir)));
export const origin = key => key.split('_').map(v => v * 400);
/** One square. A file holds four of them. */
export const square = (i, j, dir) => world(`${i >> 1}_${j >> 1}.json`, dir)[`${i}_${j}`];
/** The map writes every corner as steps from the last one, in decimetres. This gives the places themselves, still in decimetres. */
export const placed = (steps, x = 0, z = 0) => steps.map((v, i) => i % 2 ? z += v : x += v);
/** The same in metres. */
export const metres = steps => placed(steps).map(v => v * .1);
/** The same as points [x, z] in metres, counted from (ox, oz). */
export function corners(steps, ox = 0, oz = 0) {
  const all = placed(steps), points = [];
  for (let i = 0; i < all.length; i += 2) points.push([all[i] / 10 + ox, all[i + 1] / 10 + oz]);
  return points;
}
/** Whether two stretches [x0, z0, x1, z1] cross. */
export function crosses([a, b, c, d], [e, f, g, h]) {
  const side = (x, y, p, q, u, v) => Math.sign((p - x) * (v - y) - (q - y) * (u - x));
  return side(a, b, c, d, e, f) !== side(a, b, c, d, g, h) && side(e, f, g, h, a, b) !== side(e, f, g, h, c, d);
}
/** Chance that falls the same way every time. */
export const chance = (seed = 7) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
/** Everywhere one can walk to in a metro station from a spot, in steps of G metres: which street exits, passages and platforms. */
export function reach(p, a, G = .3) {
  const key = q => [(q.x - a.x) / G, (q.z - a.z) / G, q.y].map(Math.round).join(), seen = new Set([key(a)]), out = new Set(), to = new Set(), decks = new Set(), todo = [a];
  while (todo.length) {
    const q = todo.pop(), k = leaving(p, q), l = changing(p, q);
    if (k || l) {
      if (k) out.add(k);
      else to.add(l);
      continue;
    }
    if (q.y < .01 && Math.abs(q.x) < 30) decks.add(Math.sign(q.z));
    for (const [dx, dz] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
      const n = { x: q.x + dx, z: q.z + dz }, y = floor(p, n.x, n.z, q.y);
      if (y === null) continue;
      n.y = y;
      if (seen.has(key(n))) continue;
      seen.add(key(n));
      todo.push(n);
    }
  }
  return { out, to, decks };
}
