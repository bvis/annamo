/* Small sums that many files need. Nothing here knows about graphics or the city. */
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** From 0 to 1 with a soft start and a soft end; held at 0 and 1 outside. */
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/** The same while v goes from a to b. */
export const smoothstep = (a, b, v) => smooth((v - a) / (b - a));
/** An angle as the shorter way round, between -π and π. */
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** From one heading towards another the shorter way, by no more than `most`. */
export const turnTo = (from, to, most) => from + clamp(wrap(to - from), -most, most);
/** Where a piece of a picture W by H lies on a surface: [left, bottom, right, top], from 0 to 1. */
export const cellOf = (W, H, x, y, w, h) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
