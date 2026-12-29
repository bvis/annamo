import { hash } from '../../../src/shared/hash.js';
/* The marina of Badalona: where its jetties lie and what is moored at them. No drawing here (see marina.js). The lines are OpenStreetMap's; the
   width of the jetties, their height over the water and every single boat are estimates. */
export const DECK = 1.25, HALF = 1.5;
export const JETTIES = [[[6739.9, -5818.3], [6779.6, -5967.7]], [[6698.3, -5829.5], [6743.2, -5999.2]], [[6659.7, -5839.7], [6708.8, -6025.6]], [[6746.7, -6102.9], [6733.9, -6055.8]],
  [[6787.4, -6092.1], [6770.1, -6027.4]], [[6832.7, -6079.9], [6810.4, -5994.4]], [[6880.9, -6067], [6854, -5966.4]], [[6854, -5966.4], [6874.3, -5960.8]], [[6800.7, -5802.1], [6834.4, -5928.1]], [[6675.6, -5634], [6697.8, -5716.2]]];
const LINES = JETTIES.map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return { a, b, l, ux, uz, yaw: Math.atan2(ux, uz), at: (s, d) => [a[0] + ux * s - uz * d, a[1] + uz * s + ux * d] }; });
export { LINES };
const near = (x, z, { a, l, ux, uz }) => { const s = Math.max(0, Math.min(l, (x - a[0]) * ux + (z - a[1]) * uz)); return Math.hypot(x - a[0] - ux * s, z - a[1] - uz * s); };
/** The deck of a jetty there, or -Infinity; whoever is well below it swims. */
export function jetty(x, z, y) {
  if (x < 6655 || x > 6885 || z < -6107 || z > -5630 || y !== undefined && y < DECK - 1.3) return -Infinity;
  for (const { a, l, ux, uz } of LINES) { const X = x - a[0], Z = z - a[1], s = X * ux + Z * uz; if (s > -1.5 && s < l && Math.abs(X * uz - Z * ux) < HALF) return DECK; }
  return -Infinity;
}
/** What is moored: { x, z, yaw, size, kind }. Stern to the jetty, one every 3.7 m, never across another jetty. */
export const BOATS = LINES.flatMap((J, n) => { const o = []; for (let s = 5, i = 0; s < J.l - 2; s += 3.7) for (const d of [-1, 1]) { const k = i++; if (hash(k, n, 1) < .12) continue; const size = .8 + hash(k, n, 2) * .42, [x, z] = J.at(s, d * (HALF + .6 + 4 * size));
  if (LINES.some((q, m) => m !== n && near(x, z, q) < 1.7 + 4 * size)) continue; const r = hash(k, n, 4); o.push({ x, z, yaw: Math.atan2(-J.uz * d, J.ux * d) + (hash(k, n, 3) - .5) * .06, size, kind: r < .3 ? 0 : r < .4 ? 1 : r < .62 ? 2 : r < .75 ? 3 : r < .84 ? 4 : r < .94 ? 5 : 6 }); } return o; });
/** The breakwater outside its wall, from the survey: each corner with the metres from its wall to the sea. Every stone is made up. */
const CREST = [[6860, -5612, 43], [6884, -5700, 34], [6917, -5821, 17], [6952, -5950, 14], [6980, -6050, 13], [6999, -6124, 13]];
export const ROCKS = CREST.slice(1).flatMap(([X, Z, W], n) => {
  const [x, z, w] = CREST[n], l = Math.hypot(X - x, Z - z), ux = (X - x) / l, uz = (Z - z) / l, o = [];
  for (let s = 0, i = 0; s < l; s += 2.3, i++) for (let wide = w + (W - w) * s / l, d = 6, j = 0; d < wide + 6; d += 2.3, j++) {
    const q = k => hash(i + n * 500, j, k), S = s + q(1) * 1.6, D = d + q(2) * 1.6; o.push({ x: x + ux * S - uz * D, z: z + uz * S + ux * D, up: q(3) * .8 - .2, out: Math.max(0, D - wide), r: 1.25 + q(4) * .6, a: q(5) });
  }
  return o;
});
/** Nobody walks through the stones. */
export const SHORE_WALLS = CREST.slice(1).map(([X, Z], n) => { const [x, z] = CREST[n], l = Math.hypot(X - x, Z - z), a = -(Z - z) / l * 5, b = (X - x) / l * 5; return Object.assign([x + a, z + b, X + a, Z + b], { lo: 0, hi: 9 }); });
