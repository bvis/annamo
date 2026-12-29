/* The mode "The last van": one orange van drives round town, honking, until the rider runs into it. No page and no drawing here.
   It goes where the courier goes, along the routes of world/courier.json, so it is on streets all over town, also where no
   square of the city is loaded, and never on a highway. */
import { clearway } from '../traffic/solid.js';

export const LENGTH = 5.08, WIDTH = 1.93;
const CRUISE = 6.5, FLEE = 9, BEND = 4; // metres a second: a bicycle makes 12.5 at most
const NEARBY = 45; // metres at which the driver sees who is after it
const FROM = 500, TO = 1200; // metres from the rider at which a hunt begins
const PATIENCE = 2.5, THROUGH = 3; // seconds behind other vehicles, then seconds of pushing past them

/** A route's line as points, without the doors at its ends, which lie on the pavement. */
function points(line) {
  const p = [];
  for (let i = 2; i < line.length - 2; i += 2) {
    const x = line[i], z = line[i + 1], last = p.at(-1);
    if (last && Math.hypot(x - last.x, z - last.z) < .5) continue;
    p.push({ x, z, s: last ? last.s + Math.hypot(x - last.x, z - last.z) : 0 });
  }
  return p;
}

export class LastVan {
  #random;

  /** `plan`: world/courier.json. */
  constructor(plan, random = Math.random) {
    this.#random = random;
    this.routes = Object.entries(plan.routes).map(([k, [, line]]) => {
      const [a, b] = k.split('>').map(Number), p = points(line);
      return { a, b, p, L: p.at(-1)?.s ?? 0 };
    }).filter(r => r.p.length > 1 && r.L > 50);
    Object.assign(this, { x: 0, z: 0, yaw: 0, v: 0, s: 0, shift: 0, route: null, caught: false, honk: '', wait: 2, held: 0, through: 0 });
  }

  /** The place `s` metres along the route. */
  #at(s) {
    const { p, L } = this.route;
    s = Math.max(0, Math.min(L, s));
    let i = 1; while (i < p.length - 1 && p[i].s < s) i++;
    const a = p[i - 1], b = p[i], t = (s - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }
  /** The way the route leads at `s`, a unit vector. Looking a few metres either way rounds the corners. */
  #way(s) {
    const a = this.#at(s - 4), b = this.#at(s + 4), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    return l > .1 ? [dx / l, dz / l] : [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }
  #place() {
    const [dx, dz] = this.#way(this.s);
    const a = this.#at(this.s - 2), b = this.#at(this.s), c = this.#at(this.s + 2);
    this.base = { x: (a.x + b.x + c.x) / 3, z: (a.z + b.z + c.z) / 3, dx, dz };
    this.x = this.base.x - dz * this.shift;
    this.z = this.base.z + dx * this.shift;
    this.yaw = Math.atan2(-dx, -dz);
  }

  /** Sets the van out on some street a good way from (x, z). */
  start(x, z) {
    let best = null, off = Infinity;
    const good = [];
    for (const route of this.routes) for (let s = 0; s < route.L; s += 40) {
      this.route = route;
      const q = this.#at(s), d = Math.hypot(q.x - x, q.z - z);
      if (d >= FROM && d <= TO) good.push({ route, s });
      else if (Math.abs(d - (FROM + TO) / 2) < off) { off = Math.abs(d - (FROM + TO) / 2); best = { route, s }; }
    }
    const { route, s } = good.length ? good[Math.floor(this.#random() * good.length)] : best;
    Object.assign(this, { route, s, shift: 0, v: CRUISE, caught: false, honk: '', wait: 1.5, held: 0, through: 0 });
    this.#place();
  }

  /** At the end of a route another one starts from the same door, rather not straight back. */
  #turnOff() {
    const from = this.route, [dx, dz] = this.#way(from.L);
    const out = this.routes.filter(r => r.a === from.b);
    const ahead = out.filter(r => r.b !== from.a && (r.p[1].x - r.p[0].x) * dx + (r.p[1].z - r.p[0].z) * dz > 0);
    const pool = ahead.length ? ahead : out.length ? out : this.routes;
    this.route = pool[Math.floor(this.#random() * pool.length)];
    this.s = 0;
  }

  /** The box it fills, for other drivers. */
  body(y = 0) { return { owner: this, x: this.x, y, z: this.z, yaw: this.yaw, half: LENGTH / 2, w: WIDTH }; }

  /**
   * One step of `dt` seconds. `rider` is where the hunter is. Where the city is loaded, `lane(x, z, dx, dz)` says how far right
   * the middle of a lane is, and `others` are the vehicles and people it should not drive through.
   */
  step(dt, { rider, lane, others = [] }) {
    this.honk = '';
    if (this.caught) { this.v = 0; return; }
    const near = Math.hypot(rider.x - this.x, rider.z - this.z) < NEARBY;
    const [dx, dz] = this.#way(this.s), [ex, ez] = this.#way(this.s + 12);
    const want = dx * ex + dz * ez < .7 ? BEND : near ? FLEE : CRUISE;
    let free = Infinity;
    if (others.length && this.through <= 0) {
      const now = this.body(), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
      free = clearway(now, d => ({ ...now, x: this.x + fx * d, z: this.z + fz * d }), others, 1.5 + this.v * this.v / 8);
    }
    this.held = free < .5 ? this.held + dt : 0;
    this.through = Math.max(0, this.through - dt);
    if (this.held > PATIENCE) { this.held = 0; this.through = THROUGH; }
    const aim = free < .5 ? 0 : Math.min(want, Math.max(1.5, free * 2));
    this.v += Math.max(-9 * dt, Math.min(3 * dt, aim - this.v));
    this.s += this.v * dt;
    if (this.s >= this.route.L) this.#turnOff();
    const b = this.base, at = lane?.(b.x, b.z, b.dx, b.dz);
    // `at` counts from the line of the route. With no lane known, stay as one is for a while.
    if (at !== null && at !== undefined) this.shift += Math.max(-1.5 * dt, Math.min(1.5 * dt, at - this.shift));
    else this.shift -= this.shift * Math.min(1, dt * .1);
    this.#place();
    this.wait -= dt;
    if (this.wait <= 0) {
      const r = this.#random();
      this.honk = r < .45 ? 'short' : r < .75 ? 'long' : 'angry';
      this.wait = near ? 1.2 + this.#random() * 2.5 : 2.5 + this.#random() * 5.5;
    }
  }

  /** Whether something of radius `r` at (x, z) touches the van. */
  touches(x, z, r) {
    const rx = x - this.x, rz = z - this.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return Math.abs(-rx * s - rz * c) < LENGTH / 2 + r && Math.abs(rx * c - rz * s) < WIDTH / 2 + r;
  }
}

const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** Where something lies, by the compass. x is east, z south. */
export const compass = (dx, dz) => POINTS[Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8];
