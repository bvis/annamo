import { THREE, hash, lerp } from '../../../../src/shared/util.js';
import { V, faces, loft, ring, boxG, ballG, barG, spikeG, lettering } from './kit.js';
/* The eighteen towers' kinds: round bell towers with stone slats and tiled tips, and the faceted towers in the middle that are
   pierced by triangles. */
const TILE = ['#e8b93c', '#b9402c', '#f1ece0', '#d9772f'];

/** A bell tower at (x, z), `h` high, facing `face` (+1: towards z, -1: against it). */
export function bellTower(K, { x, z, h, tone, face, name }) {
  const y1 = 45, y2 = h - 19, R = 3.75, N = 12, turn = Math.PI / N;
  const rad = y => y < y1 ? lerp(4, R, y / y1) : R - (R - 1.7) * ((y - y1) / (y2 - y1)) ** 1.6;
  const around = (a, r, y) => V(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
  // the drum below, with tall narrow windows between flat buttresses
  K.add('stone', loft([0, 15, 30, y1].map(y => ring(x, y, z, rad(y) - .25, 24)), { cap: false }), tone);
  for (let i = 0; i < N; i++) {
    const a = turn + i / N * Math.PI * 2, b = a + Math.PI / N, yaw = Math.PI / 2 - b;
    K.add('stone', barG(around(a, rad(0) - .05, 0), around(a, rad(y1) - .05, y1), .42, .36, 5), tone);
    for (let y = 9 + (i % 2) * 2.5; y < y1 - 5; y += 9) K.at(...around(b, rad(y) - .28, y).toArray(), yaw, () => {
      K.add('dark', boxG(.62, 4.2, .16), '#1c150f');
      for (const s of [-1, 1]) K.add('stone', boxG(.16, 4.4, .42, s * .42, 0, .05), tone);
      K.add('stone', new THREE.ConeGeometry(.66, 1.1, 4).rotateY(Math.PI / 4).scale(1, 1, .45).translate(0, 2.7, .1), tone);
      K.add('stone', boxG(1.15, .28, .6, 0, -2.3, .12), tone);
    });
  }
  // above, ribs with slats of stone between them, open to the bells
  const ys = Array.from({ length: 12 }, (_, i) => lerp(y1, y2, i / 11));
  K.add('dark', loft(ys.map(y => ring(x, y, z, rad(y) - .85, 12, turn)), { cap: false }), '#2a2018');
  for (let i = 0; i < N; i++) {
    const a = turn + i / N * Math.PI * 2;
    K.add('stone', loft(ys.map(y => { const r = rad(y), w = .34 * (.45 + .55 * r / R) / r; return [around(a - w, r - .9, y), around(a, r + .12, y), around(a + w, r - .9, y)]; }), { cap: true }), tone);
  }
  for (let y = y1 + 1.2; y < y2 - .4; y += 1.25) for (let i = 0; i < N; i++) {
    const b = turn + (i + .5) / N * Math.PI * 2, r = rad(y), w = 2 * r * Math.sin(Math.PI / N) - .3;
    K.at(...around(b, r - .42, y).toArray(), Math.PI / 2 - b, () => K.add('stone', boxG(w, .2, .85).rotateX(.6), tone));
  }
  // a band of words where the drum ends, and again half way
  for (const [y, word] of [[y1 - .2, 'SANCTUS  SANCTUS  SANCTUS'], [y2 - .4, 'HOSANNA  HOSANNA']]) {
    const art = lettering(word, { back: null, ink: '#a04a24' }), r = rad(y) + .2;
    K.add('stone', loft([ring(x, y - .9, z, r - .1, 24), ring(x, y - .5, z, r + .25, 24)]), tone);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .2; K.sign(art, r * 1.02, .8, x + Math.cos(a) * (r + .1), y, z + Math.sin(a) * (r + .1), Math.PI / 2 - a); }
  }
  // a saint or two on the drum
  for (let k = 0; k < 2; k++) { const y = 33 + k * 8, p = around(face * Math.PI / 2 + (k ? .25 : -.3), rad(y) + .25, y); figure(K, p.x, y, p.z, 2.6, tone, face > 0 ? 0 : Math.PI); K.add('stone', ballG(.75, p.x, y - .4, p.z, 8, 1, .8, 1), tone); }
  // the tip: tiles in facets, words down the sides, a ball of gold, the bishop's ring and cross
  const stem = [[y2, 1.75], [y2 + 3, 1.5], [y2 + 6, 1.15], [h - 9.5, .82], [h - 7, .7]];
  for (let j = 0; j + 1 < stem.length; j++) {
    const [ya, ra] = stem[j], [yb, rb] = stem[j + 1], a = ring(x, ya, z, ra, 16, 0, .78), b = ring(x, yb, z, rb, 16, 0, .78);
    for (let i = 0; i < 16; i++) { const n = (i + 1) % 16; K.add('mosaic', faces([a[i], b[i], a[n]]), j < 1 ? '#cbb796' : TILE[(j + (i >> 1)) % 4]); K.add('mosaic', faces([b[i], b[n], a[n]]), j < 1 ? '#bda683' : TILE[(j + (i >> 1) + 2) % 4]); }
    for (let i = 0; i < 16; i += 2) K.add('mosaic', ballG(.19, a[i].x, ya, a[i].z, 6), '#f4efe2', true);
  }
  const hosanna = lettering('HOSANNA', { w: 96, h: 672, back: null, upright: true }), excelsis = lettering('EXCELSIS', { w: 96, h: 672, back: null, upright: true });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; K.sign(k % 2 ? hosanna : excelsis, .75, 5.6, x + Math.cos(a) * 2.02, y2 + 3.4, z + Math.sin(a) * 2.02, Math.PI / 2 - a); }
  K.add('gold', new THREE.IcosahedronGeometry(1.25, 0).translate(x, h - 6.6, z), '#e0a93a');
  for (let k = 0; k < 4; k++) K.add('dark', ballG(.36, x + Math.cos(k * Math.PI / 2) * 1.02, h - 6.6, z + Math.sin(k * Math.PI / 2) * 1.02, 8), '#2b1c10', true);
  K.add('mosaic', barG(V(x, h - 5.8, z), V(x, h - 3.2, z), .55, .35), '#b9402c');
  const cy = h - 2.2, disc = (r, d, color) => K.add('mosaic', new THREE.CylinderGeometry(r, r, d, 16).rotateX(Math.PI / 2).translate(x, cy, z), color);
  disc(1.55, .5, '#b9402c'); disc(1.0, .72, '#e8b93c'); disc(.42, .9, '#f1ece0');
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.add('gold', barG(V(x, cy, z), V(x + Math.cos(a) * 1.55, cy + Math.sin(a) * 1.55, z), .13), '#f0c34e', true); }
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; K.add('white', ballG(.3, x + Math.cos(a) * 1.85, cy + Math.sin(a) * 1.85, z, 7), '#f6f3ea'); }
  K.add('white', boxG(.26, 1.7, .26, x, cy + 2.6, z), '#f6f3ea'); K.add('white', boxG(1.1, .26, .26, x, cy + 2.9, z), '#f6f3ea');
}

