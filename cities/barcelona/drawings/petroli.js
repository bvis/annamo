import { Sheet, Work, THREE, box, drum, rod, tint, hash } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/once.js';
import { railing } from './seafront.js';
import { HEAD, LONG, MOUTH, PIER, rails } from './petroliPlan.js';
/* The Pont del Petroli, where tankers once unloaded, as its restoration of 2026 leaves it. The supports stand where the aerial photograph shows them,
   metres from the shore; their shape is after photographs. The railing, the color of the wood and the thickness of things are estimates. */
const PIERS = [14.5, 29.5, 44, 58.5, 73.8, 88.2, 103.5, [118.9], 133.3, 147.7, 162.1, 177.4, 192.5, 207.6, [222.5]]; // in brackets: a double one
const STONE = '#c3c1b8', WET = '#55564e', PALE = '#dfe0dc', SEA = .3;
const boards = once(() => { const s = new Sheet(2.6, 4.5, 90); for (let i = 0; i < 32; i++) { const k = 150 + hash(i, 3) * 34; s.r(0, i * 4.5 / 32, 2.6, 4.5 / 32, `rgb(${k + 12 | 0},${k - 10 | 0},${k - 38 | 0})`).r(0, i * 4.5 / 32, 2.6, .012, 'rgba(40,28,18,.75)'); } return s; });
export function petroli(w) {
  const { y, half, R, r } = PIER, P = [], long = LONG - MOUTH + .1, z = s => s - LONG, mid = z(long / 2);
  // the deck: boards between two kerbs, on a beam with the wings held out
  const c = Math.cos(HEAD.yaw), n = Math.sin(HEAD.yaw), spot = (a, d) => [HEAD.x + a * c + d * n, y + .01, HEAD.z - a * n + d * c], e = half - .3, A = spot(e, z(0)), B = spot(-e, z(0)), C = spot(-e, z(long)), D = spot(e, z(long));
  w.tri(boards(), [A, B, C, D], [[0, 0], [1, 0], [1, long / 4.5], [0, long / 4.5]], [0, 1, 0]);
  for (const s of [-1, 1]) P.push(box(.3, .34, long, s * (half - .15), y - .15, mid, STONE));
  P.push(box(2 * half - .5, .28, long, 0, y - .16, mid, STONE), box(2.1, .55, long, 0, y - .56, mid, STONE));
  const leg = (x, d, dx, dd, top, t = .27) => { const f = (top - SEA - .8) / (top + 2), m = [x + dx * f, SEA + .8, d + dd * f]; P.push(rod([x, top, d], m, t, STONE, t, 10), rod(m, [x + dx, -2, d + dd], t + .02, WET, t + .02, 10)); };
  for (const p of PIERS) {
    const two = Array.isArray(p), s = z(two ? p[0] : p), h = two ? 2.9 : 2.3, top = y - .84, head = new THREE.Shape([[-h, 0], [h, 0], [h, -.28], [h * .62, -.95], [-h * .62, -.95], [-h, -.28]].map(q => new THREE.Vector2(...q)));
    P.push(tint(new THREE.ExtrudeGeometry(head, { depth: 3.2, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-1.6, top, s), STONE));
    for (const k of [-1, 1]) for (const m of two ? [-.95, .95] : [0]) leg(m, s + k * (two ? 1.1 : .8), m * .25, k, top - .9);
  }
  // the round platform on its eleven piles: a ring of boards, a belly that slopes in, and the hole
  const top = new THREE.Shape().absarc(0, 0, R - .1, 0, Math.PI * 2); top.holes.push(new THREE.Path().absarc(0, 0, r + .08, 0, Math.PI * 2, true));
  P.push(tint(new THREE.ShapeGeometry(top, 40).rotateX(-Math.PI / 2).translate(0, y + .012, 0), '#a89a80'), tint(new THREE.LatheGeometry([[R - .1, .015], [R, .015], [R, -.32], [4.35, -1.25], [r, -1.25], [r, .015], [r + .08, .015]].map(q => new THREE.Vector2(...q)).reverse(), 48).translate(0, y, 0), PALE));
  for (let i = 0; i < 11; i++) { const a = (i + .5) * 2 * Math.PI / 11, x = Math.sin(a), d = Math.cos(a); leg(x * 3.35, d * 3.35, x * .75, d * .75, y - 1.2, .4); }
  // the buoy post on its bracket: black over yellow over black, two cones base to base
  { const x = half + .75, d = -20; P.push(box(1.3, .25, .7, x - .35, y - .4, d, STONE), drum(.08, .08, 5.4, x, y - .3, d, '#1c1d1f', 8), drum(.1, .1, 1.5, x, y + 2.6, d, '#e0b21c', 8), drum(.24, .02, .5, x, y + 5.75, d, '#1c1d1f', 10), drum(.02, .24, .5, x, y + 5.2, d, '#1c1d1f', 10)); }
  w.put(HEAD, P); for (const l of rails()) for (let i = 0; i + 1 < l.length; i++) railing(w, [[...l[i], y], [...l[i + 1], y]]);
}
