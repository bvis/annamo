import { THREE, box, rod, tint, hash, drum, flat } from '../../../src/landmarks/kit.js';
import { XEMENEIES } from './skylinePlan.js';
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
