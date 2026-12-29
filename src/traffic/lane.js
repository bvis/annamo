import { clamp, lerp } from '../shared/numbers.js';
import { side as turning } from './signals.js';
/* Where a car is on its way: along its lane, round corners and beside it. Only geometry, no drawing. A street `e` has the points `p`
   of its line, each [x, z, metres from the start], their mitres `m`, its length `L` and its lanes `lan`, metres right of the line. */

/** The unit vector from one point to another. */
const heading = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** Which way a street sets off. */
export const outward = e => heading(e.p[0], e.p[1]);

/** A lane is the street's line moved sideways, mitred at every bend, so a car on it never skips. */
export function mitre(p) {
  const run = k => p[k] && p[k + 1] ? heading(p[k], p[k + 1]) : null;
  return p.map((_, i) => {
    const u = run(i - 1) ?? run(i), v = run(i) ?? u, x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z) || 1, c = Math.max(.6, (x * u[0] + z * u[1]) / l);
    return [-z / l / c, x / l / c];
  });
}
/** The number of the stretch that holds the spot `s` metres along. */
const stretch = (p, s) => { let i = 1; while (i < p.length - 1 && p[i][2] < s) i++; return i; };
/** The place `s` metres along a street and `o` beside its line, and which way it leads: [x, z, dx, dz]. */
export function on(e, s, o) {
  const p = e.p, m = e.m, i = stretch(p, s), a = p[i - 1], b = p[i], u = m[i - 1], v = m[i], t = (s - a[2]) / (b[2] - a[2] || 1);
  const ax = a[0] + u[0] * o, az = a[1] + u[1] * o, bx = b[0] + v[0] * o, bz = b[1] + v[1] * o, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [lerp(ax, bx, t), lerp(az, bz, t), dx / l, dz / l];
}
/** The height of a road that has its own. */
export function along(e, s) {
  const p = e.p, i = stretch(p, s);
  return lerp(e.ys[i - 1], e.ys[i], clamp((s - p[i - 1][2]) / (p[i][2] - p[i - 1][2] || 1)));
}
/** Which of a street's lanes a car is in, and how far that is from the street's line. */
export const nth = (e, lane) => lane % e.lan.length;
export const off = (e, lane) => e.lan[nth(e, lane)];

/** From how many metres before its end, and to how many after its start, a street belongs to the corner. */
export const bend = e => Math.min(9, e.L / 2);
/** The curve from street `a` into street `b`, `t` from 0 to 1: the place, and the way it leads. */
export function corner(a, b, lane, t) {
  const p = on(a, a.L - bend(a), off(a, lane)), q = on(b, bend(b), off(b, lane)), k = Math.hypot(q[0] - p[0], q[1] - p[1]) * .4, u = 1 - t;
  const X = [0, 1].map(i => [p[i], p[i] + p[i + 2] * k, q[i] - q[i + 2] * k, q[i]]);
  return [...X.map(v => u * u * u * v[0] + 3 * u * u * t * v[1] + 3 * u * t * t * v[2] + t * t * t * v[3]), ...X.map(v => u * u * (v[1] - v[0]) + 2 * u * t * (v[2] - v[1]) + t * t * (v[3] - v[2]))];
}
/** The place on a lane or on the corner at either end of it. `was` and `next` are the streets before and after, if there are any. */
function at(e, s, was, next, lane) {
  if (next && e.L - s < bend(e)) return corner(e, next, lane, .5 - .5 * (e.L - s) / bend(e));
  return was && s < bend(e) ? corner(was, e, lane, .5 + .5 * s / bend(e)) : null;
}
/** Where a car is on its lane now, its shift to the side left out. A corner is one smooth curve from this street into the next, so nothing ever slides back or sideways. */
export function spot(c) {
  const turn = at(c.e, c.s, c.prev, c.n, c.lane); if (turn) return { p: turn, turns: true };
  const o = off(c.e, c.lane), q = [-3, -1, 1, 3].map(k => on(c.e, clamp(c.s + k, 0, c.e.L), o));
  return { p: [0, 1, 2, 3].map(i => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4), turns: false };
}
/** Where a car will be `d` metres on, round the corner too. Null beyond the streets it knows. */
export function later(c, d) {
  let e = c.e, s = c.s + d, was = c.prev, n = c.n;
  if (s >= e.L) {
    if (!n) return null;
    s -= e.L; was = e; e = n; n = null;
    if (s >= e.L) return null;
  }
  const p = at(e, s, was, n, c.lane) ?? on(e, s, off(e, c.lane)), l = Math.hypot(p[2], p[3]) || 1, dx = p[2] / l, dz = p[3] / l, o = c.shift ?? 0;
  return { x: p[0] - dz * o, z: p[1] + dx * o, dx, dz, at: d };
}
/** Which way a car signals: from 28 m before a turn until it is through. */
export function bearing(c, rem) {
  if (c.n && rem < 28) return turning(c.e.dx, c.e.dz, ...outward(c.n));
  return c.prev && c.s < bend(c.e) ? turning(c.prev.dx, c.prev.dz, ...outward(c.e)) : 0;
}
