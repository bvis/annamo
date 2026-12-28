import { rounded } from './light.js';
import { TRAIN } from './service.js';
import { LINING, bands, bar, between, far, onSide, sideBlock, strip } from './trainParts.js';
import { BAYS, BODY, HEAD, LOW, PI, RAIL, TOP, W, inner, roofed, waist } from './trainShape.js';
import { coat } from './trainPaint.js';

/* One side of a car from outside, with the openings for doors and windows, which the lining inside shares.
   `car` holds the kits O (outside), I (inside) and G (glass), where the body goes from `a` to `b` and the lining from `ia` to `ib`,
   and `nose`: -1 the cab is at its -x end, 1 at the other, 0 it has none. */

const lining = (I, x0, x1, y0, hole, d) => I.plate('room', [x0, x1, y0, 2.02], hole, inner, d, { inside: true, color: LINING, nx: 3 });
/** How deep the opening is, from the lining to the skin. */
const reveal = (I, mat, h, ring, d, color) => between(I, mat, ring, ring, inner, y => waist(y) - .003, d, { to: [h.x, 1.2, d * W], color });

function doorway({ I }, h, d) {
  const ring = [[h.x1, 0], [h.x1, HEAD * .5], [h.x1, HEAD], [h.x0, HEAD], [h.x0, HEAD * .5], [h.x0, 0], [h.x1, 0]];
  lining(I, h.i0, h.i1, HEAD, null, d);
  reveal(I, 'trim', h, ring, d, '#8f969b');
}
function windowIn({ O, I, G }, h, d) {
  const ring = rounded(h), rim = rounded({ ...h, x0: h.x0 + h.rim, x1: h.x1 - h.rim, y0: h.y0 + h.sill, y1: h.y1 - h.rim, r: Math.max(.02, h.r - h.rim) });
  bands(O, 'skin', [h.c0, h.c1, -.05, HEAD], h, waist, d, coat.side);
  lining(I, h.i0, h.i1, 0, h, d);
  reveal(I, 'room', h, ring, d, '#d5d8d9');
  for (const off of [.003, -.02]) {
    const z = y => waist(y) + off;
    between(O, 'skin', ring, rim, z, z, d, { color: '#121416' });
  }
  strip(G, 'glass', [h.x0 + .03, h.x1 - h.x0 - .06, h.y0 + .03, h.y1 - h.y0 - .06], y => waist(y) - .025, d, [1, 3], { color: '#20292d', glow: 1 });
  if (!h.split) return;
  const across = [h.x0 + .02, 1.44, h.split, .035]; // the bar between its two panes
  strip(O, 'skin', across, y => waist(y) - .012, d, [1, 1], { color: '#15171a' });
  strip(I, 'trim', across, y => waist(y) - .04, d, [1, 1], { to: [0, 1, 0], color: '#2a2d30' });
}
/** The walls, piece by piece between and around the openings. The stripe stops short of the cab. */
export function walls(car, d) {
  const { O, I, a, b, ia, ib, nose } = car;
  const plain = (x0, x1, byCab) => bands(O, 'skin', [x0, x1, -.05, HEAD], null, waist, d, coat.side, byCab ? null : coat.stripe);
  let x = a, ix = ia;
  for (const h of car.openings) {
    plain(x, h.c0, x === a && nose < 0);
    lining(I, ix, h.i0, 0, null, d);
    if (h.door) doorway(car, h, d);
    else windowIn(car, h, d);
    x = h.c1;
    ix = h.i1;
  }
  plain(x, b, nose > 0);
  lining(I, ix, ib, 0, null, d);
}

/** Another color under the roof and below the doors, then the roof itself and the rail the doors hang from. */
export function roofAndSkirt({ O, a, b }, d) {
  const EDGE = .42; // how far round the color of the side goes
  O.plate('skin', [a, b, HEAD, TOP], null, waist, d, { color: coat.top });
  O.plate('skin', [a, b, LOW, -.05], null, y => waist(y) - .006, d, { color: coat.low });
  const round = (mat, from, to, ny, more) => O.patch(mat, (u, v) => {
    const [z, y] = roofed(from + v * (to - from));
    return [a + (b - a) * u, y, d * z];
  }, 6, ny, more);
  round('skin', 0, EDGE, 4, { to: far(d), color: coat.top });
  round('roof', EDGE, PI / 2, 7, { to: [0, 99, d * 9], color: '#8d9194' });
  strip(O, 'skin', [a, b - a, 1.985, .02], y => waist(y) + .012, d, [6, 1], { color: coat.rail });
  if (coat.lamp) O.drum('dark', [d * BAYS[2], 2.02, d * (waist(2.02) + .03)], .035, .07, 'z', { color: '#1c1e20', sides: 12 });
  for (const x of TRAIN.doors) sideBlock(O, 'dark', x - .62, -.05, 1.42, x + .62, .012, 1.545, d, { color: '#a8adb0', step: .7, skip: '-y' });
}

/** The car's number, and vents or a dark slit near its ends. */
export function numbers({ O, nose }, d) {
  const plate = (x, half, y0, y1, color) => O.plate('skin', [x - half, x + half, y0, y1], null, y => waist(y) + .004, d, { color });
  onSide(O, 'no' + (nose + 1), d, (nose || 1) * 7.55, coat.number, .4, .15, .008);
  if (!coat.stripe) {
    if (nose !== 1) plate(-7.9 * (nose || 1), .07, 1.0, 1.62, '#15181a');
    return;
  }
  if (coat.vents) for (const e of [1, -1]) if (e !== nose) plate(e * 8.02, .11, .06, .3, '#3a3c3d');
}

