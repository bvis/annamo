import { POLES, TRAIN } from './service.js';
import { LINING, STEEL, bar, darker, mark, onWall, sideBlock } from './trainParts.js';
import { BAYS, CAB, PI, PORTAL, SEAT, W, along, inner, isFree, waist } from './trainShape.js';
import { atlas, coat } from './trainPaint.js';

/* A car from inside. `car` and `d` are as in trainSide.js. */
const SHELL = [[.5, .345], [.505, .385], [.48, .408], [.36, .4], [.2, .396], [.1, .42], [.055, .5], [.035, .66], [.02, .82], [.012, .865], [-.02, .87]]; // a seat seen from its side: how far from its back, and how high
/** Four seats of shaped plastic between two pillars, with bent bars at their ends. */
function bench(I, x, d, kept) {
  const back = 1.41, color = kept ? coat.kept : coat.seat, w = SEAT - .01;
  for (let k = 0; k < 4; k++) {
    const x0 = x + (k - 2) * SEAT + .005;
    I.patch('seat', (u, v) => {
      const [o, y] = along(SHELL, v), c = Math.sin(PI * u), dip = v > .2 && v < .55 ? .016 * c : 0;
      return [x0 + w * u, y - dip - .012 * (1 - c ** .3) * (v < .7 ? 1 : 0), d * (back - o - (v > .55 ? .014 * (1 - c ** .5) : 0))];
    }, 6, 16, { to: [x, 1.4, 0], color });
  }
  sideBlock(I, 'seat', x - 1.2, .3, .92, x + 1.2, .372, 1.4, d, { color: darker(color, .5), step: .8, skip: '+y' });
  for (const s of [-1, 1]) {
    const e = x + s * 1.2;
    bar(I, [[e, .8, d * 1.4], [e, .8, d * 1.12], [e, .775, d * .97], [e, .7, d * .905], [e, .5, d * .9], [e, .37, d * .905], [e, .33, d * 1.0]], .017);
    bar(I, [[e, .57, d * 1.4], [e, .57, d * .9]], .012);
  }
  bar(I, [[x, .72, d * 1.38], [x, .72, d * 1.1], [x, .69, d * .98], [x, .6, d * .925], [x, .41, d * .92]], .014);
}

function freePlace(I, nose, x, d) {
  const w = nose ? 1.1 : 1.25;
  I.sheet('marks', [x - w / 2, .004, d * .5], [w, 0, 0], [0, 0, d * .86], { to: [x, 9, 0], uv: atlas().at[nose ? 'floorChair' : 'floorBike'], step: .5 });
  bar(I, [[x - 1, .82, d * 1.42], [x - 1, .82, d * 1.33], [x + 1, .82, d * 1.33], [x + 1, .82, d * 1.42]], .016);
}
export function seats({ I, nose }, d) {
  for (const x of BAYS) {
    if (isFree(nose, x, d)) {
      freePlace(I, nose, x, d);
      continue;
    }
    const kept = x === 0 && (!nose || d > 0);
    bench(I, x, d, kept);
    bar(I, [[x - 1.2, 2.3, d * .8], [x - 1.2, 1.98, d * .8], [x - 1.12, 1.92, d * .8], [x + 1.12, 1.92, d * .8], [x + 1.2, 1.98, d * .8], [x + 1.2, 2.3, d * .8]], .016);
    if (!nose && x === 0) onWall(I, 'kept', d, x, 1.6, .9, .13, waist(1.65) - .045);
  }
  if (!coat.ends) onWall(I, 'watch', d, nose === 1 ? 7.0 - 14.6 : 7.62, 1.4, .13, .22, inner(1.5) - .004);
}

