/* A river between walls (tools/passes/river.py): how high its water stands, where one wades in it, and what the map drew there before.
   Its bed is the lower ground of src/shared/land.js. No graphics here. */
import { H, TILE, lower } from './land.js';
import { bounds, within } from './ring.js';
export const river = { line: [], axis: [], water: {}, bank: {}, bed: {}, ponds: {}, paths: {}, walks: {}, ramps: [] };
export const setRiver = d => Object.assign(river, d);
/** How high the water stands at the nearest place in the middle of the river. */
export function levelAt(x, z) {
  let best = 1e12, y = 0; const A = river.axis;
  for (let i = 0; i + 1 < A.length; i++) {
    const [a, b, c] = A[i], [d, e, f] = A[i + 1], ux = d - a, uz = e - b, t = Math.min(1, Math.max(0, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz))), q = (x - a - ux * t) ** 2 + (z - b - uz * t) ** 2;
    if (q < best) { best = q; y = c + (f - c) * t; }
  }
  return y;
}
/** Between the walls of the river, where a flood takes all but grass and reeds. */
export const inBed = (x, z) => !!river.water[Math.floor(x / TILE) + '_' + Math.floor(z / TILE)] && lower(x, z);
/** How deep someone at height y stands in the river; 0 on the bank and on a bridge. */
export function wading(x, z, y) {
  const i = Math.floor(x / TILE), j = Math.floor(z / TILE), w = river.water[i + '_' + j]; if (!w || !w.some(p => within(p, x - i * TILE, z - j * TILE))) return 0;
  return y > H(x, z) + .3 ? 0 : Math.max(0, levelAt(x, z) - y);
}
/** Basins whose quays lie under the streets round them (tools/passes/harbor.py), and those that a tile has to do with. */
let basins = [];
export const setBasins = l => { basins = l.map(b => ({ ...b, box: bounds(b.ring) })); };
export const basinsOn = (i, j) => basins.filter(({ box: [a, c, b, d] }) => a < (i + 1) * TILE && b > i * TILE && c < (j + 1) * TILE && d > j * TILE);
