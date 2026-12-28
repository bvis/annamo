// Where the posts of an open roof stand. No graphics here, so tests can read it.
import { inside, lengthwise } from './ring.js';

/** Where the posts stand: in rows along the longest side, inside the outline, never more than about 7 m apart. */
export function postsUnder(rings) {
  const o = rings[0], { angle, c, s, a, b } = lengthwise(o);
  const line = v => { const lo = Math.min(...v), l = Math.max(...v) - lo, inset = Math.min(1.2, l * .14); if (l < 2) return [lo + l / 2]; const n = Math.max(1, Math.round((l - 2 * inset) / 7)); return Array.from({ length: n + 1 }, (_, i) => lo + inset + (l - 2 * inset) * i / n); };
  const spots = [], solid = (x, z) => rings.every((r, k) => inside(r, x, z) === !k), across = line(b);
  for (const p of line(a)) for (const q of across) { const x = p * c - q * s, z = p * s + q * c; if (solid(x, z)) spots.push([x, z]); }
  if (spots.length < 3 && a.length > 3 && Math.max(...a) - Math.min(...a) > 3) { // a round or pointed roof: posts near its corners
    const n = o.length / 2, step = Math.max(1, Math.ceil(n / 6)), x0 = o.reduce((v, q, i) => i % 2 ? v : v + q, 0) / n, z0 = o.reduce((v, q, i) => i % 2 ? v + q : v, 0) / n;
    spots.length = 0; for (let i = 0; i < n; i += step) { const x = o[i * 2] + (x0 - o[i * 2]) * .2, z = o[i * 2 + 1] + (z0 - o[i * 2 + 1]) * .2; if (solid(x, z)) spots.push([x, z]); }
  }
  return { spots, angle };
}
