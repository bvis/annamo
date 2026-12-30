import { within, wallNear } from '../buildings/blocks.js';
import { clamp, wrap } from '../shared/numbers.js';
/* Aranya: swinging through the city on lines. No drawing here, so it can be tested by itself.
   The body is a weight of its own under true gravity. A line is a rope that cannot stretch: it only ever pulls, along itself, and
   a pull square to the way one moves costs nothing, so a swing keeps its energy and gives it all back on letting go. Speed comes from
   height, from hauling the line in, which is work done, and a little from the legs. The air takes some away.
   Across a street one line goes to each side. The two together hold the body on a circle down the middle. */
export const GRAVITY = 9.81;
const STEP = 1 / 240, MIDDLE = 1.1, TALL = 1.7, WIDE = .34, LEDGE = .45;
const AIR = .0032;            // drag per metre: a free fall ends at some 55 m/s
const REACH = 58, CLEAR = 1.6, SHORTEST = 5, BRANCH = 26;

/** The top of what stands at this point and is no higher than `y`; ground if nothing does. */
export function floorAt(world, x, z, y) {
  let top = world.ground(x, z, y);
  world.near(x, z, .1, b => { if (b.hi + .8 < top || !within(b, x, z)) return; const hi = b.field ? b.field.top(x, z) : b.hi; if (hi > top && hi <= y + (b.field ? .2 : 0)) top = hi; });
  return top;
}
/** Is the straight way between two points free of houses? */
export function clear(world, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz), n = Math.ceil(d / 1.5); if (d < .5) return true;
  const list = []; world.near((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.hypot(dx, dz) / 2 + 1, q => { if (!q.open && !q.small) list.push(q); });
  for (let i = 1; i < n; i++) { const t = i / n * (1 - .7 / d), x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t; for (const q of list) if (y < q.hi - .4 && y > q.lo && within(q, x, z)) return false; }
  return true;
}
/** Places on the houses round about where a line would hold: just under the eaves, or on the wall if the house is very tall. */
function* holds(world, p, dir, far, high) {
  const list = []; world.near(p[0] + dir[0] * far * .4, p[2] + dir[1] * far * .4, far * .8, b => { if (!b.open && !b.small && !b.floor && b.hi > p[1] + 3) list.push(b); });
  for (const b of list) for (const r of b.rings.slice(0, 1)) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j], dz = r[i + 1] - r[j + 1], len = Math.hypot(dx, dz); if (len < 1) continue; const n = Math.max(1, Math.round(len / 5));
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; yield [r[j] + dx * t, Math.min(b.hi - .25, p[1] + high), r[j + 1] + dz * t, dx / len, dz / len]; }
  }
}
/** The same on trees and lampposts. On a tree the line goes round a branch on the near side. */
function* branches(world, p) {
  const list = []; world.perches?.(p[0], p[2], BRANCH, q => { if (q[1] > p[1] + 2.4) list.push(q); });
  for (const [x, y, z, r] of list) { const d = Math.hypot(p[0] - x, p[2] - z) || 1, k = Math.min(r, d * .4) / d; yield [x + (p[0] - x) * k, y, z + (p[2] - z) * k]; }
}

/** What a line swings about. */
const hub = l => l.pivot ?? l.at, away = (p, a) => Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
export class Swing {
  p = [0, 0, 0]; v = [0, 0, 0]; yaw = 0; lines = []; ground = true; wall = null; zip = null; events = []; air = AIR; shift = [0, 0, 0]; pushes = 0; rested = 0; thrust = 0;
  /** world: ground(x, z, y) says how high the street is, near(x, z, r, f) gives the blocks and perches(x, z, r, f) the trees and lampposts (blocks.js). */
  constructor(world) { this.world = world; }
  place(x, y, z, yaw) {
    this.world.near(x, z, .1, b => { if (!b.open && !b.small && b.lo < y && b.hi > y && within(b, x, z)) y = b.hi; }); // never inside a house: on top of it
    this.p = [x, y + MIDDLE, z]; this.v = [0, 0, 0]; this.yaw = yaw; this.lines = []; this.wall = this.zip = this.street = null; this.ground = true; this.held = false; this.rest = this.wait = this.off = this.left = this.push = 0; this.floor = y; this.load = 1; this.over = false; this.shift = [0, 0, 0]; this.pace = 1; this.when = 5.5; this.radius = 99; this.stood = 0; this.pushes = this.rested = this.thrust = 0; this.branch = false;
  }
  get feet() { return this.p[1] - MIDDLE; }
  get speed() { return Math.hypot(...this.v); }
  /** Per kilogram, in joules. */
  get energy() { return this.speed ** 2 / 2 + GRAVITY * this.p[1]; }
  tell(what, how = 0) { this.events.push([what, how]); }

