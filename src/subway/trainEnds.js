import { WIRE } from './service.js';
import { bar, far, sideBlock } from './trainParts.js';
import { BODY, END, LOW, PI, TOP, W, along, roofed, waist } from './trainShape.js';
import { MASK, coat } from './trainPaint.js';

/* The ends of a car and its roof from outside. `e` is the end, 1 or -1. */

/** The wall of an end without a cab, and the bellows to the next car. */
export function gangway(O, e) {
  const wall = { to: [e * 1e4, 1, 0], color: '#8d9194' }, folds = { color: '#4b4f53', uv: (u, v) => [u, v] };
  for (const d of [1, -1]) {
    O.patch('bellows', (u, v) => {
      const y = LOW + .1 + (TOP - LOW - .1) * v;
      return [e * (END + .25 * u), y, d * (waist(y) - .09)];
    }, 1, 6, { to: far(d), ...folds });
    O.patch('bellows', (u, v) => {
      const [z, y] = roofed(v * PI / 2);
      return [e * (END + .25 * u), y - .08, d * z * .94];
    }, 1, 6, { to: [0, 99, d * 99], ...folds });
  }
  for (const d of [1, -1]) O.patch('skin', (u, v) => {
    const y = LOW + (TOP - LOW) * v;
    return [e * END, y, d * (.72 + (waist(y) - .72) * u)];
  }, 2, 6, wall);
  O.patch('skin', (u, v) => {
    const [z, y] = roofed(PI / 2 * v);
    return [e * END, Math.max(2.1, y), (2 * u - 1) * z];
  }, 6, 6, wall);
}

