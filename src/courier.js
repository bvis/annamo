/* The courier mode: a parcel from one door to another, by street, against the clock. No page and no drawing in here.
   Doors and routes are made by tools/courier.mjs from COURIER in the city's facts.js. */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Metres along a line of points. */
export const span = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
/** Highways, their tunnels and ramps: no parcel comes from there, goes there or passes there. In the squares those roads have
    heights of their own (`ys`). The Rondas round the old town and the Eixample are streets like any other. */
export const highway = (name, ys) => !!ys || /^(ronda (de dalt|(del )?litoral|del mig)|t[úu]nel|nus d|autopista|autov[ií]a|[abc]-\d)/i.test(name ?? '');

export const NEAR = 12; // metres from a door that count as being there
const SLOW = 2.2; // and no faster than this: a parcel is not thrown
const OFFER_DISTANCE = 400; // Refresh after the rider moves to a different area.
const OFFER_RANGES = [[0, 2600], [2600, 5000], [5000, Infinity]];
/** Metres a second a courier makes from door to door, crossings and corners included, and seconds for finding the bell. */
export const PACE = { foot: 2.8, bike: 5.5, scooter: 7.5, car: 7.5 }, BELL = 30;
export const limit = (metres, by) => Math.round((metres / PACE[by] + BELL) / 5) * 5;
const cents = v => Math.round(v * 10) / 10;
/** What a delivery pays: a fee by distance, and up to half as much again for being quick. Late, a third of the fee. */
export const fee = metres => cents(3 + metres / 1000 * 1.5);
export function pay(metres, seconds, allowed) {
  const base = fee(metres); if (seconds > allowed) return { base: cents(base / 3), tip: 0 };
  return { base, tip: cents(base * .5 * clamp((allowed - seconds) / allowed / .4, 0, 1)) };
}
export const clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const euros = v => '€' + v.toFixed(2);

export class Courier {
  #board;
  #random;

  /** `plan`: world/courier.json. `saved`: what `record` gave last time. */
  constructor(plan, saved = null, random = Math.random) {
    this.doors = plan.doors; this.routes = Object.entries(plan.routes).map(([k, [m, line]]) => { const [a, b] = k.split('>').map(Number); return { from: this.doors[a], to: this.doors[b], m, line }; });
    this.record = { done: 0, earned: 0, best: {}, ...(saved ?? {}) }; this.job = null;
    this.#random = random;
  }
  get on() { return !!this.job; }
  get carrying() { return !!this.job?.by; }
  /** The door to go to now. */
  get goal() { const j = this.job; return j ? j.by ? j.to : j.from : null; }
  /** The streets to follow with the parcel, [x, z, x, z, ...]. */
  get leg() { return this.carrying ? this.job.line : null; }
  get left() { return this.carrying ? this.job.allowed - this.job.t : null; }
  key(r, by) { return `${r.from.name}>${r.to.name}|${by}`; }
  best(r, by) { return this.record.best[this.key(r, by)] ?? null; }
  /** One random route in each distance range, from nearby doors with routes in that range. */
  offers(x, z) {
    const previous = this.#board;
    if (previous && !previous.refresh && Math.hypot(x - previous.x, z - previous.z) < OFFER_DISTANCE) return previous.routes;
    const near = [...this.doors].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    const routes = [];
    for (const [min, max] of OFFER_RANGES) {
      const matching = this.routes.filter(r => r.m >= min && r.m < max);
      if (!matching.length) continue;
      const pickups = new Set(matching.map(r => r.from));
      const nearest = near.filter(door => pickups.has(door)).slice(0, 4);
      let pool = matching.filter(r => nearest.includes(r.from));
      const fresh = pool.filter(r => !previous?.routes.includes(r));
      if (fresh.length) pool = fresh;
      const distinct = pool.filter(r => !routes.some(offer => offer.from === r.from));
      if (distinct.length) pool = distinct;
      routes.push(pool[Math.floor(this.#random() * pool.length)]);
    }
    this.#board = { x, z, routes };
    return routes;
  }
  more() {
    if (this.#board) this.#board.refresh = true;
  }
  take(route) { this.job = { ...route, t: 0, by: null, allowed: null }; }
  drop() { this.job = null; }
  /** With a parcel one goes on as one set out, or on foot. */
  may(by) { return !this.job ? true : by === 'aranya' || by === 'glider' ? false : !this.job.by || by === this.job.by || by === 'foot'; }
  /** Call as time passes, above ground and below. */
  tick(dt) { if (this.carrying) this.job.t += dt; }
  /** Call as the rider moves: { got } on picking up, { paid } on delivering, { stop } when only the speed is in the way. */
  step(x, z, v, by) {
    const j = this.job, g = this.goal; if (!g || Math.hypot(g.x - x, g.z - z) > NEAR) return null;
    if (Math.abs(v) > SLOW) return { stop: true };
    if (!j.by) { if (!PACE[by]) return null; j.by = by; j.t = 0; j.allowed = limit(j.m, by); return { got: j }; }
    const { base, tip } = pay(j.m, j.t, j.allowed), sum = cents(base + tip), k = this.key(j, j.by), late = j.t > j.allowed, was = this.record.best[k], record = !late && (was === undefined || j.t < was);
    if (record) this.record.best[k] = Math.round(j.t); this.record.done++; this.record.earned = cents(this.record.earned + sum); this.job = null;
    this.more();
    return { paid: j, sum, tip, late, record: record && was !== undefined };
  }
}