/** A standing figure, `h` high, looking to its own +z after `yaw`. */
export function figure(K, x, y, z, h, color, yaw = 0, { wings = false, horn = 0, angular = false } = {}) {
  K.at(x, y, z, yaw, () => {
    const s = angular ? 4 : 9, prof = [[0, .2], [.3, .16], [.55, .13], [.68, .17], [.76, .11], [.8, .05]];
    K.add('rock', loft(prof.map(([t, r], j) => ring(0, t * h, angular && j % 2 ? .04 * h : 0, r * h, s, angular ? Math.PI / 4 : 0, 1, .7))), color);
    K.add('rock', angular ? new THREE.OctahedronGeometry(h * .11).scale(.85, 1.2, .9).translate(0, h * .9, 0) : ballG(h * .085, 0, h * .89, 0, 9, .9, 1.15, 1), color);
    for (const k of [-1, 1]) {
      const sh = V(k * .14 * h, .72 * h, 0), el = V(k * .24 * h, .55 * h, .08 * h), hand = V(k * .1 * h, horn ? .8 * h : .52 * h, .26 * h);
      K.add('rock', barG(sh, el, .048 * h, .04 * h), color, true); K.add('rock', barG(el, hand, .04 * h, .028 * h), color, true);
      if (wings) K.add('rock', faces([V(k * .08 * h, .7 * h, -.1 * h), V(k * .52 * h, 1.02 * h, -.18 * h), V(k * .3 * h, .34 * h, -.14 * h), V(k * .08 * h, .7 * h, -.1 * h), V(k * .3 * h, .34 * h, -.14 * h), V(k * .52 * h, 1.02 * h, -.18 * h)]), color);
    }
    if (horn) K.add('plain', barG(V(0, .83 * h, .1 * h), V(horn * h * .7, h * 1.02, .55 * h), .02 * h, .045 * h), '#6f9c88');
  });
}

