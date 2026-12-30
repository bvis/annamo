import { Sheet, Work, THREE, box, rod } from '../../../src/landmarks/kit.js';
import { once, walls, sides } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
import { BARO, CASTLE } from './ridgePlan.js';
/* The Castell de Torre Baró: begun about 1905 as a hotel and never finished. A square body of rough stone with round-headed openings
   framed in brick and a crenellated top, a roofless tower rising out of it, and the black iron stair of its restoration. The outline is
   the map's; heights and details are estimates after descriptions (Arxiu Històric de Roquetes, Pobles de Catalunya). */
const STONE = '#a8916f', BRICK = '#a9583a', IRON = '#2c2c2e';
const rubble = (s, W, H) => { s.r(0, 0, W, H, STONE); for (let i = 0; i < W * H * 7; i++) { const x = (i * .6180339 % 1) * W, y = (i * .7548777 % 1) * H, k = i % 5; s.disc(x, y, .14 + (i % 7) * .025, ['#b9a381', '#8f7a5c', '#c4af8b', '#9a8466', '#ad9574'][k]); } return s.stains(10, .08); };
const arch = (s, x, y, w, h, open) => { s.fill(x - .24, y - .05, w + .48, h + .29, 'round', BRICK); for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; s.line([[x + w / 2 + Math.cos(a) * w / 2, y + h - w / 2 + Math.sin(a) * w / 2], [x + w / 2 + Math.cos(a) * (w / 2 + .24), y + h - w / 2 + Math.sin(a) * (w / 2 + .24)]], .03, '#d9b89a'); } return s.fill(x, y, w, h, 'round', open); };
const front3 = once(() => { const s = new Sheet(5.6, 12, 80); rubble(s, 5.6, 12); for (const y of [.3, 4.3, 8.2]) for (const x of [1, 3.3]) arch(s, x, y + .5, 1.3, 2.4, '#2a2019'); return s.r(0, 3.9, 5.6, .22, BRICK).r(0, 7.9, 5.6, .22, BRICK).r(0, 11.5, 5.6, .3, BRICK); });
const upper = once(() => { const s = new Sheet(5.6, 8, 80); rubble(s, 5.6, 8); arch(s, 2.1, 1.4, 1.4, 3.2, '#2a2019'); for (const x of [.6, 4.2]) arch(s, x, 4.8, .8, 1.7, '#2a2019'); return s.r(0, 7.4, 5.6, .3, BRICK); });
export const torreBaro = { x: BARO[0], z: BARO[1], build(g) {
  const w = new Work([], 0), [x, z] = BARO, lows = CASTLE.map(p => H(...p)), foot = Math.min(...lows) - 3, y = Math.max(...lows), T = y + 12;
  const merlons = (ring, top, gap = 1.7) => { for (const S of sides(ring)) { const n = Math.max(1, Math.round(S.w / gap)); for (let i = 0; i < n; i++) w.put(S, [box(S.w / n * .55, .9, .45, -S.w / 2 + (i + .5) * S.w / n, top + .45, -.22, STONE)]); w.put(S, [box(S.w + .2, .25, .65, 0, top, -.1, BRICK)]); } };
  // the body, on the map's outline, with the ground floor's openings at the level of the upper side
  walls(w, CASTLE, front3(), y, T); for (const S of sides(CASTLE)) w.put(S, [box(S.w + .1, y - foot, .5, 0, (y + foot) / 2, -.2, '#927d5f')]);
  w.cap(CASTLE, T, '#8c7a62'); merlons(CASTLE, T);
  // the tower over its western half: open to the sky
  const yaw = -.66, at = (a, d) => [x - 1.6 + a * Math.cos(yaw) + d * Math.sin(yaw), z - a * Math.sin(yaw) + d * Math.cos(yaw)], tower = [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]].map(p => at(...p));
  walls(w, tower, upper(), T, T + 8); walls(w, tower, upper(), T, T + 8, true); merlons(tower, T + 8, 1.3);
  // a little round turret at the other corner
  { const [a, b] = CASTLE[0]; walls(w, [[a - 2.2, b - 1], [a - .2, b - 1], [a - .2, b + 1], [a - 2.2, b + 1]], upper(), T, T + 3); merlons([[a - 2.2, b - 1], [a - .2, b - 1], [a - .2, b + 1], [a - 2.2, b + 1]], T + 3, 1); }
  // the iron stair up the entrance side
  { const S = sides(CASTLE).reduce((a, s) => Math.cos(s.yaw) > Math.cos(a.yaw) ? s : a), n = 20; for (let i = 0; i < n; i++) w.put(S, [box(.34, .07, 1.3, -3 + i * .32, y + (i + 1) * .2, .85, IRON)]); w.put(S, [rod([-3, y, 1.5], [3.3, y + 4, 1.5], .08, IRON, .08, 4), rod([-3, y + 1.1, 1.5], [3.3, y + 5.1, 1.5], .05, IRON, .05, 4), box(2.4, .1, 1.5, 4.4, y + 4, .9, IRON), rod([3.3, y + 5.1, 1.5], [5.6, y + 5.1, 1.5], .05, IRON, .05, 4), ...[-1, 1, 3, 5.5].map(u => rod([u, y - 1, 1.5], [u, y + Math.min(5.1, (u + 3) * .63 + 1.1), 1.5], .06, IRON, .06, 4))]); }
  const inner = new THREE.Group(); w.done(inner); inner.position.y = -H(x, z); g.add(inner);
} };
export const PIECE = { spots: [torreBaro] };