const SLOPE = [[inner(2.02), 2.02], [1.14, 2.25]]; // between wall and ceiling, as [z, y]
const onSlope = t => [SLOPE[0][0] + (SLOPE[1][0] - SLOPE[0][0]) * t - .008, SLOPE[0][1] + (SLOPE[1][1] - SLOPE[0][1]) * t - .006];
/** A strip along the car from point p to point q of its cross-section. */
const cove = (I, d, key, p, q, x0, x1, more) => I.patch(key, (u, v) => [x0 + (x1 - x0) * u, p[1] + (q[1] - p[1]) * v, d * (p[0] + (q[0] - p[0]) * v)], Math.max(1, Math.round((x1 - x0) / 1.2)), 1, { to: [0, 1.2, 0], ...more });
function screenOver(I, x, d, odd) {
  const w = 1.16, A = onSlope(.12), B = onSlope(.9), up = [0, B[1] - A[1], d * (B[0] - A[0])], z = d * (A[0] - .003);
  const proud = t => onSlope(t).map(v => v + .003);
  if (coat.header) cove(I, d, 'trim', proud(.02), proud(.98), x - .98, x + .98, { color: coat.header });
  cove(I, d, 'trim', onSlope(.07), onSlope(.95), x - w / 2 - .025, x + w / 2 + .025, { color: '#101214' });
  I.sheet('screen', [x + d * w / 2, A[1] - .002, z], [-d * w, 0, 0], up, { to: [x, 1, 0], uv: [0, odd ? 0 : .5, 1, odd ? .5 : 1], glow: 1.15, step: 9 });
  mark(I, 'exit', [x + .8 + d * .12, A[1], z], [-d * .24, 0, 0], up, [x, 1, 0]);
}
/** Above the doors: screens on the slope, light beside it. */
export function aboveDoors({ I, ia, ib }, d) {
  cove(I, d, 'room', SLOPE[0], SLOPE[1], ia, ib, { color: LINING });
  cove(I, d, 'glow', [1.14, 2.25], [1.0, 2.285], ia, ib, { color: '#fff', glow: 2.3 });
  cove(I, d, 'room', [1.0, 2.285], [.94, 2.31], ia, ib, { color: '#c9cccd' });
  TRAIN.doors.forEach((x, i) => screenOver(I, x, d, i & 1));
}

function pillar(I, x, s, d) {
  const u = x + s * .78, w = .13, z = inner(1) - .075, h = x + s * .69;
  I.patch('room', (p, q) => {
    const t = p * 2 - 1, y = 2.02 * q, f = Math.min(1, (1 - Math.abs(t)) * 5);
    return [u + t * w * 1.12, y, d * (inner(y) + .004 - .078 * Math.sin(f * PI / 2))];
  }, 12, 5, { to: [u, 1, 0], color: '#f2f3f3' });
  sideBlock(I, 'trim', u - w * .96, 0, z - .006, u + w * .96, .12, inner(0), d, { color: '#5d6973', step: .6, skip: '-y' });
  bar(I, [[h, .68, d * (z + .01)], [h, .7, d * (z - .05)], [h, 1.5, d * (z - .05)], [h, 1.52, d * (z + .01)]], .014);
  if (s > 0) onWall(I, 'alarm', d, u + .03, 1.0, .13, .29, z - .006);
  else onWall(I, 'open', d, u - .03, 1.35, .13, .165, z - .006);
}
/** Beside the doors, with what one may need and a handle on each. */
export function pillars({ I, ia, ib }, d) {
  for (const x of TRAIN.doors) for (const s of [-1, 1])
    if (Math.abs(x + s * .78) <= Math.abs(s > 0 ? ib : ia) - .1) pillar(I, x, s, d);
}

/** Poles that part in two: how far from the middle at which height. */
const PARTED = { loop: [[0, .03], [0, 1.05], [.04, 1.2], [.075, 1.4], [.085, 1.7], [.06, 1.98], [0, 2.16], [0, 2.34]], fork: [[0, .03], [0, 1.1], [.03, 1.3], [.16, 1.95], [.2, 2.15], [.2, 2.34]] };
function pole(I, x) {
  if (coat.pole) for (const s of [-1, 1]) bar(I, PARTED[coat.pole].map(([u, y]) => [x, y, s * u]), .017);
  else bar(I, [[x, .03, 0], [x, 2.34, 0]], .019, { sides: 10 });
  I.drum('steel', [x, .02, 0], .075, .04, 'y', { sides: 14, color: STEEL });
  I.drum('steel', [x, 2.32, 0], .05, .04, 'y', { sides: 12, color: STEEL });
}
export function floorAndCeiling({ I, ia, ib, nose }) {
  I.sheet('floor', [ia, 0, -W + .05], [ib - ia, 0, 0], [0, 0, 2 * W - .1], { to: [0, 9, 0], uv: [ia, 0, ib, 2.9], step: .8 });
  I.sweep('room', [[.94, 2.31], [.6, 2.335], [0, 2.345], [-.6, 2.335], [-.94, 2.31]], ia, ib, { to: [0, 1], color: coat.ceiling ?? '#e3e5e6', step: 1.4 });
  const grille = (x, s) => { for (let i = 0; i < 4; i++) I.sheet('trim', [x, 2.33 - i * .0015, s * (.42 + i * .045)], [1.5, 0, 0], [0, 0, s * .024], { to: [x, 0, 0], color: '#3b4044', step: 2 }); };
  for (const s of [-1, 1]) for (let x = ia + 1; x < ib - 1.4; x += 2.15) grille(x, s);
  for (const x of BAYS) I.block('trim', x - .1, 2.27, -.06, x + .1, 2.34, .06, { color: '#25282b', skip: '+y' });
  for (const x of POLES) if (!nose || x !== nose * 6.45) pole(I, x);
}