/** The skin of a middle tower: a star in plan, drawn in as it rises, with a triangle let into every panel. */
export function faceted(K, { x, z, y0, y1, r0, r1, points, tone, row = 3.1, pow = 1.9, spikes = true }) {
  const n = points * 2, rows = Math.max(3, Math.round((y1 - y0) / row));
  const R = t => r0 - (r0 - r1) * t ** pow;
  const rings = Array.from({ length: rows + 1 }, (_, j) => ring(x, lerp(y0, y1, j / rows), z, R(j / rows), n, 0, .87));
  const axis = y => V(x, y, z);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = rings[j][i], b = rings[j][k], c = rings[j + 1][k], d = rings[j + 1][i];
    const wide = a.distanceTo(b), shade = hash(i >> 1, j, 5) < .5 ? tone : new THREE.Color(tone).multiplyScalar(.9);
    if (wide < .75) { K.add('stone', faces([a, d, b, d, c, b]), shade); continue; }
    const at = (u, v) => V().lerpVectors(a, b, u).lerp(V().lerpVectors(d, c, u), v);
    const flip = (i + j) % 2, T = flip ? [at(.14, .86), at(.86, .86), at(.5, .1)] : [at(.14, .14), at(.86, .14), at(.5, .9)];
    const inward = axis((a.y + d.y) / 2).sub(at(.5, .5)).setY(0).normalize().multiplyScalar(Math.min(.7, wide * .4)), B = T.map(p => p.clone().add(inward));
    const [p, q, m] = T;
    // the panel round the triangle, its cheeks, and the dark behind
    K.add('stone', faces(flip
      ? [a, m, b, a, p, m, b, m, q, b, q, c, c, q, p, c, p, d, d, p, a]
      : [a, p, b, b, p, q, b, q, c, c, q, m, c, m, d, d, m, p, d, p, a]), shade);
    for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) K.add('stone', faces(flip ? [T[u], B[u], T[v], B[u], B[v], T[v]] : [T[u], T[v], B[u], B[u], T[v], B[v]]), '#8a7457');
    K.add('dark', faces(flip ? [B[0], B[2], B[1]] : [B[0], B[1], B[2]]), '#241b13');
  }
  // the arrises stand out, with teeth on them
  for (let i = 0; i < n; i += 2) for (let j = 0; j < rows; j++) {
    const a = rings[j][i], d = rings[j + 1][i];
    K.add('stone', barG(a, d, .2, .2, 4), tone);
    if (spikes && j % 2) { const out = a.clone().sub(axis(a.y)).normalize().add(V(0, 1.1, 0)); K.add('stone', spikeG(a, out, Math.min(1.6, R(j / rows) * .28), .24), '#e2d2b0'); }
  }
  K.add('stone', loft([rings[rows], ring(x, y1 + .5, z, r1 * .7, n, 0, .87)]), tone);
}