  /** turn: -1 left to 1 right; go: 0..1; hold: the line button; haul: pull the lines in. */
  step(dt, { turn = 0, go = 0, brake = 0, pace = .85, hold = false, haul = false, zip = false, push = false }) {
    const pressed = hold && !this.held; this.held = hold; this.time = (this.time ?? 0) + dt;
    this.pace = pace; if (!go) this.over = false; for (let i = 0; i < 3; i++) this.shift[i] *= Math.exp(-dt * 9);
    this.steer(dt, turn);
    this.rested = Math.max(0, this.rested - dt); this.thrust = Math.max(0, this.thrust - dt); if (this.ground || this.wall || this.lines.length) this.pushes = 0;
    if (zip && !this.zip && !this.shoot()) this.boost();
    if (push) this.boost();
    // Who keeps holding on after a landing takes off again by itself.
    this.stood = this.ground && hold ? this.stood + dt : 0; if (this.stood > .3) { this.stood = 0; this.leap(go); }
    if (pressed) { if (this.ground || this.wall) this.leap(go); else if (!this.zip) { this.wait = 0; this.when = 99; } else this.drop(); }
    if (hold && !this.ground && !this.wall && !this.lines.length && (this.wait -= dt) <= 0 && this.v[1] < this.when) { if (!this.fire(turn)) { this.wait = .12; if (this.when > 50 || this.v[1] < -6 && !this.pushes) this.boost(); this.when = Math.min(this.when, 5.5); } }
    if (!hold && this.lines.length && !this.zip) this.drop();
    for (let left = dt; left > 1e-6;) { const h = Math.min(STEP, left); left -= h; this.tick(h, turn, go, brake, hold, haul); }
    if (this.lines.length && !this.zip) this.mind(dt, turn);
  }
  steer(dt, turn) {
    const flat = Math.hypot(this.v[0], this.v[2]);
    if (this.wall) { const a = Math.atan2(-this.wall[0], this.wall[1]); this.yaw += wrap(a - this.yaw) * (1 - Math.exp(-dt * 9)); return; }
    this.yaw += turn * (this.ground ? 2.6 : 1.9) * dt;
    if (this.ground || Math.abs(turn) > .1) this.street = null;
    if (this.street && flat > 4) {
      const { x, z, d } = this.street, off = (this.p[2] - z) * d[0] - (this.p[0] - x) * d[1], aim = clamp(off / 18, -.5, .5); // to the right of the middle: a little left
      this.yaw += wrap(Math.atan2(d[0], -d[1]) - aim - this.yaw) * (1 - Math.exp(-dt * 3));
    } else if (!this.ground && Math.abs(turn) < .1 && flat > 4) this.yaw += wrap(Math.atan2(this.v[0], -this.v[2]) - this.yaw) * (1 - Math.exp(-dt * 2.2));
  }
  leap(go) {
    const s = Math.sin(this.yaw), c = -Math.cos(this.yaw);
    if (this.wall) { const [nx, nz] = this.wall; this.v = [nx * 6.5, 6.5, nz * 6.5]; this.wall = null; this.yaw = Math.atan2(nx, -nz); this.off = .35; }
    else { this.v[1] = 7.8; if (go && Math.hypot(this.v[0], this.v[2]) < 6) { this.v[0] = s * 6; this.v[2] = c * 6; } }
    this.ground = false; this.wait = .2; this.when = 5.5; this.tell('leap');
  }
  /** A push in mid-air, for when there is nothing to hold on to. It gives less each time until one lands or swings again. */
  boost() {
    if (this.rested > 0) return; if (this.zip) this.drop(); else if (this.lines.length) return;
    if (this.ground || this.wall) this.leap(1);
    const { v } = this, s = Math.sin(this.yaw), c = -Math.cos(this.yaw), k = [1, .75, .5, .3][Math.min(3, this.pushes)], along = v[0] * s + v[2] * c, more = clamp(24 - along, 0, 9 * k), side = v[0] * c - v[2] * s;
    v[0] += s * more - c * side * .6; v[2] += c * more + s * side * .6; v[1] = Math.max(v[1], 6 * k);
    this.pushes++; this.rested = .65; this.thrust = .5; this.wait = Math.max(this.wait, .3); this.tell('push', k);
  }
  /** A branch is low: less room under the feet, and a shorter line. */
  get clear() { return this.branch ? .7 : CLEAR; }
  get least() { return this.branch ? 2.6 : SHORTEST; }
  drop() { if (this.lines.length) this.tell('drop'); this.lines = []; this.zip = null; }

