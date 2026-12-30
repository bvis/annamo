/* What stands in the city's play areas (`play` in the squares, from tools/passes/playgrounds.py): kinds, sizes, and what one bumps into. Nothing in here draws. */
/** In the order of KINDS in tools/passes/playgrounds.py: length along local x and depth along local z, in metres. */
export const SIZES = { tower: [4.9, 2.7], bridge: [7, 2.8], toddler: [3.7, 1.6], rider: [1, .55], swing: [3.7, 1.7], basket: [3.2, 1.7], seesaw: [3.2, .6], slide: [3.9, .9], highslide: [5.2, 1.7],
  dome: [3.2, 3.2], beams: [4.4, 1.1], carousel: [2, 2], chimes: [1.7, .4], sandbox: [3, 3], sandtable: [1.5, .8], zipline: [16.6, 2.6], table: [1.7, 1.7], pyramid: [5.6, 5.6], house: [1.9, 1.7], panel: [1.4, .35], arch: [2.3, 1.5], swings: [6.9, 1.7] };
export const KINDS = Object.keys(SIZES), TONES = 3;
/** The rows of a square, [x, z, turn, kind, tone], in metres and by name. */
export const unpackPlay = rows => (rows ?? []).map(([x, z, a, k, tone]) => ({ x: x * .1, z: z * .1, yaw: a * .01, kind: KINDS[k], tone }));
/** From a thing's own metres to those of the tile; the same turn that THREE gives an instance. */
export const from = ({ x, z, yaw }, u, w) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + u * c + w * s, z - u * s + w * c]; };
/** One can walk between the posts of a swing and over the rim of a sandbox. */
const GATES = { swing: [-1, 1], basket: [-1, 1], swings: [-1, 0, 1], zipline: [-1, 1] };
/** The walls to bump into, each [x, z, x, z] in the tile's metres. */
export function walls(p) {
  const [l, d] = SIZES[p.kind].map(v => v / 2 - .1); if (p.kind === 'sandbox') return [];
  const line = (a, b, c, e) => [...from(p, a, b), ...from(p, c, e)];
  if (GATES[p.kind]) return GATES[p.kind].map(k => line(k * l, -d, k * l, d));
  if (d < .5) return [line(-l, 0, l, 0)];
  return [line(-l, -d, l, -d), line(l, -d, l, d), line(l, d, -l, d), line(-l, d, -l, -d)];
}
/** Where people on foot make a bow: points along the thing and how far to keep from them. */
export function bows(p) {
  if (p.kind === 'sandbox' || p.kind === 'zipline') return [];
  const [l, d] = SIZES[p.kind], n = Math.max(1, Math.round(l / Math.max(d, 1.2)));
  return Array.from({ length: n }, (_, i) => [...from(p, ((i + .5) / n - .5) * l, 0), Math.max(d, .8) / 2 + .6]);
}