const WHITE = '#f4f2ea';
/** Wings spread upwards from the top of a tower. */
function wings(K, y, span, high) {
  for (const s of [-1, 1]) for (let f = 0; f < 5; f++) {
    const t = f / 4, root = V(s * .5, y + .4 + f * .5, -.2 - f * .06), tip = V(s * (span * (1 - t * .55)), y + high * (.45 + t * .55), -.5);
    const side = V(s * .55, -.55, 0);
    K.add('white', faces([root, tip, root.clone().add(side), root, root.clone().add(side), tip]), WHITE);
  }
}
/** The four who wrote: a man, a lion, an ox and an eagle, each on a golden stone. */
export function evangelist(K, x, y, z, kind) {
  K.add('white', loft([ring(x, y - 3, z, 1.5, 8, 0, .7), ring(x, y, z, .7, 8, 0, .7)]), WHITE);
  K.add('gold', new THREE.DodecahedronGeometry(1.75).translate(x, y + 1.4, z), '#dfa636');
  K.at(x, y + 2.8, z, x < 0 ? -Math.PI / 4 : Math.PI / 4, () => {
    wings(K, .6, 3.6, 6);
    if (kind === 'man') figure(K, 0, 0, 0, 4.6, WHITE);
    else {
      K.add('white', loft([ring(0, 0, 0, 1.15, 6), ring(0, 1.8, .1, 1.25, 6), ring(0, 2.9, .4, .65, 6)]), WHITE);
      const head = kind === 'lion' ? 1.15 : .8;
      K.add('white', new THREE.IcosahedronGeometry(head, kind === 'lion' ? 1 : 0).translate(0, 3.6, .55), WHITE);
      if (kind === 'eagle') K.add('gold', spikeG(V(0, 3.6, 1.1), V(0, -.35, 1), 1.2, .35), '#dfa636');
      else K.add('white', boxG(.75, .65, .8, 0, 3.3, 1.25), WHITE);
      if (kind === 'ox') for (const s of [-1, 1]) K.add('gold', spikeG(V(s * .55, 4.05, .5), V(s, .8, .1), 1.5, .22), '#d9c08a');
    }
  });
}

/** The tower of Jesus Christ ends in a cross of white tile and glass with six arms. */
export function greatCross(K, y0) {
  const y = y0 + 11.2;
  K.add('white', loft([ring(0, y0 - 1, 0, 3.3, 12, 0, .8), ring(0, y0 + 2, 0, 1.6, 12)]), WHITE);
  const arm = (dir, len) => {
    const d = V(...dir), u = Math.abs(d.y) ? V(1, 0, 0) : V(0, 1, 0), w = V().crossVectors(d, u);
    const at = (l, r) => [u.clone().multiplyScalar(r), w.clone().multiplyScalar(r), u.clone().multiplyScalar(-r), w.clone().multiplyScalar(-r)].map(p => p.add(d.clone().multiplyScalar(l)).add(V(0, y, 0)));
    const R = [at(.3, 1.45), at(len * .55, 1.15), at(len - .9, 2.0), at(len, .25)];
    // every face folded down its middle, so that it takes the light in two ways
    const P = [];
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4, a = R[j][i], b = R[j + 1][i], c = R[j][k], e = R[j + 1][k];
      const fold = V().addVectors(a, e).multiplyScalar(.5), axis = d.clone().multiplyScalar(fold.clone().sub(V(0, y, 0)).dot(d)).add(V(0, y, 0));
      fold.sub(axis).multiplyScalar(.82).add(axis);
      for (const [p, q] of [[a, b], [b, e], [e, c], [c, a]]) { const out = V().subVectors(q, p).cross(V().subVectors(fold, p)).dot(V().subVectors(fold, axis)) > 0; P.push(p, out ? q : fold, out ? fold : q); }
    }
    for (const end of [R[R.length - 1]]) { const tip = d.clone().multiplyScalar(len + .5).add(V(0, y, 0)); for (let i = 0; i < 4; i++) { const p = end[i], q = end[(i + 1) % 4], out = V().subVectors(q, p).cross(V().subVectors(tip, p)).dot(d) > 0; P.push(p, out ? q : tip, out ? tip : q); } }
    K.add('white', faces(P), WHITE);
    const g = d.clone().multiplyScalar(len - .75).add(V(0, y, 0));
    for (const s of [u, w, u.clone().negate(), w.clone().negate()]) K.add('glass', boxG(.3, .3, .3).translate(...s.clone().multiplyScalar(1.45).add(g).toArray()), '#dfeaf2');
  };
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) arm(d, 6.75);
  arm([0, 1, 0], 6.2);
  K.add('white', loft([ring(0, y0 + 1.5, 0, 1.6, 4, Math.PI / 4), ring(0, y, 0, 1.3, 4, Math.PI / 4)]), WHITE);
}

