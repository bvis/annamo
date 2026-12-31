import { THREE, hash, lerp, clamp } from '../../../../src/shared/util.js';
import { V, faces, loft, ring, boxG, ballG, barG, spikeG, lancet, slab } from './kit.js';
import { figure } from './towers.js';
/* The front of the Nativity, against -z: three porches under gables that drip with stone, full of figures, palms and leaves. It is
   built looking to +z and turned round. */
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
/* The porches: middle, half width, height of the gable, and the pointed door under it. */
const PORCH = [
  { x: 0, w: 10, h: 51, door: { w: 7.4, spring: 11, apex: 21 }, niche: { y: 34.5, w: 4.6, h: 9 } },
  { x: -13.6, w: 8, h: 37, door: { w: 5, spring: 8, apex: 15 }, niche: { y: 22, w: 3.4, h: 6 } },
  { x: 13.6, w: 8, h: 37, door: { w: 5, spring: 8, apex: 15 }, niche: { y: 22, w: 3.4, h: 6 } },
];
const edge = (p, y) => p.w * Math.max(0, 1 - (Math.max(0, y) / p.h) ** 1.35) ** .8;
/** How far inside an opening (positive) or outside it (negative), roughly in meters. */
const arch = (x, y, w, y0, spring, apex) => {
  if (y < y0) return -1;
  const half = y <= spring ? w / 2 : y >= apex ? -(y - apex) : w / 2 * Math.sqrt(Math.max(0, 1 - ((y - spring) / (apex - spring)) ** 2));
  return half - Math.abs(x);
};
/** How far the stone stands out from the wall at (x, y), and how deep in shadow it lies; null where there is none. */
function relief(x, y) {
  let best = null;
  for (const p of PORCH) {
    const dx = x - p.x, inside = edge(p, y) - Math.abs(dx);
    if (inside < -.2 || y > p.h) continue;
    const door = arch(dx, y, p.door.w, 0, p.door.spring, p.door.apex), niche = arch(dx, y, p.niche.w, p.niche.y, p.niche.y + p.niche.h * .5, p.niche.y + p.niche.h);
    let d = 1.7 + 2.1 * Math.exp(-(((inside - .7) / .75) ** 2)), shade = 0;
    // orders of arches round the door
    if (door < 0 && door > -2.6) d += .55 * Math.abs(Math.sin(door * 2.6)) + .5 * (1 + door / 2.6);
    if (door > 0) { d = .25; shade = .55; }
    if (niche > -.9 && niche < 0) d += 1.1 * (1 + niche / .9);
    if (niche > 0) { d = .3; shade = .6; }
    // ledges where the groups stand
    for (const ly of [p.door.apex + 1.5, p.niche.y - .4]) if (Math.abs(y - ly) < .5) d += 1.1;
    const lumps = door > 0 || niche > 0 ? .25 : 1;
    d += lumps * (1.5 * (noise(x * 1.25, y * .5) - .45) + .8 * (noise(x * 2.6 + 9, y * 1.7) - .5) + .35 * (noise(x * 6, y * 5) - .5));
    d *= smooth((inside + .2) / .6);
    if (!best || d > best[0]) best = [d, shade];
  }
  if (y < 6 && Math.abs(x) < 21 && (!best || best[0] < 1) && !PORCH.some(p => arch(x - p.x, y, p.door.w, 0, p.door.spring, p.door.apex) > 0)) best = [1 + .5 * noise(x * 2, y * 2), 0];
  return best;
}

