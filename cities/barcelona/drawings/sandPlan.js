import { hash } from '../../../src/shared/hash.js';
/* The sand of Badalona between the sheds of the anisette works and the fishermen's beach. Showers, toilets, the first aid post, the courts and
   where the wooden ways start are OpenStreetMap's; how far the ways run down, the bins, the nets' height and who lies where are estimates. No drawing here. */
/** Pairs of showers at the edge of the sand, by where the pair stands. */
export const SHOWERS = [[7050.2, -6471.6], [7088.5, -6534], [7161.6, -6642.5], [7204.6, -6711.8], [7241.3, -6775], [7289.5, -6849.9], [7333.3, -6913.1], [7385.8, -7000.7], [7526.2, -7201], [7563.9, -7295], [7646.1, -7396.4], [7691.9, -7452]];
export const TOILETS = [[7176.8, -6671.4], [7205, -6702.1], [7336.6, -6925.4], [7639.1, -7388.2]];
/** Middle of the two volleyball courts and the way they lie; 16 by 8 metres. */
export const COURTS = [[7542.8, -7250.4], [7561.9, -7273.5]];
export const POST = [7511, -7206.5];
/** Ways of planks: from the promenade towards the sea. */
export const PLANKS = [[7040.3, -6480, 7075, -6458.9], [7078.6, -6541.7, 7108.3, -6524.2], [7149.7, -6652.6, 7173.5, -6638.1], [7189.4, -6718.4, 7208, -6706.6], [7232.2, -6784.1, 7252.4, -6770.8], [7281, -6857.9, 7293.5, -6850], [7324.2, -6921.7, 7341, -6910.4], [7519.6, -7169.6, 7532.1, -7153.8]];
/** The edge of the sand, along the showers: { x, z, ux, uz, s } at each step; the sea is to the left of it, at (-uz, ux) turned about. */
const EDGE = SHOWERS;
export const along = (step, off) => EDGE.slice(1).flatMap(([X, Z], n) => { const [x, z] = EDGE[n], l = Math.hypot(X - x, Z - z), ux = (X - x) / l, uz = (Z - z) / l, o = []; for (let s = step / 2; s < l; s += step) o.push({ x: x + ux * s - uz * off, z: z + uz * s + ux * off, ux, uz }); return o; });
/** Whom one finds on the sand: in summer under parasols, two or three together; the rest of the year a few on low chairs, looking out to sea.
    { x, z, yaw, chairs, parasol, color, seed }. */
export const CAMPS = [10, 17, 24, 31].flatMap((off, row) => along(7.5, off).flatMap(({ x, z, ux, uz }, i) => {
  const r = k => hash(i, row, 40 + k), warm = r(1) < .62, cool = r(1) < .09; if (!warm) return [];
  return [{ x: x + (r(2) - .5) * 4, z: z + (r(3) - .5) * 4, yaw: Math.atan2(-uz, ux) + (r(4) - .5) * .5, chairs: r(5) < .3 ? 1 : 2, parasol: r(6) < .75, color: r(7) * 6 | 0, seed: r(8), cool }];
}));
/** Nobody walks through these, in the summer or out of it. */
export const near = (x, z, list, d) => list.some(([a, b]) => Math.hypot(a - x, b - z) < d);
