import { cellOf } from '../shared/numbers.js';
export const WIDE = 156, HIGH = 306, SIZE = [.51, 1]; // a sign in pixels and in metres
const GAP = 4;
/** Where each of `n` signs goes on the square's sheet. */
export function sheet(n) {
  const cols = Math.min(n, 6), w = cols * (WIDE + GAP) + GAP, h = Math.ceil(n / cols) * (HIGH + GAP) + GAP;
  return { w, h, at: Array.from({ length: n }, (_, i) => [GAP + i % cols * (WIDE + GAP), GAP + Math.floor(i / cols) * (HIGH + GAP)]) };
}
/** Posts, and two faces for the sign of each. A post turned by `yaw` has the road at its -z and the sign at its +z. */
export function placeStops(rows, height, { w, h, at }) {
  const posts = [], faces = [], off = SIZE[0] / 2 + .05;
  rows.forEach(([x, z, yaw], i) => {
    const y = height(x, z), sx = Math.sin(yaw), cz = Math.cos(yaw), [u, v] = at[i], cell = cellOf(w, h, u, v, WIDE, HIGH);
    posts.push([x, y, z, yaw, 1]);
    for (const s of [1, -1]) faces.push([x + sx * off + s * cz * .013, y + 2.72, z + cz * off - s * sx * .013, yaw + s * Math.PI / 2, ...SIZE, ...cell]);
  });
  return { posts, faces };
}
/** Where someone waits at a post: beside it, a step back from the kerb, looking at the road. */
export const waiting = ([x, z, yaw]) => ({ x: x + .75 * Math.cos(yaw) + .35 * Math.sin(yaw), z: z - .75 * Math.sin(yaw) + .35 * Math.cos(yaw), yaw: yaw + Math.PI });
