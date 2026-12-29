import { PROMENADE } from '#city/facts';
import { lerp } from '../shared/numbers.js';
import { pick } from '../shared/hash.js';
import { walksRails } from '../transit/stands.js';
import { strolls } from './flocks.js';
/* Where walks lead: round a block, over a plaza, up and down a rambla. A round is a list of [x, z, metres from its start], its length in `L`. */

/** The outline `b`, a flat list of x and z, moved outwards by `o` metres. */
function ring(b, o) {
  const n = b.length / 2, p = [], sides = []; let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += b[i * 2] * b[j * 2 + 1] - b[j * 2] * b[i * 2 + 1]; }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dx = b[j * 2] - b[i * 2], dz = b[j * 2 + 1] - b[i * 2 + 1], l = Math.hypot(dx, dz) || 1, s = Math.sign(area), nx = dz / l * s, nz = -dx / l * s;
    sides.push([nx, nz, nx * b[i * 2] + nz * b[i * 2 + 1] + o]);
  }
  for (let i = 0; i < n; i++) {
    const a = sides[(i + n - 1) % n], c = sides[i], d = a[0] * c[1] - a[1] * c[0];
    if (Math.abs(d) > .05) p.push([(a[2] * c[1] - a[1] * c[2]) / d, (a[0] * c[2] - a[2] * c[0]) / d]);
  }
  let t = 0;
  const out = p.map((q, i) => { const r = [q[0], q[1], t], e = p[(i + 1) % p.length]; t += Math.hypot(e[0] - q[0], e[1] - q[1]); return r; });
  out.L = t;
  return out;
}
/** The square and the five stretches of the promenade that draw most walkers, where a city has such a place. */
function promenade([X, Z]) {
  const c = Math.SQRT1_2, turned = (x, z) => [-4 + (x - z) * c + X, 1 + (x + z) * c + Z];
  return {
    X, Z, square: [[-52, -40], [60, -40], [60, 52], [-52, 52]].flatMap(p => turned(...p)),
    stretches: [0, 1, 2, 3, 4].map(i => [-6, -75 - i * 95, 0, -75 - i * 95, 0, -160 - i * 95, -6, -160 - i * 95].map((v, k) => v + (k % 2 ? Z : X))),
  };
}
const FAMOUS = PROMENADE ? promenade(PROMENADE) : null;
/** `r` from 0 to 1 decides who is drawn there. */
function famous(me, r) {
  if (!FAMOUS) return null;
  const x = me.x - FAMOUS.X, z = me.z - FAMOUS.Z, l = FAMOUS.stretches;
  if (r < .12 && Math.hypot(x, z) < 260) return { b: FAMOUS.square, out: () => 1.5 + Math.random() * 5 };
  if (r < .34 && Math.abs(x + 3) < 120 && z < 60 && z > -600) return { b: l[(-z / 95 | 0) + (Math.random() * 3 | 0) - 1] ?? l[0], out: () => Math.random() * 3.4 };
  return null;
}

export class Rounds {
  constructor(ground, tiles) { this.ground = ground; this.tiles = tiles; }
  /** Rounds over the plazas near the rider. */
  #plazas(me) {
    const l = [];
    for (const t of this.tiles.at.values()) if (t.ready && t.W.flocks?.length) for (const r of t.strolls ??= strolls(t)) if (Math.hypot(r[0] - me.x, r[1] - me.z) < 170) l.push(r);
    return l;
  }
  /** Up and down the ramblas near the rider. */
  #ramblas(me) {
    const l = [], own = t => t.W.walks.map(([half, r]) => Object.assign(r.map((v, i) => v + (i % 2 ? t.oz : t.ox)), { half }));
    for (const t of this.tiles.at.values()) if (t.ready) for (const w of t.rambles ??= own(t)) if (Math.hypot(w[0] - me.x, w[1] - me.z) < 210) l.push(w);
    return l;
  }
  /** Nobody's walk leads along the roadway. */
  #dry(r) {
    return r.every((a, i) => {
      const e = r[(i + 1) % r.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]);
      for (let s = 0; s < l; s += 2.5) if (!this.ground.raised(lerp(a[0], e[0], s / l), lerp(a[1], e[1], s / l))) return false;
      return true;
    });
  }
  /** One place to walk by chance: its outline `b`, how far `out` of it one walks, how many it has room for. */
  #draw(me, blocks, plazas, ramblas) {
    const r = Math.random();
    if (Math.random() < Math.min(.4, ramblas.length * .13)) { const b = pick(ramblas, Math.random()); return { b, room: 34, out: () => -Math.random() * b.half * .7 }; }
    if (Math.random() < Math.min(.3, plazas.length * .06)) return { b: pick(plazas, Math.random()), room: 4, out: () => Math.random() * 1.2 };
    return famous(me, r) ?? { b: pick(blocks, Math.random()), out: () => 1 + Math.random() * 1.9 };
  }
  /** A walk near the rider: the outline `block` and the `round` along it. With `far` it starts out of sight. `count` tells how many walk round a block already. */
  find(me, far, count) {
    const blocks = this.tiles.blocks(me.x, me.z); if (!blocks.length) return null;
    const plazas = this.#plazas(me), ramblas = this.#ramblas(me);
    for (let t = 0; t < 12; t++) {
      const { b, room, out } = this.#draw(me, blocks, plazas, ramblas);
      if (b !== FAMOUS?.square && !FAMOUS?.stretches.includes(b)) { const d = Math.hypot(b[0] - me.x, b[1] - me.z); if (d > 210 || far && d < 90) continue; }
      if (room && count(b) > room) continue;
      const round = ring(b, out());
      if (round.length >= 3 && round.L >= 5 && round.L <= 900 && this.#dry(round) && !walksRails(round)) return { block: b, round };
    }
    return null;
  }
}
