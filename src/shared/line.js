import { clamp } from './numbers.js';
/* Lines of points [x, z] on the ground. A measured one has the metres so far as the third number of each point. */
/** The point a share t of the way from one to another. */
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** How far along the stretch from (ax, az) by (dx, dz) one is nearest to a place, from 0 to 1. */
export const nearestAlong = (x, z, ax, az, dx, dz) => clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
/** Metres along a line. */
export const span = p => {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return l;
};
/** A share t of the stretch between two points l metres apart, and the way it runs. */
const spotOn = (a, b, l, t) => [...mix(a, b, t), (b[0] - a[0]) / l, (b[1] - a[1]) / l];
/** The same line, measured. */
export function measured(line) {
  let l = 0;
  return line.map((p, i) => {
    if (i) l += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
    return [p[0], p[1], l];
  });
}
/** A place d metres along a measured line and the way it runs there: [x, z, ux, uz]. */
export function along(line, d) {
  let i = 1;
  while (i < line.length - 1 && line[i][2] < d) i++;
  const a = line[i - 1], b = line[i], l = b[2] - a[2] || 1;
  return spotOn(a, b, l, (d - a[2]) / l);
}
/** The same on a measured ring, whose last stretch leads back to its first point. */
export function alongRing(ring, d) {
  let i = ring.length - 1;
  while (i > 0 && ring[i][2] > d) i--;
  const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return spotOn(a, b, l, (d - a[2]) / l);
}
/** A stretch [x0, z0, x1, z1] in pieces of at most `most` metres. Walls are looked up by the square their middle lies in, so long ones count in short pieces. */
export function pieces([a, b, c, d], most = 12) {
  const n = Math.ceil(Math.hypot(c - a, d - b) / most);
  return Array.from({ length: n }, (_, i) => [a + (c - a) * i / n, b + (d - b) * i / n, a + (c - a) * (i + 1) / n, b + (d - b) * (i + 1) / n]);
}
