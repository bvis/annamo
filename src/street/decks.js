/* Where the roads of the Rondas lie, for whoever rides on them: heights, roofs and what stops a wheel. No drawing here (see rondas.js). */
import { listAt } from '../shared/lists.js';
const TILE = 400, CELL = 16, N = TILE / CELL, CM = .01;
/** The road surfaces of one tile. A place can have several, one above the other. */
export class Decks {
  constructor(road) {
    const { v, s, c = [], h = [] } = road; this.v = v; this.roof = c; this.shade = h; this.n = c.length; this.grid = new Map(); this.tri = [];
    for (const [kind, l] of Object.entries(s)) for (let i = 0; i < l.length; i += 3) {
      const t = [l[i] * 3, l[i + 1] * 3, l[i + 2] * 3, kind], X = t.slice(0, 3).map(k => v[k]), Z = t.slice(0, 3).map(k => v[k + 1]); this.tri.push(t);
      for (let a = Math.max(0, Math.floor(Math.min(...X) * CM / CELL)); a <= Math.min(N - 1, Math.floor((Math.max(...X) * CM - 1e-6) / CELL)); a++) for (let b = Math.max(0, Math.floor(Math.min(...Z) * CM / CELL)); b <= Math.min(N - 1, Math.floor((Math.max(...Z) * CM - 1e-6) / CELL)); b++) { const k = a * N + b; listAt(this.grid, k).push(t); }
    }
  }
  /** Every triangle over a point of the tile: calls f(at, a, b, c, kind). `at` turns what its corners a, b and c have, in centimetres, into the metres there. */
  over(x, z, f) {
    const l = this.grid.get(Math.min(N - 1, Math.floor(x / CELL)) * N + Math.min(N - 1, Math.floor(z / CELL))), v = this.v;
    if (!l) return;
    x /= CM;
    z /= CM;
    for (const [a, b, c, kind] of l) {
      const x0 = v[a], z0 = v[a + 1], ux = v[b] - x0, uz = v[b + 1] - z0, wx = v[c] - x0, wz = v[c + 1] - z0, d = ux * wz - uz * wx;
      if (!d) continue;
      const px = x - x0, pz = z - z0, s = (px * wz - pz * wx) / d, t = (ux * pz - uz * px) / d;
      if (s < -.004 || t < -.004 || s + t > 1.004) continue;
      f((p, q, r) => (p + s * (q - p) + t * (r - p)) * CM, a, b, c, kind);
    }
  }
  /** Every surface at a point of the tile: calls f(height, kind, daylight). */
  each(x, z, f) {
    const { v, shade } = this;
    this.over(x, z, (at, a, b, c, kind) => f(at(v[a + 2], v[b + 2], v[c + 2]), kind, kind === 't' ? shade[a / 3] * .01 : 1));
  }
  /** The surface someone at height y stands on, `ground` being the street's height there. Nobody asks for a height from outside: then it is the highest. */
  height(x, z, ground, y) {
    let open = false, best = -Infinity, low = Infinity;
    this.each(x, z, (h, k) => { if (k !== 't' && h - ground < (k === 'b' ? 1 : 3)) open = true; if (h < low) low = h; if (h > best && (y === undefined ? k !== 't' : h <= y + 1.1)) best = h; });
    if (!open) { if (y === undefined ? !(best > ground) : ground <= y + 1.1 && ground > best) return ground; if (best === -Infinity) return y === undefined ? ground : Math.min(low, ground); }
    return best > -Infinity ? best : low < Infinity ? low : ground;
  }
  /** How high the ceiling is over someone at height y; Infinity under the sky. */
  ceiling(x, z, y) {
    const { v, roof } = this;
    let best = Infinity;
    this.over(x, z, (at, a, b, c, kind) => {
      if (kind === 't' && Math.abs(at(v[a + 2], v[b + 2], v[c + 2]) - y) < 2.5) best = Math.min(best, at(roof[a / 3], roof[b / 3], roof[c / 3]));
    });
    return best;
  }
  /** The same with the roads that cross above, whose undersides are taken to lie a metre below. */
  overhead(x, z, y) {
    let best = this.ceiling(x, z, y);
    this.each(x, z, h => { if (h > y + 2.5) best = Math.min(best, h - 1); });
    return best;
  }
  /** Is there a roof over someone at height y? */
  under(x, z, y) { let r = false; this.each(x, z, (h, k) => { if (k === 't' && Math.abs(h - y) < 2.5) r = true; }); return r; }
}
/** What an edge of the road stops, as a wall from a to b (metres) that counts only between lo and hi. y0, y1: its foot at either end, Y0, Y1: its top. */
export function stop(kind, a, b, y0, y1, Y0, Y1) {
  if (kind === 5 || kind === 6) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = kind === 1 ? -.24 : 0, nx = (b[1] - a[1]) / l * o, nz = -(b[0] - a[0]) / l * o, q = [a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz];
  if (kind === 4) { q.lo = Math.min(Y0, Y1) - .3; q.hi = Math.max(Y0, Y1) + 1; } // the railing over a tunnel's mouth
  else { q.lo = (kind === 0 || kind === 3 ? Math.min(y0, y1) : Math.min(Y0, Y1)) - .4; q.hi = kind === 3 ? Math.max(Y0, Y1) - .6 : Math.max(Y0, Y1) + (kind === 0 ? .4 : .9); }
  return q;
}