  /** One line to each side of the street if it can be, else the best single one. */
  fire(turn) {
    const { p, v, world } = this, dir = [Math.sin(this.yaw), -Math.cos(this.yaw)], flat = Math.max(0, v[0] * dir[0] + v[2] * dir[1]), sides = [[], []];
    for (const a of holds(world, p, dir, REACH, 34)) {
      const dx = a[0] - p[0], dz = a[2] - p[2], up = a[1] - p[1], f = dx * dir[0] + dz * dir[1], s = -dx * dir[1] + dz * dir[0], d = Math.hypot(dx, up, dz);
      if (d > REACH || up < 5 || f < 1) continue;
      const want = clamp(up * .55 + flat * .45, 6, 22);
      sides[s < 0 ? 0 : 1].push({ a: a.slice(0, 3), e: [a[3], a[4]], f, up, s: Math.abs(s), score: -Math.abs(f - want) * .8 - Math.max(0, Math.abs(s) - 6) * .7 + Math.min(up, 26) * .8 });
    }
    for (const a of branches(world, p)) {
      const dx = a[0] - p[0], dz = a[2] - p[2], up = a[1] - p[1], f = dx * dir[0] + dz * dir[1], s = -dx * dir[1] + dz * dir[0]; if (up < 2.4 || f < 1 || Math.abs(s) > 14) continue;
      sides[s < 0 ? 0 : 1].push({ a, f, up, low: true, s: Math.abs(s), score: -Math.abs(f - clamp(up * .5 + flat * .3, 3, 12)) * .8 - Math.max(0, Math.abs(s) - 6) * .7 + up * .8 + (Math.abs(turn) > .35 ? 12 : 0) }); // to swing round a corner, the post on it will do
    }
    const from = [p[0], p[1] + .6, p[2]], good = sides.map((l, i) => { l.sort((a, b) => b.score - a.score); const o = []; for (const q of l) { if (o.length > 5) break; if (o.some(e => Math.hypot(e.a[0] - q.a[0], e.a[2] - q.a[2]) < 3)) continue; if (clear(world, from, q.a)) o.push(q); } return o; });
    let best = null, top = -Infinity;
    if (Math.abs(turn) < .35) for (const l of good[0]) for (const r of good[1]) {
      if (l.s < 2.5 || r.s < 2.5 || l.s + r.s < 9 || l.s + r.s > 56 || Math.abs(l.f - r.f) > 7) continue;
      const q = l.score + r.score - Math.abs(l.f - r.f) * 2 - Math.abs(l.up - r.up) * .5 + 14; if (q > top) { top = q; best = [l, r]; }
    }
    if (!best) good.forEach((l, i) => { const q = l[0] && l[0].score + (i ? 1 : -1) * turn * 14; if (l[0] && q > top) { top = q; best = [l[0]]; } });
    if (!best) { this.tell('nothing'); return false; }
    if (this.when < 0 && !best[1] && Math.abs(turn) < .35 && this.feet > this.floor + 8.5) return false; // there is time for a better one
    if (best[1]) { const y = Math.min(best[0].a[1], best[1].a[1]); for (const q of best) q.a = [q.a[0], y, q.a[2]]; } // level, so that the swing stays upright
    this.branch = best.some(q => q.low); this.lines = best.map(q => ({ at: q.a, side: sides[0].includes(q) ? -1 : 1, long: Math.hypot(q.a[0] - p[0], q.a[1] - p[1], q.a[2] - p[2]), age: 0 }));
    if (!best[1]) this.free();
    this.street = Math.abs(turn) < .1 && best[1] ? this.along(...best, dir) : null;
    this.past = false; this.reel = 0; this.tell('line', best.length); return true;
  }
  /** The middle of the street and the way it runs, when both houses face it. Who does not steer keeps to it. */
  along(l, r, dir) {
    const L = Math.hypot(r.a[0] - l.a[0], r.a[2] - l.a[2]), square = [(r.a[2] - l.a[2]) / L, -(r.a[0] - l.a[0]) / L]; // between two trees: square to the line from one to the other
    const way = q => { q = q.e ? q : { e: square }; const k = q.e[0] * dir[0] + q.e[1] * dir[1] < 0 ? -1 : 1; return [q.e[0] * k, q.e[1] * k]; }, a = way(l), b = way(r); if (a[0] * b[0] + a[1] * b[1] < .94) return null;
    const x = a[0] + b[0], z = a[1] + b[1], n = Math.hypot(x, z), d = [x / n, z / n]; if (d[0] * dir[0] + d[1] * dir[1] < .8) return null;
    return { x: (l.a[0] + r.a[0]) / 2, z: (l.a[2] + r.a[2]) / 2, d };
  }
  /** One line alone does not drag the body to its side of the street: the body has weight and a way of its own, and leans away. So the
      swing turns about a point as high and as far ahead as the hold, but straight over the way one flies. */
  free() {
    const l = this.lines[0]; if (!l) return; const { p, v } = this, flat = Math.hypot(v[0], v[2]); let d = [Math.sin(this.yaw), -Math.cos(this.yaw)]; if (flat > 2) d = [v[0] / flat, v[2] / flat];
    const f = (l.at[0] - p[0]) * d[0] + (l.at[2] - p[2]) * d[1]; l.pivot = [p[0] + d[0] * f, l.at[1], p[2] + d[1] * f]; l.long = away(p, l.pivot);
  }
  /** Keeps that point over the way one flies, also through a bend, at the same distance. */
  follow() {
    const l = this.lines[0], { p, v } = this, flat = Math.hypot(v[0], v[2]); if (!l?.pivot || flat < 1) return;
    const x = l.pivot[0] - p[0], z = l.pivot[2] - p[2], far = Math.hypot(x, z) * (x * v[0] + z * v[2] < 0 ? -1 : 1); l.pivot[0] = p[0] + v[0] / flat * far; l.pivot[2] = p[2] + v[2] / flat * far;
  }
  /** Straight to a ledge ahead. */
  shoot() {
    const { p, world } = this, dir = [Math.sin(this.yaw), -Math.cos(this.yaw)]; let best = null, top = -Infinity; const list = [];
    for (const a of holds(world, p, dir, 60, 60)) { const dx = a[0] - p[0], dz = a[2] - p[2], up = a[1] - p[1], flat = Math.hypot(dx, dz), d = Math.hypot(flat, up), along = (dx * dir[0] + dz * dir[1]) / (flat || 1); if (d < 5 || d > 62 || along < .55) continue; list.push([along * 40 - Math.abs(d - 26) * .6, a, d]); }
    list.sort((a, b) => b[0] - a[0]); for (const [s, a, d] of list.slice(0, 24)) if (s > top && clear(world, [p[0], p[1] + .6, p[2]], a)) { top = s; best = [a.slice(0, 3), d]; break; }
    if (!best) { this.tell('nothing'); return false; }
    this.lines = [{ at: best[0], side: 1, long: best[1], age: 0 }]; this.branch = false; this.zip = { rate: Math.max(4, this.speed * .5), time: 0 }; this.wall = null; if (this.ground) { this.v[1] = 4; this.ground = false; } this.tell('line', 1); return true;
  }

