import { inBed } from '../shared/river.js';
import { THREE, lerp } from '../shared/util.js';
import { grassMaterial, grounds, spread } from './groundMaterials.js';
import { SEA } from '../nature/beach.js';
import { H, TILE, drops } from '../shared/land.js';
import { area, within } from '../shared/ring.js';
/* Kerbs of granite round the pavements, and the quay where the land ends. */
const FACES = [0, 1, 2, 0, 2, 3];
/** A stretch along the edge of the square, where the outline is only cut off. */
const cutOff = (a, b) => (a < .06 || a > TILE - .06) && Math.abs(a - b) < .11;
/** A quay stands in the sea; the rim of a pond must not reach into the tunnel under it. */
const foot = y => y > 6 ? y - .8 : -3;

/** The walls of one square that follow outlines, collected into one mesh. */
class Rim {
  P = []; N = []; I = [];
  constructor(t, { from, to, wide, out }) { Object.assign(this, { t, from, to, wide, out }); }
  /** Four corners with one normal, in 127ths. */
  face(a, b, c, d, normal) {
    const k = this.P.length / 3; this.P.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) this.N.push(...normal, 0);
    for (const i of FACES) this.I.push(k + i);
  }
  /** The outer side and the top between two places. X, Z points out of the outline, `ha` and `hb` are the heights of the ground. */
  stretch(a, b, ha, hb, X, Z) {
    const { from, to, wide, out } = this, at = (p, o, y) => [p[0] + X * o, y, p[1] + Z * o];
    this.face(at(a, out, from === null ? foot(ha) : ha + from), at(b, out, from === null ? foot(hb) : hb + from), at(b, out, hb + to), at(a, out, ha + to), [X * 127, 0, Z * 127]);
    this.face(at(a, out, ha + to), at(b, out, hb + to), at(b, -wide, hb + to), at(a, -wide, ha + to), [0, 127, 0]);
  }
  finish(material) {
    if (!this.I.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.N), 4, true)); g.setIndex(this.I);
    spread(this.t, g, material);
  }
}

/** Calls f(x0, z0, x1, z1, X, Z, length) for each side of the outlines; X, Z points out of them. */
function sides(outlines, f) {
  for (const rings of outlines) for (const r of rings) {
    const n = r.length / 2, way = (r === rings[0] ? 1 : -1) * Math.sign(area(r));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x0 = r[i * 2], z0 = r[i * 2 + 1], x1 = r[j * 2], z1 = r[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0);
      if (l < .05 || cutOff(x0, x1) || cutOff(z0, z1)) continue;
      f(x0, z0, x1, z1, (z1 - z0) / l * way, -(x1 - x0) / l * way, l);
    }
  }
}
/** Builds one side in parts that follow the folds of the ground. `under` leaves out a part by the heights of its ends. */
function follow(rim, x0, z0, x1, z1, X, Z, l, T, under) {
  const { ox, oz } = rim.t;
  for (let k = 0; k + 1 < T.length; k++) {
    const a = [lerp(x0, x1, T[k]), lerp(z0, z1, T[k])], b = [lerp(x0, x1, T[k + 1]), lerp(z0, z1, T[k + 1])], ha = H(a[0] + ox, a[1] + oz), hb = H(b[0] + ox, b[1] + oz);
    if (Math.abs(ha - hb) > .8 && (T[k + 1] - T[k]) * l < .05) continue; // over the wall by the sea
    if (!under?.(ha, hb)) rim.stretch(a, b, ha, hb, X, Z);
  }
}

