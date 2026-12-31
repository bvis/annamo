import { THREE, hash, lerp } from '../../../../src/shared/util.js';
import { V, faces, loft, ring, boxG, ballG, barG, spikeG, lancet, slab } from './kit.js';
import { figure, faceted } from './towers.js';
/* Nave, transept, apse and sacristies: tall pointed windows set deep, pierced gables, and on every buttress a pinnacle with its
   crown of tiles. */
const WALL = '#cdb18c', TRIM = '#e0caa4', FRUIT = ['#b4533a', '#d6ab4e', '#7f9150', '#874058', '#cf8347', '#ece6d8'];

/** A pinnacle: a shaft with four little gables, then a spike or a basket of fruit. */
export function pinnacle(K, x, y, z, h, i, fruit) {
  const s = h / 11;
  K.add('stone', loft([ring(x, y, z, 1.05 * s, 4, Math.PI / 4), ring(x, y + h * .34, z, .85 * s, 4, Math.PI / 4)]), WALL);
  for (let k = 0; k < 4; k++) K.at(x, y + h * .34, z, k * Math.PI / 2, () => {
    K.add('stone', faces([V(-.75 * s, 0, .7 * s), V(.75 * s, 0, .7 * s), V(0, 1.6 * s, .45 * s)]), TRIM);
    K.add('dark', boxG(.34 * s, 1.3 * s, .08, 0, -1.4 * s, .68 * s), '#2b2117', true);
  });
  K.add('stone', loft([ring(x, y + h * .34, z, .7 * s, 8, 0, .7), ring(x, y + h * .78, z, .22 * s, 8, 0, .7)]), TRIM);
  for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, r = (.62 - j * .11) * s; K.add('stone', spikeG(V(x + Math.cos(a) * r, y + h * (.4 + j * .1), z + Math.sin(a) * r), V(Math.cos(a), 1.2, Math.sin(a)), .9 * s, .16 * s), TRIM, true); }
  if (fruit) {
    const cy = y + h * .84;
    for (let k = 0; k < 22; k++) { const a = k * 2.4, t = k / 22, r = 1.1 * s * Math.sin(Math.PI * (t * .8 + .1)); K.add('mosaic', ballG(.4 * s, x + Math.cos(a) * r, cy + t * 1.9 * s, z + Math.sin(a) * r, 6), FRUIT[(i + (k >> 2)) % FRUIT.length]); }
    K.add('mosaic', spikeG(V(x, cy + 1.9 * s, z), V(0, 1, 0), 1.2 * s, .3 * s), '#e3b440');
  } else {
    for (let k = 0; k < 3; k++) K.add('mosaic', ballG((.55 - k * .13) * s, x, y + h * (.8 + k * .08), z, 7, 1, 1.3, 1), k % 2 ? '#f1ece0' : '#d9772f');
  }
}