/** A dark panel with the city's arms beside the cab, a thin line below it. */
function arms(O, nose, d) {
  const c = nose * 7.57, { y0, line } = coat.mask, { y1, color } = coat.stripe;
  const panel = (from, to, tone) => O.plate('skin', [c - .38, c + .38, from, to], null, y => waist(y) + .004, d, { color: tone });
  panel(y0 - .035, y0, line);
  panel(y0, y1, color);
  onSide(O, 'arms', d, c, 1.2, .4, .4, .012);
}
/** Whoever drives has a door of their own, with a bar to hold on either side. */
function cabDoor(O, nose, d) {
  const c = nose * 7.52, q = { x0: c - .27, x1: c + .27, y0: .02, y1: 1.7, r: .06 }, z = y => waist(y) + .003;
  between(O, 'skin', rounded(q), rounded(q, .018), z, z, d, { color: '#5a5f63' });
  O.plate('skin', [c - .15, c + .15, .8, 1.55], null, y => waist(y) + .005, d, { color: '#14181b' });
  for (const s of [-1, 1]) {
    const x = c + s * .34;
    bar(O, [[x, .3, d * (waist(.3) - .01)], [x, .34, d * (W + .035)], [x, 1.3, d * (W + .025)], [x, 1.34, d * (waist(1.34) - .01)]], .014);
  }
}
/** The side by the cab. */
export function besideCab({ O, nose }, d) {
  if (!nose) return;
  if (coat.arms) return arms(O, nose, d);
  if (coat.stripe) { // it ends aslant
    const { y0, y1, color } = coat.stripe;
    O.patch('skin', (u, v) => {
      const y = y0 + (y1 - y0) * v;
      return [nose * (7.05 + .17 * v * u), y, d * (waist(y) + .003)];
    }, 1, 1, { to: far(d), color });
  }
  cabDoor(O, nose, d);
  if (coat.stripe) return;
  const ends = [nose * (BODY - .13), nose * BODY];
  O.plate('skin', [Math.min(...ends), Math.max(...ends), LOW + .3, HEAD], null, y => waist(y) + .002, d, { color: coat.nose });
}

// ---- wheels, frames and boxes below, seen from across the tracks
function wheel(K, x, s) {
  const y = RAIL + .43;
  K.drum('dark', [x, y, s * .83], .43, .12, 'z', { sides: 22, color: '#7a7672', hub: '#4c4844' });
  K.drum('dark', [x, y, s * .77], .46, .03, 'z', { sides: 22, color: '#59554f' });
  K.drum('dark', [x, y, s * .91], .17, .06, 'z', { sides: 12, color: '#6d6a65', hub: '#85817a' });
  sideBlock(K, 'dark', x - .16, RAIL + .32, .96, x + .16, RAIL + .58, 1.14, s, { color: '#5a5d5f' });
  for (const k of [-.24, .24]) K.drum('dark', [x + k, RAIL + .52, s * 1.04], .06, .2, 'y', { sides: 9, color: '#34373a' });
}
function frame(K, c, s) {
  sideBlock(K, 'dark', c - 1.35, RAIL + .58, .98, c + 1.35, RAIL + .7, 1.12, s, { color: '#4d5052' });
  sideBlock(K, 'dark', c - .62, RAIL + .4, .98, c + .62, RAIL + .6, 1.12, s, { color: '#565a5c' });
  for (const k of [-.2, .2]) K.drum('dark', [c + k, RAIL + .68, s * 1.05], .11, .16, 'y', { sides: 12, color: '#2e3134' });
  K.tube('dark', [[c - .5, RAIL + .36, s * 1.16], [c + .5, RAIL + .36, s * 1.16]], .02, { color: '#8a8d8f' });
}
function bogie(K, c) {
  for (const u of [-1.05, 1.05]) {
    K.tube('dark', [[c + u, RAIL + .43, -.8], [c + u, RAIL + .43, .8]], .07, { color: '#4a4744' });
    for (const s of [1, -1]) wheel(K, c + u, s);
  }
  for (const s of [1, -1]) frame(K, c, s);
  K.block('dark', c - .55, RAIL + .3, -.75, c + .55, RAIL + .66, .75, { color: '#2b2d2f', skip: '+y' });
}
function machinery(K, x0, x1, y, s) {
  sideBlock(K, 'dark', x0, y, .5, x1, LOW, 1.32, s, { color: '#3d4144', skip: '+y', step: .9 });
  for (let x = x0 + .25; x < x1 - .1; x += .3) K.sheet('dark', [x, y + .06, s * 1.325], [.05, 0, 0], [0, LOW - y - .1, 0], { to: far(s), color: '#25282a' });
}
export function under(K) {
  for (const c of [-5.5, 5.5]) bogie(K, c);
  for (const [x0, x1, y] of [[-3.7, -2.1, -.82], [-1.9, -.4, -.72], [-.2, 1.5, -.84], [1.8, 2.6, -.66], [2.8, 3.8, -.8]])
    for (const s of [1, -1]) machinery(K, x0, x1, y, s);
}