/** The wall towards the cab, with its door. */
export function cabWall(I, e) {
  const x = e * CAB, wide = inner(1), into = [0, 1, 0], color = '#a7adb1';
  I.sheet('room', [x, 0, -wide], [0, 0, 2 * wide], [0, 2.34, 0], { to: into, color: '#e6e8e9', step: .6 });
  for (const z of [-.42, .42]) I.block('trim', x - .008, 0, z - .01, x + .008, 2.02, z + .01, { color, skip: '-y' });
  I.block('trim', x - .008, 2.0, -.42, x + .008, 2.02, .42, { color });
  I.sheet('trim', [x - e * .007, 0, -.41], [0, 0, .82], [0, .2, 0], { to: into, color: '#6e757a' });
  I.block('steel', x - .03, 1.0, e * .34 - .02, x + .03, 1.12, e * .34 + .02, { color: STEEL });
  bar(I, [[x, .75, -e * .62], [x - e * .06, .77, -e * .62], [x - e * .06, 1.55, -e * .62], [x, 1.57, -e * .62]], .015);
  mark(I, 'no1', [x - e * .006, 1.78, e * .71], [0, 0, e * .34], [0, .13, 0], into);
  mark(I, 'care', [x - e * .006, 1.72, -e * .74], [0, 0, e * .24], [0, .15, 0], into);
}
/** The end wall inside, with the open passage to the next car. */
export function passage(I, e) {
  const x = e * PORTAL, into = [0, 1.2, 0];
  // A round corner of radius `r`, which reaches `out` into the passage, from height y0 on, h high.
  const corner = (mat, d, out, r, y0, h, ny, color) => I.patch(mat, (u, v) => {
    const t = u * PI / 2;
    return [x + e * (out - r * Math.cos(t)), y0 + h * v, d * (1.2 - r * Math.sin(t))];
  }, 9, ny, { to: [x + e * .5, 1, 0], color });
  for (const d of [1, -1]) {
    I.patch('room', (u, v) => {
      const y = 2.3 * v;
      return [x, y, d * (1.18 + (inner(Math.min(y, 2.02)) - 1.18) * u * (y > 2.02 ? .8 : 1))];
    }, 2, 4, { to: into, color: '#dfe2e3' });
    corner('room', d, .52, .52, 0, 2.06, 3, '#b7bdc1');
    corner('trim', d, .525, .535, 1.93, .12, 1, '#7f8a93');
    bar(I, [[x + .01 * e, .72, d * 1.26], [x - .06 * e, .74, d * 1.26], [x - .06 * e, 1.55, d * 1.26], [x + .01 * e, 1.57, d * 1.26]], .015);
  }
  I.sheet('room', [x, 2.06, -1.25], [0, 0, 2.5], [0, .29, 0], { to: into, color: '#eef0f0', step: 1 });
  I.sheet('room', [x, 2.06, -1.2], [e * .5, 0, 0], [0, 0, 2.4], { to: [x, 0, 0], color: '#9aa1a6' });
  mark(I, 'go', [x - e * .006, 2.13, e * .38], [0, 0, e * .24], [0, .12, 0], into, 1.1);
  mark(I, 'eye', [x - e * .006, 2.13, -e * .66], [0, 0, e * .16], [0, .12, 0], into);
  I.sheet('ribs', [x, .012, -1.05], [e * .5, 0, 0], [0, 0, 2.1], { to: [x, 9, 0], uv: [0, 0, 1, 14], color: '#9da2a5' });
  I.sheet('trim', [x - e * .06, .008, -1.2], [e * .06, 0, 0], [0, 0, 2.4], { to: [x, 9, 0], color: '#c5c9cb' });
}