/** One stretch of wall between two buttresses, built facing its own +z with its middle at x = 0. */
export function bay(K, w, h, i, { low = true, gable = 10, pin = 10 } = {}) {
  const holes = [], glass = [], u = w / 7.6;
  const window = (ww, y0, spring, apex, x) => { holes.push(lancet(ww, y0, spring, apex, x)); glass.push([ww, y0, spring, apex, x]); };
  if (low) window(3.6 * u, 4, h * .36, h * .48, 0);
  for (const s of [-1, 1]) window(2 * u, low ? h * .54 : 2, h * .74, h * .83, s * 1.45 * u);
  const ry = h * .9, rr = Math.min(1.5 * u, h * .07);
  const round = Array.from({ length: 16 }, (_, k) => [Math.cos(k * Math.PI / 8) * rr, ry + Math.sin(k * Math.PI / 8) * rr]);
  holes.push(round);
  K.add('stone', slab([[-w / 2, -.5], [w / 2, -.5], [w / 2, h], [-w / 2, h]], holes, 1.5), WALL);
  K.add('dark', boxG(w, h, .2, 0, h / 2, -1.75), '#2a2118');
  for (const [ww, y0, spring, apex, x] of glass) {
    K.add('glass', new THREE.ShapeGeometry(new THREE.Shape(lancet(ww, y0, spring, apex, x).map(p => new THREE.Vector2(...p)))).translate(0, 0, -1.1), '#b9c4c9');
    // mullion, transoms and a ring in the head
    K.add('stone', boxG(.2 * u, spring - y0, .35, x, (y0 + spring) / 2, -.85), TRIM);
    for (let y = y0 + 3; y < spring; y += 3) K.add('stone', boxG(ww, .16, .3, x, y, -.9), TRIM, true);
    K.add('stone', new THREE.TorusGeometry(ww * .24, .13, 4, 12).translate(x, spring, -.85), TRIM, true);
    // the hood over it, stepped out from the wall
    const o = lancet(ww + .7 * u, spring, spring, apex + .7, x).slice(2);
    for (let k = 0; k + 1 < o.length; k++) K.add('stone', barG(V(o[k][0], o[k][1], .1), V(o[k + 1][0], o[k + 1][1], .1), .26 * u, .26 * u, 5), TRIM);
    K.add('stone', boxG(ww + .8, .45, .7, x, y0 - .2, 0), TRIM);
  }
  K.add('glass', new THREE.CircleGeometry(rr, 16).translate(0, ry, -1.1), '#e8d2b0');
  K.add('stone', new THREE.TorusGeometry(rr, .28 * u, 5, 20).translate(0, ry, .08), TRIM);
  for (let k = 0; k < 8; k++) K.add('stone', barG(V(0, ry, -.8), V(Math.cos(k * .785) * rr, ry + Math.sin(k * .785) * rr, -.8), .09), TRIM, true);
  // string courses
  for (const y of [1.2, h * .51, h - .2]) K.add('stone', boxG(w, .45, .8, 0, y, -.1), TRIM);
  for (let x = -w / 2 + .7; x < w / 2; x += 1.1) K.add('stone', spikeG(V(x, h - .4, .2), V(0, -1, .1), .9, .22), TRIM, true);
  // the gable, pierced by triangles
  if (gable) {
    const top = h + gable, tri = (x, y, r, up) => up ? [[x - r, y - r * .7], [x + r, y - r * .7], [x, y + r]] : [[x - r, y + r * .7], [x, y - r], [x + r, y + r * .7]];
    const cuts = [tri(0, h + gable * .5, gable * .11, false), tri(-1.6 * u, h + gable * .2, gable * .11, true), tri(1.6 * u, h + gable * .2, gable * .11, true), tri(0, h + gable * .24, gable * .08, false)];
    K.add('stone', slab([[-w / 2 + .3, h], [w / 2 - .3, h], [0, top]], cuts, .8).translate(0, 0, .15), TRIM);
    K.add('dark', faces([V(-w / 2 + .6, h, -.7), V(w / 2 - .6, h, -.7), V(0, top - .6, -.7)]), '#2a2118');
    for (const s of [-1, 1]) {
      K.add('stone', barG(V(s * (w / 2 - .3), h, .35), V(0, top, .35), .3, .3, 4), WALL);
      for (let t = .2; t < .9; t += .17) K.add('stone', spikeG(V(s * (w / 2 - .3) * (1 - t), h + gable * t, .2), V(s * .8, 1, 0), 1, .24), TRIM, true);
    }
    K.add('mosaic', ballG(.55, 0, top + .4, 0, 7), FRUIT[i % 6]); K.add('mosaic', boxG(.24, 2.2, .24, 0, top + 1.9, 0), '#e3b440'); K.add('mosaic', boxG(1.3, .24, .24, 0, top + 2.3, 0), '#e3b440');
    // a gargoyle at its foot
    K.add('rock', barG(V(-w / 2, h - .9, .2), V(-w / 2, h - 1.5, 2.4), .42, .16), '#a98f6d');
    K.add('rock', ballG(.34, -w / 2, h - 1.45, 2.5, 6, 1, .8, 1.3), '#a98f6d', true);
  }
  // the buttress at its left, with its pinnacle
  if (pin) {
    K.add('stone', loft([[0, 1.15, 1.3], [h * .5, 1, 1], [h * .5, .9, .75], [h + .5, .75, .5]].map(([y, a, d]) => [V(-w / 2 - a * .7, y, -.8), V(-w / 2 - a * .5, y, d), V(-w / 2, y, d + .45), V(-w / 2 + a * .5, y, d), V(-w / 2 + a * .7, y, -.8)].reverse())), WALL);
    for (const y of [h * .5, h - 3]) K.add('stone', new THREE.ConeGeometry(.95, 2.2, 4).rotateY(Math.PI / 4).translate(-w / 2, y + 1, 1.1), TRIM);
    if (i % 2) figure(K, -w / 2, h * .57, 1.6, 2.8, TRIM, 0);
    pinnacle(K, -w / 2, h + .5, .2, pin, i, true);
  }
}

