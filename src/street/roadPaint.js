import { season } from '../sky/season.js';
import { THREE, hash } from '../shared/util.js';
import { grounds, spread } from './groundMaterials.js';
import { F, SIDE } from './pavement.js';
import { H, TILE, folds } from '../shared/land.js';
/* What lies flat on the streets of one square: painted lines and signs, manhole covers and fallen leaves. */
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Triangles that all look up. */
function flat(P, uv) {
  const g = new THREE.BufferGeometry(), N = new Int8Array(P.length / 3 * 4);
  for (let i = 1; i < N.length; i += 4) N[i] = 127;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  return g;
}
/** Calls f(x, z, dx, dz, length) for each straight part of a line: where it starts and the way it runs. */
function walk(r, f) {
  for (let i = 0; i + 3 < r.length; i += 2) {
    const x = r[i], z = r[i + 1], dx = r[i + 2] - x, dz = r[i + 3] - z, l = Math.hypot(dx, dz);
    if (l > .2) f(x, z, dx / l, dz / l, l);
  }
}

export class RoadPaint {
  /** Triangles by colour, in the order of COLORS. */
  tones = [[], [], [], []];
  loose = { lid: [[], []], litter: [[], []] };
  constructor(t) { this.t = t; }
  ground(x, z) { return H(x + this.t.ox, z + this.t.oz); }
  /** How high paint lies above the ground there: on the pavement or on the street. */
  up(x, z) { const i = Math.floor(x * F), j = Math.floor(z * F); return i >= 0 && j >= 0 && i < SIDE && j < SIDE && this.t.mask[j * SIDE + i] ? .152 : .012; }
  /** A stroke round a middle, l long the way of dx, dz and w wide. */
  quad(x, z, dx, dz, l, w, tone = 0) {
    const y = this.up(x, z), a = dx * l / 2, b = dz * l / 2, c = -dz * w / 2, d = dx * w / 2, P = this.tones[tone];
    const A = [x - a - c, z - b - d], B = [x + a - c, z + b - d], C = [x + a + c, z + b + d], D = [x - a + c, z - b + d];
    for (const q of [A, C, B, A, D, C]) P.push(q[0], this.ground(q[0], q[1]) + y, q[1]);
  }
  /** The same for a long one, in parts that follow the folds of the ground. */
  long(x, z, dx, dz, l, w) {
    const T = l > 3 ? folds(x - dx * l / 2, z - dz * l / 2, x + dx * l / 2, z + dz * l / 2) : [0, 1];
    for (let k = 0; k + 1 < T.length; k++) { const m = ((T[k] + T[k + 1]) / 2 - .5) * l; this.quad(x + dx * m, z + dz * m, dx, dz, (T[k + 1] - T[k]) * l, w); }
  }
  /** Lines between lanes: drawn through, or two metres in every five and a half. */
  lanes() {
    for (const [solid, m] of this.t.W.marks) walk(m, (x, z, dx, dz, l) => {
      if (solid) this.long(x + dx * l / 2, z + dz * l / 2, dx, dz, l, .12);
      else for (let s = 1; s + 2 < l; s += 5.5) this.quad(x + dx * (s + 1), z + dz * (s + 1), dx, dz, 2, .11);
    });
  }
  /** Stop lines and crossings; some crossings are two rows of squares. */
  crossings() {
    const { stop, bars, dotted } = this.t.W;
    for (const s of stop) walk(s, (x, z, dx, dz, l) => this.long(x + dx * l / 2, z + dz * l / 2, dx, dz, l - .3, .4));
    bars.forEach((bar, i) => walk(bar, (x, z, dx, dz, l) => {
      if (dotted.has(i)) for (const e of [.25, l - .25]) this.quad(x + dx * e, z + dz * e, dx, dz, .5, .5);
      else this.long(x + dx * l / 2, z + dz * l / 2, dx, dz, l, .5);
    }));
  }
  /** What one street has painted on it by hand: strokes in centimetres, white, blue, yellow or dark. */
  byHand() {
    for (const [a, b, c, d, w, tone] of this.t.W.paint) {
      const x = a / 100, z = b / 100, dx = c / 100 - x, dz = d / 100 - z, l = Math.hypot(dx, dz); if (l < .02) continue;
      const n = Math.ceil(l / 5);
      for (let i = 0; i < n; i++) this.quad(x + dx * (i + .5) / n, z + dz * (i + .5) / n, dx / l, dz / l, l / n, w / 100, tone || 0);
    }
  }
  /** A cycle lane: a line on both sides and a bicycle every 34 metres. */
  cycleLane(lane) {
    walk(lane, (x, z, dx, dz, l) => {
      for (const o of [-.95, .95]) for (let s = 0; s < l; s += 4) { const e = Math.min(4, l - s); this.quad(x + dx * (s + e / 2) - dz * o, z + dz * (s + e / 2) + dx * o, dx, dz, e, .1); }
      for (let s = 14; s < l; s += 34) this.bicycle(x + dx * s, z + dz * s, dx, dz);
    });
  }
  bicycle(x, z, dx, dz) {
    for (const t of [-.45, .45]) for (let a = 0; a < 6; a++) { // a wheel of six strokes
      const q = a * 1.047, along = t + Math.cos(q) * .26;
      this.quad(x + dx * along - dz * Math.sin(q) * .26, z + dz * along + dx * Math.sin(q) * .26, -dx * Math.sin(q) - dz * Math.cos(q), -dz * Math.sin(q) + dx * Math.cos(q), .3, .06);
    }
    this.quad(x, z, dx, dz, .8, .06); this.quad(x + dx * .2, z + dz * .2, -dz, dx, .5, .06);
  }
  /** Lays a picture turned by `a`, r by `wide` metres from its middle, unless it would hang over a kerb or out of the square. */
  put(what, x, z, r, a, wide = r, streetOnly = false) {
    const c = Math.cos(a), s = Math.sin(a), y = this.up(x, z); if (streetOnly && y > .1) return;
    const E = [[-r, -wide], [r, -wide], [r, wide], [-r, wide]].map(([u, v]) => [x + (u * c - v * s), z + (u * s + v * c)]);
    if (E.some(q => q[0] < 0 || q[1] < 0 || q[0] >= TILE || q[1] >= TILE || this.up(q[0], q[1]) !== y)) return;
    const [P, uv] = this.loose[what];
    for (const i of [0, 2, 1, 0, 3, 2]) { P.push(E[i][0], this.ground(E[i][0], E[i][1]) + y + .004, E[i][1]); uv.push(...CORNERS[i]); }
  }
  /** Manhole covers in the lanes. */
  lids() {
    this.t.W.marks.forEach(([, m], i) => walk(m, (x, z, dx, dz, l) => {
      for (let s = 6 + hash(i, x | 0, z | 0) * 16; s < l - 4; s += 24 + hash(i, s | 0, 5) * 30) {
        const o = (hash(i, s | 0, 6) < .5 ? -1 : 1) * (1.2 + hash(i, s | 0, 7) * .9);
        this.put('lid', x + dx * s - dz * o, z + dz * s + dx * o, .33, hash(i, s | 0, 8) * 6.28);
      }
    }));
  }
  /** Leaves round the trees and in the gutter next to them, more of them in autumn and winter. */
  leaves(gutters) {
    const many = season === 'autumn' || season === 'winter' ? 7 : 3;
    this.t.W.trees.forEach(([x, z, k], i) => {
      if (k > 1) return;
      for (let n = 0; n < 3; n++) {
        const a = hash(i, n, 41) * 6.28, d = .48 + hash(i, n, 42) * 1.95;
        this.put('litter', x + Math.cos(a) * d, z + Math.sin(a) * d, .4 + hash(i, n, 43) * .49, hash(i, n, 44) * 6.28);
      }
      const e = gutters.nearest(x, z); if (!e) return;
      const yaw = Math.atan2(e.dz, e.dx);
      for (let n = 0; n < many; n++) {
        const d = e.d + (hash(i, n, 15) - .5) * 4.6; if (d < .6 || d > e.len - .6) continue;
        const o = .26 + hash(i, n, 16) * .24;
        this.put('litter', e.x + d * e.dx + o * e.nx, e.z + d * e.dz + o * e.nz, .38 + hash(i, n, 17) * .24, yaw + (n % 2) * Math.PI, .17 + hash(i, n, 19) * .09, true);
      }
    });
  }
  /** Everything, a step at a time. `paved` gives paint its wear and its light. */
  *lay(gutters, paved) {
    const { t } = this, kit = grounds();
    this.lanes(); yield;
    this.crossings(); yield;
    this.byHand();
    for (const lane of t.W.cycle) { this.cycleLane(lane); yield; }
    this.lids(); this.leaves(gutters); yield;
    for (const [what, [P, uv]] of Object.entries(this.loose)) if (P.length) spread(t, flat(P, uv), kit[what]);
    yield;
    [kit.paint, kit.blue, kit.yellow, kit.dark].forEach((m, tone) => { if (this.tones[tone].length) spread(t, flat(this.tones[tone]), paved(m)); });
  }
}
