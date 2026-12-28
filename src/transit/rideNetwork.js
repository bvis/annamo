import { SHAPES, boardWait, busFrames, lastInside, namer, place, sidesOf, stopAhead, stopIndex, tidy } from './rideLogic.js';
import { boardable } from './operators.js';
import { transitNow } from './transitClock.js';
/* What a rider can take: the stops, the buses and trams near by, and when the next ones come. */
const ROWS = 4;
export class RideNetwork {
  constructor({ traffic, tiles, me, metro, names }) { Object.assign(this, { traffic, me, metro, names, indexes: null }); this.open = (x, z) => tiles.open(x, z); }
  net(kind) { return kind === 'tram' ? this.traffic.trams.network : this.traffic.transit.network; }
  /** One way that a line runs. */
  pattern(kind, i) { const [op, line, path, dist, names] = this.net(kind).data.patterns[i]; return { op, line, path, dist, names }; }
  /** The last stop inside the map, seen from stop `from` on. */
  last(kind, pattern, from) { return lastInside(this.net(kind), pattern, from, this.open); }
  /** All stops by name and place, once the timetables are there. */
  index() {
    if (this.indexes) return this.indexes;
    const nets = { bus: this.net('bus'), tram: this.net('tram') }; if (!nets.bus || !nets.tram) return null;
    const named = namer(this.names), of = net => { const i = stopIndex(net, named, this.open); i.of = new Map(i.stops.flatMap(s => s.refs.map(r => [r.join(), s]))); return i; };
    return this.indexes = { bus: of(nets.bus), tram: of(nets.tram) };
  }
  stopName(net, pattern, i) { const own = this.pattern(net, pattern).names?.[i]; return typeof own === 'string' ? tidy(own) : this.index()?.[net].of.get(pattern + ',' + i)?.name || 'Next stop'; }
  metroNear(x, z) { return [...new Set(this.metro.filter(m => m[4] !== 'tram' && Math.hypot(m[0] - x, m[1] - z) < 160).flatMap(m => m[3]))].sort().join(', '); }

  /** Buses and trams that stand or drive near: what they are and where their parts are. */
  vehicles() {
    const found = [], { transit, trams } = this.traffic;
    for (const [id, c] of transit.vehicles) {
      if (c.yaw === undefined || c.y === undefined || !boardable(c.run.op)) continue;
      const bendy = c.m === 'bendy' && c.trailer?.yaw != null; // its rear has not been placed yet otherwise
      found.push({ id, kind: bendy ? 'bendy' : 'bus', net: 'bus', line: c.run.number, run: c.run, c, x: c.x, z: c.z, door: c.door ?? 0, v: c.v ?? 0, frames: busFrames(c, bendy) });
    }
    for (const run of trams.runs()) {
      const train = trams.fleet.get(run.id); if (!train?.frames?.length) continue;
      const d = trams.driven.get(run.id), { x, z } = train.frames[2];
      found.push({ id: run.id, kind: 'tram', net: 'tram', line: run.number, run: d?.run ?? run, c: d, train, x, z, door: d ? d.door : run.speed ? 0 : 1, v: d ? d.v : run.speed, frames: train.frames });
    }
    return found;
  }
  /** Where the vehicle being ridden is, or null while it is not there. */
  current({ id, net, kind, c }) {
    const { transit, trams } = this.traffic;
    if (net === 'bus') return transit.vehicles.get(id) !== c || c.yaw === undefined ? null : { frames: busFrames(c, kind === 'bendy', c.y ?? this.me.gy) };
    const train = trams.fleet.get(id); return train?.frames?.length ? { frames: train.frames, train } : null;
  }
  /** The stop where a ride on this vehicle would end: the last one inside the map. */
  ends(v) { return this.last(v.net, v.run.pattern, stopAhead(this.pattern(v.net, v.run.pattern).dist, v.c?.s ?? v.run.s)); }
  /** Its door nearest to the rider, `out` metres before it: how far off, where along the vehicle and on which side. */
  door(v, out = 0) {
    const { doors, half } = SHAPES[v.kind]; let best = null;
    for (const a of doors) for (const side of sidesOf(v.kind)) { const q = place(v.frames, a, side * (half + out)), d = Math.hypot(q.x - this.me.x, q.z - this.me.z); if (!best || d < best.d) best = { d, a, side }; }
    return best;
  }

  /** The stop one waits at, if any: on one's own side of the street before one across it. */
  stopHere() {
    const { me } = this, i = this.index(); if (!i || Math.abs(me.v) >= 2.5 || me.deck) return null;
    const ours = q => (me.x - q.x) * q.right[0] + (me.z - q.z) * q.right[1] > -2, off = s => Math.hypot(s.stop.x - me.x, s.stop.z - me.z);
    return ['bus', 'tram'].map(net => ({ net, stop: i[net].near(me.x, me.z, 22, ours) ?? i[net].near(me.x, me.z, 22) })).filter(s => s.stop).sort((a, b) => off(a) - off(b))[0] ?? null;
  }
  /** What comes there next, one row for each line and where it goes, soonest first. */
  arrivals({ net: kind, stop }) {
    const now = transitNow(), seen = new Set(), rows = [];
    // Buses and trams on the streets say themselves how far off they are, late ones included.
    const live = this.vehicles().filter(v => v.c && v.net === kind);
    for (const a of this.net(kind).arrivals(now - 300, stop.refs, 3900)) {
      const { op, line, dist } = this.pattern(kind, a.pattern), last = a.stop < dist.length - 1 ? this.last(kind, a.pattern, a.stop) : a.stop; if (last === a.stop) continue;
      const to = this.stopName(kind, a.pattern, last); if (seen.has(line + to)) continue;
      const v = live.find(v => v.run.pattern === a.pattern && Math.abs(v.run.time[a.stop] - a.at) < 1), wait = boardWait(a, now, dist, v?.c, kind === 'bus'); if (wait === null) continue;
      seen.add(line + to); rows.push({ op, line, to, wait, at: a.at }); if (rows.length === ROWS) break;
    }
    return rows.sort((a, b) => a.wait - b.wait);
  }
  /** Vehicles near a rider who waits keep their doors open for a while. A tram becomes a driven one for it, and an ordinary one again far off. */
  hold(v, waits, dt) {
    const { trams } = this.traffic, d = Math.hypot(v.x - this.me.x, v.z - this.me.z), close = waits && d < 60, bus = v.net === 'bus';
    if (!v.c) { if (close) trams.take(v.run).dwell = 9; return d; }
    const c = v.c, beside = c.door > 0 && (bus ? close && d < 16 : d < 22);
    if (bus) { c.wanted = close; c.dwell = close ? 9 : undefined; }
    c.waited = beside ? (c.waited ?? 0) + dt : 0; c.keepOpen = c.waited > 0 && c.waited < 40;
    if (!bus && d > 260) trams.drop(v.id);
    return d;
  }
  /** The vehicle one can step into now, if any. */
  offer(waits, dt) {
    let offer = null, best = 9;
    for (const v of this.vehicles()) {
      const d = this.hold(v, waits, dt);
      if (v.door > .5 && d < 30 && (v.c?.s ?? v.run.s) < this.pattern(v.net, v.run.pattern).dist[this.ends(v)] - 3) { const l = this.door(v, .1).d; if (l < best) { best = l; offer = v; } }
    }
    return offer;
  }
}
