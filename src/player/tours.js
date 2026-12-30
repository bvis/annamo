/* Guided tours: which stop comes next, and the way there. The routes are made by tools/world/build_tours.py. */
export const ARRIVE = 38; // metres from a stop that count as being there
/** A tour under way. `saved` is what `state` gave last time. */
export class Guide {
  constructor(tours = [], saved = null) {
    this.tours = tours; this.tour = null; this.at = 0;
    const t = saved && tours.find(q => q.id === saved.id);
    if (t && saved.at >= 0 && saved.at < t.stops.length) { this.tour = t; this.at = saved.at | 0; }
  }
  get on() { return !!this.tour; }
  get state() { return this.tour ? { id: this.tour.id, at: this.at } : null; }
  /** The stop ahead, as a waypoint. */
  get stop() {
    if (!this.tour) return null; const [name, x, z] = this.tour.stops[this.at];
    return { name, x, z, tour: this.tour.id, step: `${this.at + 1}/${this.tour.stops.length}` };
  }
  /** The streets from the last stop to the one ahead, [x, z, x, z, ...]; none on the way to the first. */
  get leg() { return this.tour && this.at ? this.tour.legs[this.at - 1] : null; }
  start(id, at = 0) { this.tour = this.tours.find(t => t.id === id) ?? null; this.at = this.tour ? Math.max(0, Math.min(this.tour.stops.length - 1, at)) : 0; return this.stop; }
  end() { this.tour = null; this.at = 0; }
  /** Call as the rider moves. On reaching the stop ahead: { name, note, done, next, sight }, and the stop after it is ahead. */
  step(x, z, reach = ARRIVE) {
    const s = this.stop; if (!s || Math.hypot(s.x - x, s.z - z) > reach) return null;
    const t = this.tour, note = t.stops[this.at][3] ?? '', done = this.at === t.stops.length - 1, label = s.step, [, , , , X = s.x, Z = s.z] = t.stops[this.at], sight = { x: X, z: Z };
    if (done) this.end(); else this.at++;
    return { name: s.name, note, label, done, tour: t, next: this.stop, sight };
  }
}
/** The stop of a tour that is nearest to a place; the last one only counts where the tour does not end as it began. */
export function nearestStop(tour, x, z) {
  let b = 0, d = Infinity; tour.stops.slice(0, -1).forEach(([, a, c], i) => { const q = Math.hypot(a - x, c - z); if (q < d) { d = q; b = i; } }); return b;
}
/** Which way a leg sets off, as a rider's heading. */
export function heading(leg, far = 25) {
  if (!leg || leg.length < 4) return null; const [x, z] = leg; let i = 2; while (i + 2 < leg.length && Math.hypot(leg[i] - x, leg[i + 1] - z) < far) i += 2;
  return Math.atan2(leg[i] - x, z - leg[i + 1]);
}
/** How far `me` is from a leg, a list of x and z in turn. Without a leg it is endless. */
export function offRoute(leg, me) {
  if (!leg) return Infinity;
  let near = Infinity;
  for (let i = 0; i < leg.length; i += 2) {
    const j = Math.max(0, i - 2), dx = leg[i] - leg[j], dz = leg[i + 1] - leg[j + 1];
    const t = Math.min(1, Math.max(0, ((me.x - leg[j]) * dx + (me.z - leg[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    near = Math.min(near, Math.hypot(leg[j] + dx * t - me.x, leg[j + 1] + dz * t - me.z));
  }
  return near;
}