/** Round the pavements. `edges` and `gutters` learn where each kerb runs. */
export function layKerbs(t, edges, gutters) {
  const rim = new Rim(t, { from: 0, to: .15, wide: .28, out: .03 });
  sides(t.W.raised, (x0, z0, x1, z1, X, Z, l) => {
    const T = drops(x0, z0, x1, z1, t.ox, t.oz);
    edges.kerb(x0, z0, x1, z1, X, Z, l, T); gutters.add(x0, z0, x1, z1, X, Z, l);
    follow(rim, x0, z0, x1, z1, X, Z, l, T);
  });
  rim.finish(grounds().kerb);
}
/** Where grass comes down to the water there is a bank in place of a wall: from the edge out to under the water, with its corners closed. */
function bank(t) {
  const { ox, oz, W } = t, P = [], N = [], I = [], done = new Set(), lawns = W.green.filter(([c]) => c !== 'beach' && c !== 'pitch').map(([, p]) => p);
  if (lawns.length) for (const rings of W.floor) for (const r of rings) {
    const n = r.length / 2, way = (r === rings[0] ? 1 : -1) * Math.sign(area(r)), at = i => [r[(i + n) % n * 2], r[(i + n) % n * 2 + 1]];
    const out = i => { const [a, b] = [at(i), at(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < .05 || cutOff(a[0], b[0]) || cutOff(a[1], b[1]) ? null : [(b[1] - a[1]) / l * way, -(b[0] - a[0]) / l * way]; };
    const corner = (p, q) => { if (!p || !q) return p ?? q; const d = Math.max(.35, 1 + p[0] * q[0] + p[1] * q[1]); return [(p[0] + q[0]) / d, (p[1] + q[1]) / d]; }; // as far out as both sides reach
    for (let i = 0; i < n; i++) {
      const o = out(i); if (!o) continue;
      const a = at(i), b = at(i + 1), mx = (a[0] + b[0]) / 2 - o[0] * 1.2, mz = (a[1] + b[1]) / 2 - o[1] * 1.2;
      if (inBed(mx + ox, mz + oz) || H(mx + ox, mz + oz) > 6 || !lawns.some(p => within(p, mx, mz)) || W.floor.some(p => within(p, mx + o[0] * 5, mz + o[1] * 5))) continue; // not up on a hill, nor where a slit is cut for a road
      done.add(a.join() + ',' + b.join());
      const m = corner(out(i - 1), o), k = corner(o, out(i + 1)), T = drops(...a, ...b, ox, oz), K = P.length / 3;
      for (const u of T) {
        const x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), h = H(x + ox, z + oz) + .1, w = Math.max(1, (h + 1) * 1.6), ux = lerp(m[0], k[0], u), uz = lerp(m[1], k[1], u), s = .53;
        P.push(x - ux * .3, h, z - uz * .3, x + ux * w, h - w / 1.6, z + uz * w); for (let q = 0; q < 2; q++) N.push(o[0] * s, .85, o[1] * s);
      }
      for (let q = 0; q + 1 < T.length; q++) { const e = K + q * 2; I.push(...(way > 0 ? [e, e + 2, e + 1, e + 1, e + 2, e + 3] : [e, e + 1, e + 2, e + 1, e + 3, e + 2])); }
    }
  }
  if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); spread(t, g, grassMaterial()); }
  return done;
}
/** Where the land ends. Where it ends in a beach of height `beach`, sand under water, no quay shows. */
export function layQuays(t, beach) {
  const { ox, oz, W } = t, rim = new Rim(t, { from: null, to: .5, wide: .45, out: 0 });
  const sunk = W.green.some(([c]) => c === 'beach') ? (a, b) => Math.max(a, b) + beach < SEA : null, soft = bank(t);
  sides(W.floor, (x0, z0, x1, z1, X, Z, l) => {
    if (inBed((x0 + x1) / 2 + ox, (z0 + z1) / 2 + oz)) return; // a river between walls is open to whoever wades in
    t.solid.push([x0 + ox, z0 + oz, x1 + ox, z1 + oz]);
    if (!soft.has([x0, z0, x1, z1].join())) follow(rim, x0, z0, x1, z1, X, Z, l, drops(x0, z0, x1, z1, ox, oz), sunk);
  });
  rim.finish(grounds().wall);
}
