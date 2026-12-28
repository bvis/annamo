import { rounded } from './light.js';
import { TRAIN } from './service.js';
import { bands, between, far, mark, onWall, strip } from './trainParts.js';
import { HEAD, PI, W, waist } from './trainShape.js';
import { coat } from './trainPaint.js';

const out = y => waist(y) + .012, within = y => waist(y) - .038; // a leaf stands a little proud, so that it can slide past the side
const SILL = .015, HIGH = HEAD - SILL;

/** A dark line around the door, round at its upper corners, and the button beside the middle. */
function outline(O, { x0, x1, e, s, d }) {
  const line = q => {
    const o = s > 0 ? x1 - .006 - q : x0 + .006 + q, r = .15 - q, l = [[e, HEAD - .006 - q]];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6 * PI / 2;
      l.push([o - s * r * (1 - Math.sin(t)), HEAD - .006 - q - r * (1 - Math.cos(t))]);
    }
    for (const y of [1.3, .7, .3, .02]) l.push([o, y]);
    return l;
  };
  const z = y => out(y) + .003;
  between(O, 'trim', line(0), line(.013), z, z, d, { color: coat.outline });
  if (s * d < 0) O.drum('trim', [e + s * .06, 1.05, d * (out(1.05) + .012)], .034, .024, 'z', { color: '#17191b', hub: '#8d7a35', sides: 14 });
}
function glazing(O, I, G, { at, hole, w, d }) {
  const A = rounded(hole), B = rounded(hole, .03), middle = (hole.x0 + hole.x1) / 2;
  const before = y => out(y) + .002, behind = y => within(y) - .002;
  between(O, 'trim', A, B, before, before, d, { color: '#141618' });
  between(I, 'trim', A, B, behind, behind, d, { to: [at, 1, 0], color: '#141618' });
  between(O, 'trim', A, A, out, within, d, { to: [middle, 1.2, d * W], color: '#1b1d1f' });
  strip(G, 'glass', [hole.x0 + .02, w - .28, hole.y0 + .02, hole.y1 - hole.y0 - .04], y => waist(y) - .012, d, [1, 3], { color: '#20292d', glow: 1 });
}
/** Rubber where the leaves meet, and the narrow faces on both sides. */
function edges(O, I, { at, x0, x1, e, s, d }) {
  strip(I, 'trim', [e, s * .035, SILL, HIGH], y => within(y) - .004, d, [1, 5], { to: [at, 1, 0], color: '#17191b' });
  for (const x of [x0, x1]) O.patch('trim', (u, v) => {
    const y = SILL + HIGH * v;
    return [x, y, d * (within(y) + (out(y) - within(y)) * u)];
  }, 1, 5, { to: [x + (x === x0 ? -9 : 9), 1, d * W], color: x === e ? '#141618' : coat.edge });
  strip(O, 'trim', [e, s * .02, SILL, HIGH], y => out(y) + .002, d, [1, 5], { color: coat.seam });
}
function signs(I, { x1, hole, s, d }) {
  const middle = (hole.x0 + hole.x1) / 2;
  onWall(I, 'exit', d, middle, hole.y0 + .05, .3, .13, within(.75) - .006);
  if (s > 0) {
    onWall(I, 'care', d, middle, 1.42, .3, .19, within(1.5) - .006);
    return;
  }
  I.drum('trim', [x1 - .06, 1.03, d * (within(1.03) - .008)], .035, .02, 'z', { color: '#1c1f21', hub: '#1c1f21', sides: 14 });
  I.drum('glow', [x1 - .06, 1.03, d * (within(1.03) - .02)], .016, .004, 'z', { color: '#36e07a', hub: '#36e07a', sides: 10 });
}
/** By the cab: the word on the stripe or, on a side without one, the sign of the seats kept free. */
function name(O, { x0, x1, w, s, d }) {
  const middle = (x0 + x1) / 2;
  if (coat.word && s * d > 0) {
    const { y0, y1 } = coat.stripe, h = y1 - y0 - .03;
    mark(O, 'word', [middle - d * h * 1.5, y0 + .015, d * (out(y0) + .006)], [d * h * 3, 0, 0], [0, h, d * (out(y1) - out(y0))], far(d));
  } else if (!coat.stripe) {
    const y = .42;
    strip(O, 'door', [x0 + .004, w - .008, y, .17], q => out(q) + .003, d, [1, 1], { color: '#25357e' });
    mark(O, 'blue', [middle - d * .17, y + .01, d * (out(y) + .008)], [d * .34, 0, 0], [0, .15, d * (out(y + .15) - out(y))], far(d));
  }
}
/** One leaf of the door at `at`, closed. s: which half; named: it is one of those by the cab. */
export function leaf(O, I, G, at, s, d, named) {
  const w = TRAIN.door / 2, x0 = s > 0 ? at : at - w, x1 = x0 + w;
  const L = { at, s, d, w, x0, x1, e: s > 0 ? x0 : x1, hole: { ...coat.pane, x0: x0 + .12, x1: x1 - .12 } }; // e: where the leaves meet
  bands(O, 'door', [x0 + .004, x1 - .004, SILL, HEAD], L.hole, out, d, coat.door);
  I.plate('leafIn', [x0, x1, SILL, HEAD], L.hole, within, d, { inside: true, color: '#a9afb4' });
  glazing(O, I, G, L);
  edges(O, I, L);
  if (coat.outline) outline(O, L);
  signs(I, L);
  if (named) name(O, L);
}
