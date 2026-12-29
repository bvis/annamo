import { THREE } from '../shared/util.js';
import { atlas, coat } from './trainPaint.js';
import { waist } from './trainShape.js';

/* The small parts a car is put together from. `d` is the side, 1 or -1. */
export const STEEL = '#8b9195', LINING = '#e6e7e8';
/** What faces outwards is seen from here. */
export const far = d => [0, 1, d * 1e4];
export const bar = (K, points, r, more = {}) => K.tube('steel', points, r, { color: STEEL, ...more });
/** A block given by its middle side: from z0 to z1 on side `d`. */
export const sideBlock = (K, mat, x0, y0, z0, x1, y1, z1, d, more) => K.block(mat, x0, y0, Math.min(d * z0, d * z1), x1, y1, Math.max(d * z0, d * z1), more);
/** A piece of a side, w long and h high, that follows its bend: `z` gives how far out it is at each height. */
export function strip(K, mat, [x, w, y0, h], z, d, [nx, ny], more = {}) {
  return K.patch(mat, (u, v) => {
    const y = y0 + h * v;
    return [x + w * u, y, d * z(y)];
  }, nx, ny, { to: far(d), ...more });
}
/** The band between two outlines of [x, y], at the depths `za` and `zb`. */
export const between = (K, mat, A, B, za, zb, d, more) => K.web(mat, A.map(([x, y]) => [x, y, d * za(y)]), B.map(([x, y]) => [x, y, d * zb(y)]), 1, { to: far(d), ...more });
/** One of the signs of the sheet. */
export const mark = (K, key, o, u, v, to, glow = 0) => K.sheet('marks', o, u, v, { to, uv: atlas().at[key], step: .5, glow });
/** A flat sign on the inner wall that reads the right way round. */
export const onWall = (K, key, d, x, y, w, h, z, glow) => mark(K, key, [x + d * w / 2, y, d * z], [-d * w, 0, 0], [0, h, 0], [x, y, 0], glow);
/** A sign on the side outside. */
export const onSide = (K, key, d, x, y, w, h, off) => mark(K, key, [x - d * w / 2, y, d * (waist(y) + off)], [d * w, 0, 0], [0, h, d * (waist(y + h) - waist(y))], far(d));
/** A plate in the colors of the side: the stripe, where the coat has one, runs below the windows or around them. */
export function bands(K, mat, [x0, x1, y0, y1], hole, z, d, color, stripe = coat.stripe) {
  const cuts = stripe ? [[y0, stripe.y0, color], [stripe.y0, stripe.y1, stripe.color], [stripe.y1, y1, color]] : [[y0, y1, color]];
  for (const [a, b, c] of cuts) K.plate(mat, [x0, x1, a, b], hole && a <= hole.y0 && hole.y1 <= b ? hole : null, z, d, { color: c });
}
export const darker = (color, k) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString();
