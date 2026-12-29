/* Where the street furniture between the Tres Xemeneies and the marina of Badalona stands, read off the aerial photograph. City metres. */
const RAILS = [[6190, -5307], [6275.9, -5438.5], [6371, -5590.6], [6392.2, -5627.8], [6405.2, -5654.2], [6418.7, -5684.1]];
/** The fence between the railway and the avenue by the sea, 13 m from the nearer track. */
export const FENCE = RAILS.map((p, i) => { const a = RAILS[Math.max(0, i - 1)], b = RAILS[Math.min(RAILS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * 13, p[1] + (b[0] - a[0]) / l * 13]; });
/** The white fence of the boatyard. */
export const YARD = [[6517, -5760], [6538, -5792], [6563, -5800], [6584, -5794]];
export const LIFT = { x: 6571, z: -5764, yaw: 1.35 };
/** Boats out of the water: x, z, yaw, how much longer than 8 m, and which side stripe. */
export const HULLS = [[6597, -5740, 1.75, 3.6, 0], [6597, -5729, 1.75, 3.2, 1], [6619, -5723, 3, 3.1, 2], [6590, -5707, 1.75, 2.2, 0], [6594, -5688, 3, 1.2, 1], [6586, -5684, 2.9, 1.3, 2], [6625, -5685, 3, 1.7, 0], [6621, -5669, 3, 2, 1], [6577, -5677, 2.8, 1.2, 2], [6592, -5675, 3, 1.6, 0]];
export const KIOSK = { x: 6577, z: -5838, yaw: -.35 };
/** Yellow parking bays between the lanes, and the trees in rusty tubs that stand in them. */
export const BAYS = [[[6566, -5849], [6648, -5981]], [[6590, -5805], [6688, -5779]]];
export const TUBS = [[6624.3, -5942.5], [6620.8, -5936.9], [6617.3, -5931.4], [6572.7, -5859.8], [6579.5, -5870.8], [6576, -5865.3], [6591.6, -5890], [6588, -5884.3], [6584.5, -5878.9], [6601.8, -5906.4], [6598.3, -5900.8], [6594.8, -5895.6], [6605.2, -5911.9], [6613.8, -5925.8], [6610.2, -5920], [6593.3, -5804.4], [6602.7, -5801.9], [6622.1, -5796.7], [6583.4, -5807.1], [6569.2, -5854.3], [6682.4, -5780.8], [6672.9, -5783.2], [6631.7, -5794.2], [6641.3, -5791.6], [6651.1, -5789.1], [6646.5, -5978.3], [6639.7, -5967.3], [6636.2, -5961.8], [6627.6, -5947.8], [6631.2, -5953.4], [6643, -5972.9]];
/** What stops a foot, for the tile whose corner is ox, oz. */
export const inTile = (t, x, z) => Math.floor(x / 400) === t.i && Math.floor(z / 400) === t.j;
/** A line cut into steps of about `s` metres: [x, z, direction x, direction z, length of the step]. */
export const along = (line, s) => line.slice(1).flatMap((b, i) => { const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / s)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / n]); });
