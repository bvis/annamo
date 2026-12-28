import { Sheet, THREE, box, rod, tint, hash, drum, flat } from '../../../src/landmarks/kit.js';
import { once, walls } from '../../../src/landmarks/shapes.js';
import { TURBINES, XEMENEIES } from './skylinePlan.js';
/* The three chimneys of Sant Adrià: on each an oval boiler house split by a passage that is open to the sea, and the shaft on top.
   Places and outlines from the Catastro, heights from the laser survey: 95 m to the roof, 176 the concrete, 200 the steel, all above the sea. The rest by eye. */
const YAW = .75, A = 14.6, B = 19.7, GAP = 8.8, ROOF = 90, HIGH = 171, TOP = 195; // x runs along the turbine hall, z to the sea
const CONCRETE = new THREE.Color('#c3b8a4'), DIRT = '#77675a', RUST = '#6e4236', DARK = '#2a2724', STEEL = '#a9adad';
const grey = (i, j, k) => '#' + CONCRETE.clone().multiplyScalar(.9 + .14 * hash(i, j, k)).getHexString();
export function chimney(w, n) {
  const F = { x: XEMENEIES[n][0], z: XEMENEIES[n][1], yaw: YAW }, P = [], N = 18, H = 9, from = Math.asin(GAP / B), slab = (x, z0, z1, y0, y1, c) => P.push(box(x * 2, y1 - y0, z1 - z0, 0, (y0 + y1) / 2, (z0 + z1) / 2, c));
  for (const s of [-1, 1]) {
    const ring = Array.from({ length: N + 1 }, (_, i) => { const t = from + (Math.PI - 2 * from) * i / N; return [A * Math.cos(t) * s, B * Math.sin(t) * s]; });
    for (let i = 0; i < N; i++) for (let j = 0; j < H; j++) {
      const [a, b] = [ring[i + 1], ring[i]], y = j ? ROOF * j / H : -6, Y = ROOF * (j + 1) / H, nx = (a[0] + b[0]) / A ** 2, nz = (a[1] + b[1]) / B ** 2, l = Math.hypot(nx, nz);
      P.push(flat([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]]], [nx / l, 0, nz / l], grey(i, j, n * 2 + (s > 0))));
    }
    P.push(flat(ring.map(([x, z]) => [x, ROOF, z]).reverse(), [0, 1, 0], '#b3a893'));
    const e = Math.abs(ring[0][0]); P.push(flat([[-e * s, -6, GAP * s], [e * s, -6, GAP * s], [e * s, ROOF, GAP * s], [-e * s, ROOF, GAP * s]].reverse(), [0, 0, -s], DIRT));
    for (const y of [9, 13.5, 27, 39, 49]) slab(10, ...(s > 0 ? [5.6, GAP] : [-GAP, -5.6]), y, y + .8, RUST);
    // the box that sticks out at either end, a frame round an opening, on a tapering beam
    const X = s * 13.4, part = (z0, z1, y0, y1, c = '#c0b5a0') => P.push(box(8, y1 - y0, z1 - z0, X, (y0 + y1) / 2, (z0 + z1) / 2, c));
    part(-9, 9, 61, 67); part(-9, 9, 80, 85); part(-9, -6.4, 67, 80); part(6.4, 9, 67, 80); P.push(box(5, 13, 12.8, s * 12, 73.5, 0, DARK), box(5, 4, 7, s * 12.4, 59, 0, DIRT));
  }
  slab(11.5, -GAP, GAP, 65, ROOF, '#b9ae99'); slab(9, -GAP, GAP, 59, 65, RUST); slab(8, -GAP, GAP, 53, 59, DARK); slab(9.4, -GAP, GAP, 49.5, 53, RUST);
  const shaft = [[7.15, ROOF], [6.7, 95], [6.35, 102], [5.9, 115], [5.3, 135], [4.7, 153], [4.15, HIGH]];
  for (let i = 1; i < shaft.length; i++) { const [[r, y], [R, Y]] = [shaft[i - 1], shaft[i]]; P.push(drum(r, R, Y - y, 0, y, 0, grey(i, 5, n), 28)); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.push(box(1, 2.4, .3, 0, 0, 0, DARK).rotateY(a).translate(Math.sin(a) * 4.32, HIGH - 6, Math.cos(a) * 4.32)); }
  P.push(drum(2.1, 2.1, TOP - HIGH - 3.4, 0, HIGH, 0, STEEL, 18));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) P.push(tint(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 3, 1, false, i * Math.PI / 4, Math.PI / 4).translate(0, TOP - 3 + k * 1.2, 0), (i + k) % 2 ? '#b5443a' : '#ece9e2'));
  for (let i = 0; i < 24; i++) { const p = k => [A * .97 * Math.cos(k * Math.PI / 12), ROOF + 1, B * .97 * Math.sin(k * Math.PI / 12)]; P.push(rod(p(i), p(i + 1), .06, STEEL, .06, 4)); }
  w.put(F, P);
}

/** One bay of the turbine hall: stained concrete between piers, two bands of window behind grids, a boarded door. */
const bay = once(() => {
  const W = 15.5, s = new Sheet(W, 35.3, 34), g = s.g; s.r(0, 0, W, 35.3, '#b3a995');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) s.r(i * 3.1, j * 2.95, 3.06, 2.9, `rgba(${hash(i, j, 4) < .5 ? '70,58,46' : '235,225,205'},${.03 + .08 * hash(i, j, 7)})`);
  for (const [y, h] of [[8.5, 8.2], [21.5, 7.4]]) {
    s.r(1.7, y - .5, W - 3.4, h + 1, '#8f8573').r(2, y, W - 4, h, '#2b2c2b');
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) if (hash(i, j, y) < .4) s.r(2 + i * .958, y + j * h / 6, .9, h / 6 - .06, hash(i, j, 9) < .5 ? '#4d5a58' : '#6f7872');
    for (let i = 0; i <= 12; i++) s.r(1.96 + i * .958, y, .09, h, '#a59b87'); for (let j = 0; j <= 6; j++) s.r(2, y + j * h / 6 - .04, W - 4, .09, '#a59b87');
  }
  s.r(5.4, 0, 4.7, 5.6, '#5d5148').r(5.7, 0, 4.1, 5.3, '#6e4a38'); for (let i = 1; i < 6; i++) s.r(5.7 + i * .68, 0, .06, 5.3, '#4a3227');
  for (const [x, l] of [[2.6, 7], [6.9, 11], [11.8, 6], [13.6, 9]]) { const q = g.createLinearGradient(0, 35, 0, 35 - l); q.addColorStop(0, 'rgba(50,40,32,.4)'); q.addColorStop(1, 'rgba(50,40,32,0)'); s.r(x, 35 - l, 1.1, l, q); }
  s.r(0, 0, 1, 35.3, '#a1978362').r(W - .06, 0, .06, 35.3, '#6b6153').r(0, 33.9, W, 1.4, '#9d937f').r(0, 33.8, W, .16, 'rgba(40,30,20,.5)').r(0, 18.6, W, 1, '#a89e8a').r(0, 18.45, W, .16, 'rgba(40,30,20,.45)');
  return s;
});
export function turbines(w) { walls(w, TURBINES, bay(), 0, 35.3); w.cap(TURBINES, 34.6, '#8f8879'); w.block(TURBINES, -6, .02, '#8f8573'); }