export function nativity(K, z0) {
  K.at(0, 0, z0, Math.PI, () => {
    // the living rock
    const step = .34, nx = Math.round(46 / step), ny = Math.round(52 / step), G = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = -23 + i * step + (hash(i, j) - .5) * step * .5, y = j * step + (hash(j, i) - .5) * step * .5, r = relief(x, y); G.push(r && [V(x, Math.max(0, y), r[0]), r[1], x, y]); }
    const tones = ['#c2a983', '#b89d78', '#cab390', '#ad9373'].map(c => new THREE.Color(c)), parts = [[], [], [], [], [], []];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [G[j * (nx + 1) + i], G[j * (nx + 1) + i + 1], G[(j + 1) * (nx + 1) + i + 1], G[(j + 1) * (nx + 1) + i]];
      if (q.some(v => !v)) continue;
      const shade = (q[0][1] + q[2][1]) / 2, deep = q[0][0].z + q[2][0].z;
      const k = shade > .2 ? 4 : deep < 2.4 ? 5 : Math.floor(noise(q[0][2] * .35, q[0][3] * .2) * 4);
      parts[k].push(q[0][0], q[1][0], q[2][0], q[0][0], q[2][0], q[3][0]);
    }
    parts.forEach((l, k) => { if (l.length) K.add('rock', faces(l), k === 4 ? '#5a4833' : k === 5 ? '#988060' : tones[k]); });
    // the stone that hangs from the gables, and the leaves that climb them
    for (const [n, p] of PORCH.entries()) {
      for (let y = 4; y < p.h - 1; y += .9) for (const s of [-1, 1]) {
        const w = edge(p, y), x = p.x + s * w, d = 2.6 + hash(y * 10, s, n);
        K.add('rock', spikeG(V(x - s * .55, y + .3, d + .5), V(s * .05, -1, .1), 1.1 + hash(y, n) * 2, .34, 5), '#bfa884');
        K.add('rock', spikeG(V(x, y, d - .4), V(s, .9, .35), .8 + hash(n, y) * .7, .28), '#c7b08c', true);
        K.add('rock', ballG(.36, x - s * .2, y + .45, d, 6, 1, .8, 1), '#ad946f', true);
      }
      // the door: glass and tracery behind the column that splits it
      const { w, spring, apex } = p.door;
      K.add('glass', new THREE.ShapeGeometry(new THREE.Shape(lancet(w + .2, 6, spring, apex, p.x).map(q => new THREE.Vector2(...q)))).translate(0, 0, .5), '#cfd8dc');
      K.add('dark', boxG(w - .2, 6, .3, p.x, 3, .45), '#33251a');
      for (const o of [-w / 4, 0, w / 4]) K.add('rock', boxG(o ? .16 : .34, apex - 6 - Math.abs(o) * 1.4, .3, p.x + o, 6 + (apex - 6 - Math.abs(o) * 1.4) / 2, .75), '#b69c78');
      for (const [ox, oy, r] of [[0, spring + 3, w * .17], [-w * .25, spring - .6, w * .13], [w * .25, spring - .6, w * .13]]) {
        K.add('rock', new THREE.TorusGeometry(r, .17, 5, 16).translate(p.x + ox, oy, .8), '#c0a783');
        for (let k = 0; k < 6; k++) K.add('rock', new THREE.TorusGeometry(r * .3, .08, 4, 8).translate(p.x + ox + Math.cos(k * 1.047) * r * .62, oy + Math.sin(k * 1.047) * r * .62, .8), '#c0a783', true);
      }
      K.add('rock', boxG(w + 1.4, .7, 1.6, p.x, 6, 1.6), '#b69c78');
      for (let k = -2; k <= 2; k++) K.add('rock', ballG(.45, p.x + k * w / 4.6, 6.5, 2.1, 7, 1, .7, 1), '#c2ab87', true);
      // figures: a group over the door and one in the niche, the holy family at its middle
      const group = (y, d, list) => { for (const [ox, h, o = {}] of list) figure(K, p.x + ox, y + .3, d, h, '#cdb894', ox > .2 ? -.5 : ox < -.2 ? .5 : 0, o); K.add('rock', ballG(1, p.x, y, d - .2, 9, w * .42, .55, .9), '#b39975'); };
      group(p.door.apex + 1.7, 3.1, [[-1.5, 2.6], [0, 3.4], [1.5, 2.8]]);
      group(p.niche.y, 1.5, n ? [[-.8, 2.4], [.8, 2.9]] : [[-1.3, 3.2], [0, 3.9], [1.3, 3, { wings: true }]]);
      group(6.3, 2.2, [[-w * .34, 2.7], [-w * .14, 2.2], [w * .14, 2.9], [w * .34, 2.5]]);
    }
    // palm trunks between the porches, on a tortoise each, and the angels with trumpets
    for (const x of [-7.6, 7.6]) {
      K.add('rock', ballG(1.5, x, 1, 4.6, 10, 1, .6, 1.2), '#8d7a5e'); K.add('rock', ballG(.45, x, 1.1, 6.6, 7), '#8d7a5e');
      K.add('rock', loft(Array.from({ length: 25 }, (_, j) => ring(x, 1.6 + j * .85, 4.6, .7 - j * .008 + (j % 2) * .12, 12, j * .21, .8)), { cap: true }), '#b8a07c');
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, o = V(x, 22.4, 4.6), m = V(x + Math.cos(a) * 1.6, 23.8, 4.6 + Math.sin(a) * 1.6), t = V(x + Math.cos(a) * 3, 22.4, 4.6 + Math.sin(a) * 3), s = V(-Math.sin(a) * .45, 0, Math.cos(a) * .45); const l = m.clone().sub(s), r = m.clone().add(s); K.add('rock', faces([o, l, r, o, r, l, l, t, r, l, r, t]), '#c2ab87'); }
      for (const [y, h] of [[24, 3.6], [17, 3]]) figure(K, x + (y > 20 ? 0 : Math.sign(x) * 1.6), y, 4.8, h, '#d3bf9b', 0, { wings: y > 20, horn: -Math.sign(x) * (y > 20 ? 1 : .7) });
    }
    // a star over the middle porch, and above its gable the cypress with its doves
    const sy = 29.5; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + .12; K.add('gold', spikeG(V(0, sy, 3.6), V(Math.cos(a), Math.sin(a), .1), k % 2 ? 1.4 : 2.4, .3), '#cfae6a'); }
    const tree = Array.from({ length: 22 }, (_, j) => { const t = j / 21; return ring(0, 49 + t * 15, 2.2, (2.9 * (1 - t) ** .75 + .12) * (j % 2 ? 1 : .8), 18, j * .4, .82, .7); });
    K.add('mosaic', loft(tree), '#4f7a45');
    for (let k = 0; k < 40; k++) { const t = hash(k, 2) * .85, a = k * 2.4, r = 2.8 * (1 - t) ** .75, p = V(Math.cos(a) * r, 49.5 + t * 14.5, 2.2 + Math.sin(a) * r * .7); K.add('white', ballG(.27, p.x, p.y, p.z, 6, 1.5, .8, 1), '#f7f5ee', true); K.add('white', faces([V(p.x, p.y, p.z), V(p.x + .7, p.y + .35, p.z), V(p.x - .3, p.y + .45, p.z), V(p.x, p.y, p.z), V(p.x - .3, p.y + .45, p.z), V(p.x + .7, p.y + .35, p.z)]), '#f7f5ee', true); }
    K.add('mosaic', boxG(.6, 3.4, .6, 0, 65.4, 2.2), '#b9402c'); K.add('mosaic', boxG(2.6, .6, .6, 0, 66.1, 2.2), '#b9402c');
    for (const p of PORCH.slice(1)) { K.add('rock', loft([ring(p.x, p.h - 2, 2.4, 1, 8, 0, .7), ring(p.x, p.h + 3, 2.2, .3, 8, 0, .7)]), '#bfa884'); K.add('mosaic', boxG(.3, 2, .3, p.x, p.h + 4, 2.2), '#d9c08a'); K.add('mosaic', boxG(1.4, .3, .3, p.x, p.h + 4.3, 2.2), '#d9c08a'); }
  });
}

