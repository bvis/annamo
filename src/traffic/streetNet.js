import { lerp } from '../shared/numbers.js';
import { H } from '../shared/land.js';
import { ownSide } from './courtesy.js';
import { busiest, draw, flow, present } from './flow.js';
import { mitre, outward } from './lane.js';
/* The streets that cars know: only those that stand. A tile brings its own, and takes them away again. */

/** What follows from a street's points: the way it ends, which light it has, where its stop line is unless one is drawn. */
function ready(e) {
  const l = e.p.at(-1), k = e.p.at(-2), d = Math.hypot(l[0] - k[0], l[1] - k[1]) || 1;
  e.dx = (l[0] - k[0]) / d; e.dz = (l[1] - k[1]) / d; e.ax = e.dx * e.dz > 0 ? 0 : 1; e.halt = 18; e.m = mitre(e.p);
  return e;
}
/** The other way along a street for both. */
const back = e => ready({ ...e, a: e.b, b: e.a, p: e.p.slice().reverse().map(q => [q[0], q[1], e.L - q[2]]), ys: e.ys && [...e.ys].reverse(), id: e });
/** One street of a tile, from the row the map has of it. Null if it is too short to drive on. */
function street(t, [a, b, ow, w, name, pts, lan, bus, ys, top]) {
  const p = []; let L = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] + t.ox, z = pts[i + 1] + t.oz;
    if (p.length) L += Math.hypot(x - p.at(-1)[0], z - p.at(-1)[1]);
    p.push([x, z, L]);
  }
  if (L < .5) return null;
  const X = p.map(q => q[0]), Z = p.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z);
  const e = { t, a: a.join(), b: b.join(), ow, w, name, p, L, bus, ys, pace: top ? Math.max(1, top / 50) : 1, free: !!ys, lan: ownSide(lan, !ow, w),
    cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) / 2 + 12 };
  e.id = e;
  return ready(e);
}
const reaches = (e, x, z) => Math.abs(x - e.cx) <= e.r && Math.abs(z - e.cz) <= e.r;
/** Gives a street the stop line at x, z if it lies across it, counted back from the street's end. */
function halt(e, x, z) {
  if (!reaches(e, x, z)) return;
  for (let i = 1; i < e.p.length; i++) {
    const q = e.p[i], o = e.p[i - 1], dx = q[0] - o[0], dz = q[1] - o[1], l = dx * dx + dz * dz || 1, t = ((x - o[0]) * dx + (z - o[1]) * dz) / l;
    if (t < 0 || t > 1 || Math.hypot(x - o[0] - dx * t, z - o[1] - dz * t) > e.w / 2) continue;
    const rem = e.L - lerp(o[2], q[2], t);
    if (rem > 4 && rem < 60 && (!e.ys || Math.abs(e.ys[i] - H(x, z)) < 1)) { e.halt = rem; e.free = false; }
  }
}
/** The stretches of a street near x, z, each as how far along it that is, `t`, how far to its side, and its way. */
function* stretches(e, x, z) {
  for (let i = 1; i < e.p.length; i++) {
    const q = e.p[i], o = e.p[i - 1], l = q[2] - o[2]; if (l < .1) continue;
    const ux = (q[0] - o[0]) / l, uz = (q[1] - o[1]) / l;
    yield { t: (x - o[0]) * ux + (z - o[1]) * uz, side: (z - o[1]) * ux - (x - o[0]) * uz, l, ux, uz, from: o[2] };
  }
}

export class StreetNet {
  all = []; counts = null;
  #outs = new Map(); #stops = new Map(); #pick = null;
  /** How many vehicles a day the city counted. Without counts a street goes by its lanes. */
  count(counts) { this.counts = counts; this.#pick = null; for (const e of this.all) e.flow = flow(e, counts); }
  /** Takes in the streets of a tile and gives them back. */
  add(t) {
    const mine = [];
    for (const row of t.W.edges) { const e = street(t, row); if (!e) continue; mine.push(e); if (!e.ow) mine.push(back(e)); }
    const here = t.W.stop.map(([a, b, c, d]) => [(a + c) / 2 + t.ox, (b + d) / 2 + t.oz]);
    for (const e of this.all) for (const q of here) halt(e, ...q);
    this.#stops.set(t, here);
    for (const l of this.#stops.values()) for (const q of l) for (const e of mine) halt(e, ...q);
    for (const e of mine) { e.flow = flow(e, this.counts); this.all.push(e); (this.#outs.get(e.a) ?? this.#outs.set(e.a, []).get(e.a)).push(e); }
    this.#pick = null;
    return mine;
  }
  drop(t) {
    this.#pick = null; this.all = this.all.filter(e => e.t !== t);
    for (const [k, l] of this.#outs) { const q = l.filter(e => e.t !== t); q.length ? this.#outs.set(k, q) : this.#outs.delete(k); }
    this.#stops.delete(t);
  }
  /** A street by chance, where cars are: long, busy, slow ones come up more often. */
  any(r) { return (this.#pick ??= draw(this.all, e => e.lan.length && e.L >= 30 ? e.L * e.flow / e.pace : 0))(r); }
  /** How many cars drive within `far` metres. */
  present(x, z, far) { return present(this.all, this.counts, x, z, far); }
  /** Where a car goes at the end of its street, mostly straight on. */
  next(c) {
    const o = (this.#outs.get(c.e.b) ?? []).filter(e => e.a !== e.b && e.id !== c.e.id); if (!o.length) return null;
    const ahead = o.filter(e => { if (!e.p[0]) return false; const [x, z] = outward(e); return x * c.e.dx + z * c.e.dz > .7; });
    return busiest(ahead.length && Math.random() < .72 ? ahead : o, e => e.flow, Math.random());
  }
  /** The middle of the nearest lane that runs this way, or null off the carriageway. */
  lane(x, z, dx, dz) {
    let best = 3.6, at = null;
    for (const e of this.all) {
      if (!reaches(e, x, z) || !e.lan?.length) continue;
      for (const { t, l, ux, uz, side } of stretches(e, x, z)) {
        if (t < 0 || t > l || ux * dx + uz * dz < .93) continue;
        for (const w of e.lan) if (Math.abs(w - side) < best) { best = Math.abs(w - side); at = w - side; }
      }
    }
    return at;
  }
  /** Metres to the line of a red light on the street that leads from here in this direction. */
  light(phase, x, z, dx, dz) {
    let best = Infinity;
    for (const e of this.all) {
      if (e.L <= 34 || e.free || phase[e.ax] === 2 || !reaches(e, x, z)) continue;
      for (const { t, l, ux, uz, side, from } of stretches(e, x, z)) {
        if (t < -.5 || t > l + .5 || ux * dx + uz * dz < .85 || Math.abs(side) > e.w / 2 + 2) continue;
        const d = e.L - from - t - e.halt; if (d > -1.5 && d < 45) best = Math.min(best, d);
      }
    }
    return best;
  }
}