const MIDDLE = [0, 1.1]; // of the front, as [z, y]
/** The outline of the body once around, as [z, y]. */
function outline() {
  const side = [];
  for (let i = 0; i <= 8; i++) {
    const y = LOW + (TOP - LOW) * i / 8;
    side.push([waist(y), y]);
  }
  for (let i = 1; i <= 8; i++) side.push(roofed(PI / 2 * i / 8));
  const all = [...side, ...side.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
  for (let i = 1; i <= 6; i++) all.push([waist(LOW) * (i / 3 - 1), LOW]);
  return all;
}
/** How far the front reaches: it leans back above and below, and a little to the sides. */
function reach(z, y) {
  const back = y > .95 ? .2 * ((y - .95) / 1.8) ** 1.5 : .1 * ((.95 - y) / 1.3) ** 2;
  return BODY + .6 - .1 * (z / 1.5) ** 2 - back;
}
/** The rounded front as a surface: u goes round it, v from its middle to its rim. */
function noseOf(e) {
  const ring = outline();
  return (u, v) => {
    const [z, y] = along(ring, u).map((p, k) => MIDDLE[k] + (p - MIDDLE[k]) * v), o = Math.max(0, (v - .72) / .28);
    return [e * (BODY + (reach(z, y) - BODY) * Math.sqrt(Math.max(0, 1 - o ** 2.4))), y, z];
  };
}
/** The point of the front at z and y, `off` metres before it. */
function onNose(nose, e, z, y, off = .012) {
  const angle = Math.atan2(y - MIDDLE[1], z);
  let v = 1, best = 1e9, u = 0;
  for (let i = 0; i < 260; i++) {
    const a = nose(i / 259, 1), turn = Math.atan2(a[1] - MIDDLE[1], a[2]) - angle, q = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    if (q >= best) continue;
    best = q;
    u = i / 259;
    v = Math.hypot(z, y - MIDDLE[1]) / Math.hypot(a[2], a[1] - MIDDLE[1]);
  }
  return [nose(u, Math.min(1, v))[0] + e * off, y, z];
}

/** Round lamps and, for whoever drives, a mirror. */
function roundLamps(O, nose, e, s) {
  for (const [z, y, r] of coat.lamps) {
    const p = onNose(nose, e, s * z, y, .004);
    O.drum('dark', p, r * 1.25, .05, 'x', { sides: 18, color: '#6b6f72', hub: '#2a2d30' });
    O.drum('lamps', [p[0] + e * .02, p[1], p[2]], r, .03, 'x', { sides: 18 });
  }
  if (!coat.driver) return;
  const x = e * (BODY + .12), z = s * (W + .1);
  bar(O, [[e * (BODY - .02), 1.86, s * (W - .1)], [x, 1.86, z], [x, 1.74, z]], .016);
  O.block('dark', x - .05, 1.3, z - .07, x + .05, 1.76, z + .07, { color: coat.side, step: .6 });
}
function stripLamps(O, nose, e, s) {
  const lamp = (points, w) => O.tube('lamps', points.map(([z, y]) => onNose(nose, e, s * z, y)), w, { sides: 6, glow: 1 });
  lamp([[.62, 2.42], [.8, 2.41], [.98, 2.385], [1.08, 2.34]], .028);
  lamp([[1.2, .98], [1.2, .82], [1.16, .6], [1.09, .38], [1.02, .2]], .026);
}
const FOOT = [[-.02, -.2, .72, 1.44], [.5, -.24, .86, 1.36], [.62, -.42, .9, 1.3], [.5, -.68, .92, 1.28], [-.02, -.72, .74, 1.42]]; // how far out, how high, and from where to where across
/** One of the two feet beside the coupler, with its comb. */
function foot(O, e, s) {
  const x = q => e * (BODY + q);
  O.patch('dark', (u, v) => {
    const [out, y, z0, z1] = along(FOOT, v);
    return [x(out), y, s * (z0 + (z1 - z0) * u)];
  }, 2, 12, { to: [e * 1e4, -.3, s], color: '#343a41' });
  for (const k of [2, 3]) O.patch('dark', (u, v) => {
    const q = along(FOOT, u);
    return [x((q[0] + .02) * v - .02), q[1], s * q[k]];
  }, 8, 2, { to: [x(.2), -.4, k === 3 ? s * 9 : 0], color: '#2c3137' });
  for (let i = 0; i < 4; i++) sideBlock(O, 'dark', Math.min(x(.52), x(.6)), -.4 - i * .06, .95, Math.max(x(.52), x(.6 - i * .02)), -.375 - i * .06, 1.27, s, { color: '#6a7178' });
}
function coupler(O, e) {
  const x = q => e * (BODY + q), piece = (q0, q1, y0, z0, y1, z1, color) => O.block('dark', Math.min(x(q0), x(q1)), y0, z0, Math.max(x(q0), x(q1)), y1, z1, { color });
  O.sheet('dark', [x(.3), LOW + .02, -.9], [0, 0, 1.8], [0, -.3, 0], { to: [e * 1e4, 0, 0], color: '#1d2023' });
  piece(.2, .72, -.62, -.09, -.46, .09, '#565c60');
  piece(.68, .9, -.72, -.19, -.36, .17, '#7b8286');
  O.drum('dark', [x(.92), -.54, .05], .085, .07, 'x', { color: '#9aa1a5', hub: '#50565a' });
  O.drum('dark', [x(.9), -.54, -.12], .035, .08, 'x', { color: '#3c4246' });
  for (const s of [1, -1]) O.tube('dark', [[x(.4), -.4, s * .3], [x(.58), -.62, s * .28], [x(.72), -.66, s * .2]], .016, { color: '#17191b' });
  O.tube('dark', [[x(.9), -.68, .02], [x(1.02), -.8, .06]], .016, { color: '#d8301f' });
}
/** The cab from outside: a rounded nose with its mask, its lamps, and what is below. */
export function cabFront(O, e) {
  const nose = noseOf(e), lamps = coat.front === 'screen' ? roundLamps : stripLamps;
  O.patch('front', nose, 52, 18, { to: [e * 1e4, 1, 0], uv: (u, v, p) => [.5 - e * p[2] / MASK[0], (p[1] - MASK[1]) / MASK[0]] });
  for (const s of [1, -1]) lamps(O, nose, e, s);
  for (const s of [1, -1]) foot(O, e, s);
  coupler(O, e);
}

/** What takes the current from the rail above the track. */
function pantograph(K) {
  const red = { color: '#8a3a34' };
  K.block('dark', -.9, 2.74, -.5, .9, 2.82, .5, { color: '#4b4f52', skip: '-y' });
  for (const s of [1, -1]) {
    K.tube('dark', [[-.7, 2.84, s * .42], [.62, 3.1, s * .3]], .022, red);
    K.tube('dark', [[.62, 3.1, s * .3], [-.1, WIRE - .05, s * .34]], .018, red);
    K.tube('dark', [[-.72, 2.74, s * .42], [-.72, 2.88, s * .42]], .05, { color: '#d9d4c6' });
  }
  K.tube('dark', [[.62, 3.1, -.34], [.62, 3.1, .34]], .024, red);
  for (const x of [-.24, .04]) K.tube('dark', [[x, WIRE - .16, -.72], [x, WIRE - .05, -.56], [x, WIRE - .03, -.4], [x, WIRE - .03, .4], [x, WIRE - .05, .56], [x, WIRE - .16, .72]], .024, { color: '#53575a' });
}
/** What stands on the roof, and the plate below the floor. */
export function onRoof({ O, a, b, nose }) {
  if (nose) O.block('dark', -2.4, 2.72, -.72, 2.4, 2.92, .72, { color: '#5f6468', step: 1, skip: '-y' });
  else pantograph(O);
  for (const x of [-5.2, 5.2]) O.block('dark', x - .9, 2.7, -.55, x + .9, 2.86, .55, { color: '#6d7276', step: 1, skip: '-y' });
  O.sheet('dark', [a, LOW, -waist(LOW)], [b - a, 0, 0], [0, 0, 2 * waist(LOW)], { to: [0, -9, 0], color: '#202326', step: 3 });
}