/** A run of bays from a to b (x, z), facing to the right of that way. */
export function wall(K, a, b, h, each, opts, seed = 0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / each)), yaw = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; K.at(a[0] + dx * t, opts.y ?? 0, a[1] + dz * t, yaw, () => bay(K, l / n, h, seed + i, opts)); }
}

export function body(K) {
  // behind the two porches, so that no eye slips in past their stone
  K.add('stone', boxG(41, 34, .6, 0, 17, -30.5), WALL); K.add('stone', boxG(34, 26, .6, 0, 13, 32), WALL);
  for (const x of [-20.5, 20.5]) K.add('stone', boxG(.6, 30, 9, x, 15, -34.6), WALL);
  for (const x of [-17, 17]) K.add('stone', boxG(.6, 24, 9, x, 12, 35.5), WALL);
  // aisles, then the clerestory set back above their roofs
  wall(K, [15, 22], [56, 22], 30, 6.8, { gable: 10, pin: 13 });
  wall(K, [56, -22], [15, -22], 30, 6.8, { gable: 10, pin: 13 }, 3);
  wall(K, [15, 9], [56, 9], 10, 6.8, { y: 37, low: false, gable: 6, pin: 8 }, 1);
  wall(K, [56, -9], [15, -9], 10, 6.8, { y: 37, low: false, gable: 6, pin: 8 }, 4);
  const roof = (z0, y0, z1, y1, x0, x1, color) => { const q = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z1), V(x0, y1, z1)], P = z0 > z1 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]; K.add('stone', faces(P), color); };
  for (const s of [-1, 1]) { roof(s * 21, 30, s * 8.5, 37.5, 15, 56, '#a98f6e'); roof(s * 9, 47, 0, 54, 15, 56, '#b59c7a'); }
  for (let x = 19; x < 56; x += 6.8) {
    // lanterns along the ridge, with their tiled points
    K.add('stone', loft([ring(x, 52, 0, 2.2, 6), ring(x, 56, 0, 1.6, 6), ring(x, 62, 0, .35, 6)]), TRIM);
    for (let k = 0; k < 6; k++) K.add('dark', boxG(.5, 1.6, .12).translate(0, 0, 1.75).rotateY(k * Math.PI / 3 + Math.PI / 6).translate(x, 54, 0), '#2a2118');
    K.add('mosaic', ballG(.75, x, 62.6, 0, 8), '#e3b440'); K.add('white', boxG(.25, 2.4, .25, x, 64, 0), '#f4f0e6'); K.add('white', boxG(1.3, .25, .25, x, 64.4, 0), '#f4f0e6');
    for (const s of [-1, 1]) K.add('mosaic', spikeG(V(x + 3.4, 33.5, s * 15), V(0, 1, 0), 9, 1.4, 5), '#c9b08a');
  }
  // the end of the nave, where the Glory front is still to come: its doors and the feet of its columns
  wall(K, [56, 22], [56, -22], 30, 8.8, { gable: 9, pin: 12 }, 2);
  wall(K, [56, 9], [56, -9], 17, 6, { y: 30, low: false, gable: 8, pin: 9 }, 5);
  for (let k = -3; k <= 3; k++) {
    const z = k * 5.4, h = 17 - Math.abs(k) * 2.2;
    K.add('stone', loft([[0, 1.5], [h * .15, 1], [h * .7, .85], [h, 1.2]].map(([y, r]) => ring(60.5 - y * .1, y, z, r, 10, 0, .85))), '#d8c6a4');
    K.add('stone', new THREE.DodecahedronGeometry(1.2).translate(60.5 - h * .1, h + .8, z), '#d8c6a4');
  }
  // the crossing and the arms of the cross, seen beside the towers
  for (const s of [-1, 1]) {
    wall(K, s > 0 ? [-17, 21] : [15, -21], s > 0 ? [-9, 21] : [8, -21], 30, 7, { gable: 10, pin: 12 }, 6);
    wall(K, s > 0 ? [-11, 21] : [-11, -31], s > 0 ? [-11, 31] : [-11, -21], 44, 10, { gable: 9, pin: 11 }, 7);
    wall(K, s > 0 ? [15, 31] : [15, -21], s > 0 ? [15, 21] : [15, -31], 44, 10, { gable: 9, pin: 11 }, 8);
  }
  K.add('stone', boxG(24, 1, 62, 2, 44.5, 1), '#b59c7a');
  for (const [x, z] of [[-11, -9], [-11, 9], [15, -9], [15, 9]]) pinnacle(K, x, 44, z, 14, x + z, false);
  // the apse: seven chapels in a half round, and a second ring above
  const C = -17;
  const round = (r, y, h, n, opts, seed) => { for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * Math.PI, b = a + Math.PI / n; wall(K, [C + Math.cos(b) * r, Math.sin(b) * r], [C + Math.cos(a) * r, Math.sin(a) * r], h, 30, { ...opts, y }, seed + i); } };
  round(21, 0, 28, 7, { gable: 11, pin: 15 }, 0);
  round(13, 30, 17, 7, { low: false, gable: 8, pin: 10 }, 3);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + i / 7 * Math.PI, b = Math.PI / 2 + (i + 1) / 7 * Math.PI, P = (t, r, y) => V(C + Math.cos(t) * r, y, Math.sin(t) * r);
    K.add('stone', faces([P(a, 20, 28), P(a, 13, 33), P(b, 20, 28), P(a, 13, 33), P(b, 13, 33), P(b, 20, 28)]), '#a98f6e');
    K.add('stone', faces([P(a, 12, 47), P(a, 0, 58), P(b, 12, 47)]), '#b59c7a');
    const m = (a + b) / 2; pinnacle(K, C + Math.cos(m) * 9, 48, Math.sin(m) * 9, 13, i, false);
  }
  K.add('stone', loft([ring(C, 56, 0, 2.5, 8), ring(C, 70, 0, .3, 8)]), TRIM); K.add('white', boxG(.4, 4, .4, C, 72, 0), '#f4f0e6'); K.add('white', boxG(2.2, .4, .4, C, 72.6, 0), '#f4f0e6');
  // the two sacristies, little towers of their own
  for (const z of [-27, 27]) {
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, b = a + Math.PI / 4; wall(K, [-40 + Math.cos(b) * 10.4, z + Math.sin(b) * 10.4], [-40 + Math.cos(a) * 10.4, z + Math.sin(a) * 10.4], 15, 20, { low: false, gable: 6.5, pin: 6 }, k); }
    faceted(K, { x: -40, z, y0: 14.5, y1: 36, r0: 9.8, r1: 2, points: 8, tone: '#cbb08a', row: 3.2, pow: 1.7 });
    pinnacle(K, -40, 36, z, 10, 1, true);
  }
}
