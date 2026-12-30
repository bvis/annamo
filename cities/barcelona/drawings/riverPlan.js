/* The Besòs between its walls: the ramps down to the meadows, and what stops a wheel along the wall. No graphics here. The walls, their heights
   and the ramps come from tools/passes/river.py. */
import { H, lower } from '../../../src/shared/land.js';
import { inBed, levelAt, river } from '../../../src/shared/river.js';
export const RAMP = 4;
let built = null;
/** Each ramp as [x, z, height] along its middle: from the top of the wall evenly down to the meadow. */
export function ramps() {
  if (built?.of === river.ramps) return built;
  const list = river.ramps.map(r => {
    let way = 0; const at = r.map(([x, z], i) => way += i ? Math.hypot(x - r[i - 1][0], z - r[i - 1][1]) : 0), a = H(...r[0], false) + .16, b = H(...r.at(-1), true) + .16;
    return Object.assign(r.map(([x, z], i) => [x, z, a + (b - a) * at[i] / way]), { box: [Math.min(...r.map(p => p[0])) - 6, Math.max(...r.map(p => p[0])) + 6, Math.min(...r.map(p => p[1])) - 6, Math.max(...r.map(p => p[1])) + 6] });
  });
  built = Object.assign(list, { of: river.ramps }); return built;
}
/** The nearest place on a ramp: how far off, and how high it is there. */
export function near(r, x, z) {
  let best = 1e9, y = 0;
  for (let i = 0; i + 1 < r.length; i++) { const [a, b, p] = r[i], [c, d, q] = r[i + 1], ux = c - a, uz = d - b, t = Math.min(1, Math.max(0, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz))), l = Math.hypot(x - a - ux * t, z - b - uz * t); if (l < best) { best = l; y = p + (q - p) * t; } }
  return [best, y];
}
const on = (x, z, wide) => { for (const r of ramps()) { const b = r.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; const [d, y] = near(r, x, z); if (d < wide) return y; } return -Infinity; };
/** Height of the ramp here, or -Infinity beside them all. */
export const ramp = (x, z) => on(x, z, RAMP / 2 + .1);
/** Where the map's trees, lamps and benches have to make room: on the ramps and in the water. */
export const inRiver = (x, z) => on(x, z, RAMP / 2 + 1) > -Infinity || lower(x, z) && inBed(x, z) && levelAt(x, z) > H(x, z) - .1;
/** The two walls in pieces of about `step` metres: the ends [x, z] on either side, the way out over the river, and how far along it is. */
export function* walls(step = 4, L = river.line) {
  let way = 0;
  for (let i = 0, side = 1; i + 1 < L.length; i++) {
    if (!L[i + 1]) { i++; if (L === river.line) side = -1; way = 0; continue; }
    const [a, b] = L[i], [c, d] = L[i + 1], l = Math.hypot(c - a, d - b), ux = (c - a) / l, uz = (d - b) / l, n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) yield { a: [a + ux * l * k / n, b + uz * l * k / n], b: [a + ux * l * (k + 1) / n, b + uz * l * (k + 1) / n], nx: -uz * side, nz: ux * side, s: way + l * k / n, l: l / n };
    way += l;
  }
}
