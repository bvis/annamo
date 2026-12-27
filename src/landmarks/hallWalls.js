/* The walls of churches and markets. The map often gives them too few floors, so common.js raises some of their parts. The walls on the map
   end where a neighbour of the old height stood; here they are measured again against the new heights, so that nobody looks into a building. */
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const holds = (u, x, z) => inside(u.ring, x, z) && !(u.holes ?? []).some(h => inside(h, x, z));
/** All that shows of the walls of `u` when each part is T(part) high: [x0, z0, x1, z1, foot], the outside on the side where front() faces. */
export function standing(u, units, T) {
  const top = T(u), over = (x, z) => units.find(v => v !== u && holds(v, x, z)), out = [], add = (x0, z0, x1, z1, lo) => { if (top - lo > .3) out.push([x0, z0, x1, z1, lo]); };
  const beside = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1; return over((x0 + x1) / 2 + (z1 - z0) / l * .3, (z0 + z1) / 2 - (x1 - x0) / l * .3); }, up = v => T(v) + (v.base ?? 0) - (u.base ?? 0);
  for (const [x0, z0, x1, z1, lo] of u.walls) { const v = lo > .3 && beside(x0, z0, x1, z1); add(x0, z0, x1, z1, v ? Math.max(lo, up(v)) : lo); }
  if (top < u.h + .3) return out;
  // where a taller neighbour hid the wall, the map has none
  for (const r of [u.ring, ...u.holes ?? []]) r.forEach((a, i) => {
    let b = r[(i + 1) % r.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) return;
    if (holds(u, (a[0] + b[0]) / 2 + (b[1] - a[1]) / l * .05, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * .05)) [a, b] = [b, a];
    const n = Math.max(1, Math.round(l / 1.5)), P = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; let run = null;
    const end = k => { if (run) add(...P(run[0]), ...P(k), run[1]); run = null; };
    for (let k = 0; k < n; k++) {
      const [x, z] = P(k + .5), known = u.walls.some(([p, q, s, t]) => { const m = Math.hypot(s - p, t - q); if (m < .05) return false; const d = ((x - p) * (s - p) + (z - q) * (t - q)) / m; return d > -.1 && d < m + .1 && Math.abs((x - p) * (t - q) - (z - q) * (s - p)) / m < .2; });
      if (known) { end(k); continue; }
      const v = beside(...P(k), ...P(k + 1)), lo = v ? up(v) : u.h; if (run?.[1] !== lo) { end(k); run = [k, lo]; }
    }
    end(n);
  });
  return out;
}
/** The part of a wall sheet, from 0 at its foot to 1 at its top, for a wall that starts at `lo` over a roof. Windows are shown whole or
    not at all: `sill` and `head` are where those that belong over a roof begin and end on the sheet, `low` whether others are under them. */
export function pieceOf(lo, top, { sill, head, low = false }) {
  const v = lo / top; if (top - lo < 2 || v > head) return Math.max(v, head);
  return low ? Math.max(v, sill) : v < sill ? v : sill;
}