  tick(h, turn, go, brake, hold, haul) {
    const { p, v, world } = this, s = Math.sin(this.yaw), c = -Math.cos(this.yaw), was = p.slice(); this.off = Math.max(0, (this.off ?? 0) - h);
    if (this.ground) {
      const pace = brake ? 0 : go * (1.6 + 7.4 * this.pace), k = Math.min(1, 34 * h / Math.max(.01, Math.hypot(s * pace - v[0], c * pace - v[2])));
      v[0] += (s * pace - v[0]) * k; v[2] += (c * pace - v[2]) * k; v[1] = 0;
    } else if (this.wall) {
      // Hands and feet hold on: what speed there was runs out along the wall, then one climbs.
      const [nx, nz] = this.wall, tx = -nz, tz = nx, quick = 1.5 + 5 * this.pace, up = brake ? -Math.max(2.5, quick) : go * quick * (this.over ? -1 : 1), side = turn * quick * .8; let a = v[0] * tx + v[2] * tz, b = v[1];
      a += clamp(side - a, -16 * h, 16 * h); b += clamp(up - b, -24 * h, 24 * h); const lean = this.ledge ? 2.6 : -1.4 - (this.touch < .4 ? 0 : .8); v[0] = tx * a + nx * lean; v[2] = tz * a + nz * lean; v[1] = b;
    } else {
      const fast = Math.hypot(...v), drag = this.air * fast; for (let i = 0; i < 3; i++) v[i] -= v[i] * drag * h; v[1] -= GRAVITY * h;
      // The body as a wing: the way one faces bends the way one flies, and never makes it faster.
      const flat = Math.hypot(v[0], v[2]);
      if (flat > 2) { const a = wrap(this.yaw - Math.atan2(v[0], -v[2])), bend = clamp(a * 4, -1, 1) * Math.min(8, flat * .7) / flat * h, q = Math.cos(bend), w = Math.sin(bend), x = v[0]; v[0] = x * q - v[2] * w; v[2] = x * w + v[2] * q; }
      const legs = Math.max(go, hold ? .7 : 0), along = v[0] * s + v[2] * c, top = this.lines.length ? 21 : 7;
      if (legs && along < top && !this.zip) { const a = legs * (this.lines.length ? 4 : 2.6) * h; v[0] += s * a; v[2] += c * a; }
      if (brake && flat > .5) { const a = Math.min(flat, 6 * h) / flat; v[0] -= v[0] * a; v[2] -= v[2] * a; }
    }
    for (let i = 0; i < 3; i++) p[i] += v[i] * h;
    if (this.lines.length) this.pull(h, haul, Math.max(go, hold ? .7 : 0));
    if (this.zip) this.arrive(h);
    this.land(h, was); this.bump(h, was, go, hold && !this.zip);
  }
  /** The ropes: whatever speed would stretch them is taken away, and nothing else. */
  pull(h, haul, go) {
    this.follow(); const { p, v, lines, zip } = this, before = v.slice(); let rate = 0; const CLEAR = this.clear, SHORTEST = this.least;
    if (zip) { zip.rate = Math.min(27, zip.rate + 60 * h); rate = zip.rate; }
    else {
      const low = this.lowest(), floor = this.under(h), long = Math.min(this.radius, ...lines.map(l => l.long)); // haul in while the swing would scrape the street
      if (low < floor + CLEAR && long > SHORTEST) {
        const far = Math.hypot(hub(lines[0])[0] - p[0], hub(lines[0])[2] - p[2]), time = Math.max(.35, far / Math.max(6, Math.hypot(v[0], v[2])));
        rate = clamp((floor + CLEAR - low) * 1.5 / time, 0, 12);
      }
      // Drawing oneself up at the bottom of a swing drives it on, as on a playground.
      if (long > SHORTEST + 2) rate = Math.max(rate, haul ? 5 : this.speed < 20 ? go * 1.8 : 0);
    }
    this.reel = (this.reel ?? 0) + clamp(rate - (this.reel ?? 0), -60 * h, 45 * h); if (zip) this.reel = rate;
    // Nobody hangs from a loose line: slack is taken up on the way down, as long as the swing stays wide. That costs no work.
    const wide = !zip && !this.past && this.low !== undefined, full = wide ? this.high - this.beneath - CLEAR - MIDDLE : 0;
    const far = lines.map(l => away(p, hub(l))), mid = lines[1] ? (lines[0].long + lines[1].long) / 2 : 0;
    lines.forEach((l, i) => {
      l.age += h; l.long = Math.max(1, l.long - (zip || this.radius > SHORTEST ? this.reel * h : 0));
      if (zip || wide && this.radius > Math.min(8, full * .7)) l.long = Math.min(l.long, far[i]);
      if (mid) l.long += clamp(mid - l.long, -2.5 * h, 2.5 * h); // towards the middle of the street
    });
    for (let n = lines.length > 1 ? 8 : 1; n--;) for (const l of lines) {
      const a = hub(l), x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], d = Math.hypot(x, y, z) || 1; if (d <= l.long) continue;
      const nx = x / d, ny = y / d, nz = z / d, out = v[0] * nx + v[1] * ny + v[2] * nz + this.reel, k = d - l.long;
      p[0] -= nx * k; p[1] -= ny * k; p[2] -= nz * k; if (out > 0) { v[0] -= nx * out; v[1] -= ny * out; v[2] -= nz * out; }
    }
    if (zip) { // a pull straight in would whirl the body round the ledge: arms and legs brake that
      const n = lines[0].at.map((q, i) => q - p[i]), d = Math.hypot(...n) || 1, along = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / d / d, k = 1 - Math.exp(-h * 5);
      for (let i = 0; i < 3; i++) v[i] += (n[i] * along - v[i]) * k;
    }
    const g = Math.hypot(v[0] - before[0], v[1] - before[1], v[2] - before[2]) / h / GRAVITY; this.load += (Math.min(9, g) - this.load) * (1 - Math.exp(-h * 12));
  }
  /** The axis the lines hold the body to, and how far below it the swing will go. */
  lowest() {
    const { p, lines } = this, a = hub(lines[0]), b = lines[1]?.at; if (!b) { this.high = a[1]; this.radius = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); return this.low = a[1] - lines[0].long - MIDDLE; }
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], q = x * x + y * y + z * z || 1, t = ((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / q, X = a[0] + x * t, Y = a[1] + y * t, Z = a[2] + z * t;
    const half = Math.sqrt(q) / 2; this.axis = [X, Y, Z]; this.high = Y; this.radius = Math.hypot(p[0] - X, p[1] - Y, p[2] - Z);
    const taut = Math.sqrt(Math.max(0, ((lines[0].long + lines[1].long) / 2) ** 2 - half * half));
    return this.low = Y - Math.min(taut, 99) * Math.sqrt(Math.max(0, 1 - y * y / q)) - MIDDLE;
  }
  under(h) {
    if ((this.look = (this.look ?? 0) - h) > 0) return this.beneath; this.look = .06; const { p, v } = this; let top = -Infinity;
    for (const t of [0, .35, .7]) top = Math.max(top, floorAt(this.world, p[0] + v[0] * t, p[2] + v[2] * t, this.feet + 1)); return this.beneath = top;
  }
  arrive(h) {
    const { p, v, zip } = this, a = this.lines[0].at, d = Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]); zip.time += h;
    if (d > 2.4 && zip.time < 4) return; const flat = Math.hypot(a[0] - p[0], a[2] - p[2]) || 1, near = Math.max(3.5, Math.sqrt(2 * GRAVITY * Math.max(.3, a[1] + 1.6 - this.feet)));
    this.v = [(a[0] - p[0]) / flat * 4.5, Math.min(9, near), (a[2] - p[2]) / flat * 4.5]; if (d <= 2.4) this.off = .7; this.drop();
  }
  /** Lets the lines go at the far end of a swing and takes new ones, for as long as the button is held. */
  mind(dt, turn) {
    const { p, v, lines } = this, axis = lines[1] ? (this.lowest(), this.axis) : hub(lines[0]), dx = p[0] - axis[0], dz = p[2] - axis[2], flat = Math.hypot(v[0], v[2]) || 1, ahead = (dx * v[0] + dz * v[2]) / flat, down = axis[1] - p[1];
    if (ahead > 0 && v[1] > 0) this.past = true;
    if (lines[1] && Math.abs(turn) > .5) { if ((this.lean = (this.lean ?? 0) + dt) > .22) { this.lines = lines.filter(l => l.side === Math.sign(turn)); this.free(); this.lean = 0; this.tell('drop'); return; } } else this.lean = 0;
    const slope = Math.atan2(ahead, Math.max(.1, down));
    if (this.past && (slope > .78 || p[1] + v[1] ** 2 / 2 / GRAVITY > axis[1] - 1 && v[1] > 0 && slope > .25 || v[1] < .6 && ahead > 3) || down < 1 || lines[0].age > 7) { this.drop(); this.wait = .1; this.when = -4.5; } // the next one once falling again
  }
  /** Over the edge at a walk: turn round, take hold and climb down the other side. */
  cross(dx, dz, from) {
    const { p, world } = this; for (let t = .1; t < 1.7; t += .1) {
      const x = p[0] + dx * t, z = p[2] + dz * t; if (from - floorAt(world, x, z, from + 1.2) < 2.5) continue;
      let best = null, d = 2; world.near(x, z, 1.5, b => { if (b.open || b.ledge || b.hi < from - 1.6 || b.hi > from + 1.6) return; const q = wallNear(b, x, z); if (q[2] < d && !within(b, x, z)) { d = q[2]; best = [q, b]; } });
      if (!best) return false; const [q, b] = best; let nx = x - q[0], nz = z - q[1]; const l = Math.hypot(nx, nz); if (l < .01) { nx = dx; nz = dz; } else { nx /= l; nz /= l; } if (nx * dx + nz * dz < .15) continue; // still this side of it, as with a fence
      const to = [q[0] + nx * (WIDE - .01), Math.min(p[1], b.hi + MIDDLE - .9), q[1] + nz * (WIDE - .01)]; for (let i = 0; i < 3; i++) this.shift[i] += p[i] - to[i];
      this.p[0] = to[0]; this.p[1] = to[1]; this.p[2] = to[2]; this.v = [0, -1, 0]; this.wall = [nx, nz]; this.top = b.hi; this.touch = .4; this.ground = false; this.over = true; return true;
    }
    return false;
  }
  land(h, was) {
    const { p, v, world } = this, feet = this.feet, floor = floorAt(world, p[0], p[2], Math.max(feet, was[1] - MIDDLE) + LEDGE); this.floor = floor;
    if (this.ground) { if (feet - floor > .5) { if (this.go && this.pace < .3 && feet - floor > 2.5 && this.cross(Math.sin(this.yaw), -Math.cos(this.yaw), feet)) return; this.ground = false; this.wait = .15; this.when = 5.5; } else { this.shift[1] -= clamp(floor - feet, -.5, .5); p[1] = floor + MIDDLE; } return; }
    if (feet > floor || v[1] > 0) return;
    const hard = -v[1]; p[1] = floor + MIDDLE; v[1] = 0; if (this.wall && this.over) this.yaw = Math.atan2(this.wall[0], -this.wall[1]); this.wall = null; this.over = false;
    if (this.lines.length && !this.zip) { this.brush = .15; return; } // still hanging: the feet run along
    this.ground = true; this.drop(); this.tell('land', hard);
  }
  bump(h, was, go, hold) {
    const { p, v, world } = this; let hit = null, deep = null; this.go = go; this.ledge = false;
    world.near(p[0], p[2], .1, b => { const feet = p[1] - MIDDLE; if (b.floor && feet < b.lo && feet + TALL > b.lo && within(b, p[0], p[2])) { p[1] = b.lo - TALL + MIDDLE - .01; v[1] = Math.min(0, v[1]); this.drop(); } }); // the head meets a floor from below, and a line would pull it through
    for (let n = 0; n < 4; n++) {
      let again = false; deep = null;
      world.near(p[0], p[2], WIDE + .1, b => {
        const feet = p[1] - MIDDLE; if (b.open || feet > (b.field ? b.field.top(Math.min(Math.max(p[0], b.rings[0][0] + .01), b.rings[0][2] - .01), Math.min(Math.max(p[2], b.rings[0][1] + .01), b.rings[0][5] - .01)) - .2 : b.hi) - LEDGE || feet + TALL < b.lo) return;
        if (this.wall && b.ledge) { const [x, z, d] = wallNear(b, p[0], p[2]); if ((d < WIDE || within(b, p[0], p[2])) && b.ledge[0] * this.wall[0] + b.ledge[1] * this.wall[1] > .5) { this.ledge = true; this.touch = .7; return; } } // a balcony: out and over it
        const [x, z, d] = wallNear(b, p[0], p[2]), inside = within(b, p[0], p[2]); if (!inside && d >= WIDE) return;
        let nx = p[0] - x, nz = p[2] - z; if (inside) { nx = -nx; nz = -nz; deep = b; } if (d < 1e-5) { nx = was[0] - p[0]; nz = was[2] - p[2]; } const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        p[0] = x + nx * WIDE; p[2] = z + nz * WIDE; hit = [nx, nz, b.hi, b]; again = true;
      });
      if (!again) { deep = null; break; }
    }
    if (deep) { // a corner with no way out: on top if that is near, else back
      if (deep.hi - this.feet < 2) p[1] = deep.hi + MIDDLE; else { p[0] = was[0]; p[1] = was[1]; p[2] = was[2]; v[0] = v[2] = 0; v[1] = Math.min(0, v[1]); }
    }
    if (hit) {
      const [nx, nz] = hit, into = -(v[0] * nx + v[2] * nz); if (into > 0) { v[0] += nx * into; v[2] += nz * into; }
      const facing = -(Math.sin(this.yaw) * nx - Math.cos(this.yaw) * nz); this.touch = Math.max(this.touch ?? 0, .12); if (into > 0 && !this.ledge) this.touch = Math.min(this.touch, .3);
      if (into > 3 && !this.wall) this.tell('bump', into);
      if (this.wall) { this.wall = [nx, nz]; this.top = hit[2]; }
      else if (!this.off && !(this.lines.length && !this.zip) && (hit[2] - this.feet > 1.2 || this.ground) && go > 0 && (facing > .55 || !hold) && (!this.ground || facing > .75) && (!this.ground || (this.push += h) > .15)) { this.wall = [nx, nz]; this.top = hit[2]; if (this.zip) this.drop(); if (this.ground) { v[1] = 3; this.ground = false; } this.push = 0; }
    } else {
      this.push = 0;
      if (this.wall && !this.ledge && (this.touch -= h) <= 0) { // over the edge, or round a corner
        const [nx, nz] = this.wall; if (this.feet > this.top - LEDGE - .3 && this.pace < .3 && !this.over && this.cross(-nx, -nz, this.top)) return;
        if (this.feet > this.top - LEDGE - .3 && v[1] > 0) { v[0] = -nx * 3.4; v[2] = -nz * 3.4; v[1] = Math.min(Math.max(v[1], 2.6), 3.4); this.off = .5; } this.wall = null;
      }
    }
  }
}
