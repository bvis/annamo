/* What grows under the trees in parks: the arithmetic of src/nature/greenery.js, without any drawing. */
import { noise } from '../shared/hash.js';
import { TILE, raster } from './forestRules.js';

const LAWN = new Set(['park', 'garden', 'grass', 'meadow']), WILD = new Set(['forest', 'scrub']);
const BEDS = new Set(['flowerbed']);
/** The other ground that is painted as grass: blades grow there, but no one plants it with shrubs. */
const ALSO_GRASS = new Set(['cemetery', 'grave_yard']);
const STEP = 1.4, ROWS = Math.floor(TILE / STEP);
/** How many kinds of shrub are planted in gardens; the wild has its own. */
export const DECORATIVE = 5;

/** Where on a tile something may grow: 0 nowhere, else 'lawn', 'bed' or 'wild'. All places are from the tile's corner.
    `woods(x, z)` says whether the city's woodland map has trees or scrub there. `turf` is for blades of grass: they grow on all
    that is painted as grass, right up to its edge, where a bush has to keep its distance. */
export function soil({ green = [], edges = [], units = [], pond = [], slabs, walks = [], cycle = [], things = {}, trees = [] }, paved, free = () => true, woods = null, turf = false) {
  const lawn = raster(1), bed = raster(1), wild = raster(1), no = raster(1);
  let any = false;
  for (const [c, p] of green) {
    const into = LAWN.has(c) || turf && ALSO_GRASS.has(c) ? lawn : BEDS.has(c) ? bed : WILD.has(c) ? wild : no;
    into.area(p); any ||= into !== no;
  }
  if (!any) return null;
  const run = (l, r) => { for (let i = 2; i < l.length; i += 2) no.line(l[i - 2], l[i - 1], l[i], l[i + 1], r); };
  const gap = (wide, tight) => turf ? tight : wide;
  for (const e of edges) run(e[5], e[3] / 2 + gap(1, .2));
  for (const [half, l] of walks) run(l, half + gap(.6, 0));
  for (const l of cycle) run(l, gap(1.8, 1.2));
  for (const u of units) { no.area(u.rings); for (const r of u.rings) { run(r, gap(1, .4)); no.line(r.at(-2), r.at(-1), r[0], r[1], gap(1, .4)); } }
  for (const [p] of pond) { no.area(p); for (const r of p) run(r, gap(1, .5)); }
  for (const p of slabs ?? []) no.area(p);
  for (const [kind, list] of Object.entries(things)) for (const [x, z] of list) no.line(x, z, x, z, kind === 'table' || kind === 'kiosk' ? 3 : 1.6);
  for (const [x, z] of trees) no.line(x, z, x, z, .8);
  return (x, z) => {
    if (x < 0 || z < 0 || x >= TILE || z >= TILE || no.at(x, z) || !paved(x, z) || !free(x, z)) return 0;
    // Gardens stay gardens even where the woodland map shades them.
    if (bed.at(x, z)) return 'bed';
    if (wild.at(x, z)) return 'wild';
    return lawn.at(x, z) ? woods?.(x, z) ? 'wild' : 'lawn' : 0;
  };
}

/** The plants of rows `from` to `to` of a tile: [x, z, what, kind of shrub, size, turn]. Always the same.
    what: 'shrub', 'tuft' (short grass) or 'tall' (long dry grass of the wild). */
export function sow(at, ti, tj, from = 0, to = ROWS) {
  const out = [];
  for (let j = from; j < to; j++) for (let i = 0; i < ROWS; i++) {
    const a = ti * ROWS + i, b = tj * ROWS + j;
    const x = (i + .5) * STEP + (noise(a, b, 21) - .5) * 1.2, z = (j + .5) * STEP + (noise(a, b, 22) - .5) * 1.2;
    const where = at(x, z); if (!where) continue;
    const p = noise(a, b, 23), q = noise(a, b, 24), turn = noise(a, b, 25) * 6.3;
    const patch = (side, k) => noise(Math.floor((a + 3 * noise(a, b, 26)) / side), Math.floor((b + 3 * noise(a, b, 27)) / side), k);
    if (where === 'wild') {
      // thickets and clearings, every bush its own size
      const thick = patch(6, 28);
      if (p < .05 + .3 * thick * thick) out.push([x, z, 'shrub', DECORATIVE + (noise(a, b, 29) < .3 ? 1 : 0), .8 + 1.4 * q * q + .6 * thick, turn]);
      else if (p < .6) out.push([x, z, 'tall', 0, .6 + .8 * q, turn]);
    } else if (where === 'bed') {
      if (p < .3) out.push([x, z, 'shrub', patch(5, 30) * DECORATIVE | 0, .4 + .25 * q, turn]);
      else if (p < .45) out.push([x, z, 'tuft', 0, .8 + .5 * q, turn]);
    } else {
      // Shrubs are set out along the edges of a lawn, in runs of one kind; a few stand in groups further in.
      const edge = !at(x - 2.6, z) || !at(x + 2.6, z) || !at(x, z - 2.6) || !at(x, z + 2.6);
      const planted = edge ? patch(7, 31) < .45 && p < .75 : patch(5, 32) < .09 && p < .7;
      if (planted) {
        const kind = patch(9, 33) * DECORATIVE | 0, size = .85 + .55 * q + (edge ? 0 : .3);
        out.push([x, z, 'shrub', kind, size, turn]);
        // a smaller one close by, so that a planting reads as a mass rather than as dots
        const u = x + Math.cos(turn) * .7, w = z + Math.sin(turn) * .7;
        if (at(u, w) === 'lawn') out.push([u, w, 'shrub', kind, size * .7, turn + 2]);
      } else if (p < .85) out.push([x, z, 'tuft', 0, .7 + .7 * q, turn]);
    }
  }
  return out;
}
export const SOWN_ROWS = ROWS;

/** The carpet of blades (blades.js) is laid in patches of this size, SIDE by SIDE of them to a square. */
export const PATCH = 1.6, SIDE = 12, CELL = PATCH * SIDE;
/** Where the patches of one square go: [x, z, turn, wild]. At the edge of the grass a patch breaks into four smaller ones,
    and those again, so that the narrowest bed and the strip along a street have their blades too. */
export function patches(at, ti, tj, ci, cj) {
  const sizes = [[], [], []];
  const fits = (x, z, half) => { const k = half - .05; return at(x, z) && at(x - k, z - k) && at(x + k, z - k) && at(x - k, z + k) && at(x + k, z + k); };
  const put = (x, z, level, turn) => {
    const side = PATCH / 2 ** level;
    if (fits(x, z, side / 2)) sizes[level].push([x, z, turn, at(x, z) === 'wild']);
    else if (level < 2) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(x + a * side / 4, z + b * side / 4, level + 1, turn);
  };
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const x = ci * CELL + (i + .5) * PATCH, z = cj * CELL + (j + .5) * PATCH;
    if (x < TILE && z < TILE) put(x, z, 0, (noise(ti * TILE + x, tj * TILE + z, 91) * 4 | 0) * Math.PI / 2);
  }
  return sizes;
}
