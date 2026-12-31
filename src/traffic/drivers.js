import { MOBILE } from '../shared/detail.js';
import { H } from '../shared/land.js';
import { clamp, lerp } from '../shared/numbers.js';
import { hash } from '../shared/hash.js';
import { filterLane, kerbStop, stopSignals } from '../street/kerb.js';
import { BESIDE, SHY, approach, beside, heed, mind, sight } from './courtesy.js';
import { bearing, bend, later, nth, off, on, outward, spot } from './lane.js';
import { signals } from './signals.js';
import { clearway, insist, meets } from './solid.js';
import { busGap } from './spacing.js';
import { hilliness, model, movingModel } from './vehicleMix.js';
import { shade } from './vehicles.js';
/* Those who drive: where they set out, what holds them up, and how they move. What they look like is in vehicles.js.
   In each step a car gathers in `go` what it wants: no faster than `want`, no farther than `gap` metres, and `aside` metres beside its lane. */

/** After standing this long, a car that nobody sees gives up, so that a queue cannot grow for ever behind it. */
const STOOD = 45;
/** Metres before the end of a street from which drivers sort out who goes first where lanes run together. */
const MERGE = 30;

function paint(m, i) {
  const color = m === 'ambulance' ? [.86, .87, .02] : m === 'guardia' ? [1, 1, 1] : shade(m, hash(i, 9));
  color[0] += (i * 37 % 997) / 57000; // too little to see: its plate and who sits in it
  return color;
}
/** A private car is chosen anew for where it appears: up in the hills more of them are 4WDs. */
function dress(c, x, z) {
  if (c.k !== 'hatch' && c.k !== 'suv' || c.m === 'guardia') return;
  const m = model(c.k, hash(c.serial, 136), hilliness(H, x, z));
  if (m !== c.m) Object.assign(c, { m, c: paint(m, c.serial) });
}
/** The `i`th car of the fleet, with its own look and habits. */
function car(i) {
  const [k, m] = movingModel(i);
  return { k, m, serial: i, c: paint(m, i), e: null, s: 0, v: 6, top: 9.5 + hash(i, 4) * 3, n: null, lane: hash(i, 5) * 12 | 0, x: 0, z: 0, yaw: null, tilt: 0 };
}
/** Out of the rider's sight: far off, or behind. */
function unseen(c, me) {
  const x = c.x - me.x, z = c.z - me.z, d = Math.hypot(x, z);
  return d > 120 || d > 30 && (x * Math.sin(me.yaw) - z * Math.cos(me.yaw)) / d < -.2;
}
const crowds = (list, x, z, room) => list.some(o => Math.hypot(o.x - x, o.z - z) < room);

export class Drivers {
  /** What each street holds just now: only those on a car's own street and the next can lead it. */
  occupied = new Map(); coaches = []; time = 0;
  #room = Infinity; #recount = 0; #fresh = true; #close = []; #near = [];
  /** `streets` a StreetNet, `solids` the Bodies of all that drives, `trams` what the trams' bodies are read from, `phase` the lights. */
  constructor(streets, kinds, solids, trams, phase, hi) {
    Object.assign(this, { streets, kinds, solids, trams, phase });
    this.far = MOBILE?.near ?? (hi ? 460 : 330);
    this.most = MOBILE?.cars ?? (hi ? 180 : 92);
    this.cars = Array.from({ length: this.most }, (_, i) => car(i));
  }
  /** From now on there are up to `n` cars. Those too many stay until they are far off. */
  allow(n) {
    this.most = n;
    while (this.cars.length < n) this.cars.push({ ...car(this.cars.length), x: 1e6 });
  }
  again() { this.coaches = []; this.#fresh = true; for (const c of this.cars) c.e = null; }
  recount() { this.#recount = 0; }
  /** The streets of a tile are gone. */
  drop(t) { for (const c of this.cars) for (const k of ['e', 'n', 'prev']) if (c[k]?.t === t) c[k] = null; }

  // ---- setting out
  /** Lets cars that are far off go, and others set out in their place. */
  fill(me) {
    if (this.time > this.#recount || this.#fresh) { this.#recount = this.time + 1; this.#room = Math.max(4, this.streets.present(me.x, me.z, this.far)); } // quiet quarters have fewer cars than the game can drive
    if (this.streets.all.length) {
      let out = 0;
      for (const c of this.cars) { if (c.e && Math.hypot(c.x - me.x, c.z - me.z) > this.far) c.e = null; if (c.e) out++; }
      for (const c of this.cars) if (!c.e) { if (out < Math.min(this.#room, this.most) && this.start(c, me)) out++; else c.x = 1e6; }
      this.#fresh = false;
    }
    for (const c of this.cars) { c.half = this.kinds[c.m].l / 2; c.w = this.kinds[c.m].w; }
  }
  /** Puts a car on some street. False if no good place was found: no car stands where the rider could see it appear. */
  start(c, me) {
    const fast = me.deck && Math.random() < .75;
    for (let t = 0; t < 14; t++) {
      const e = this.streets.any(Math.random());
      if (!e || e.L < 30 || t < 9 && fast && !e.ys) continue;
      const s = 8 + Math.random() * (e.L - 16), [x, z] = on(e, s, off(e, c.lane));
      if (!this.#vacant(c, x, z, me)) continue;
      dress(c, x, z);
      Object.assign(c, { e, s, n: null, prev: null, yaw: null, v: 5, x, z, shift: 0, stood: 0, unlock: 0, by: null, call: null, filter: 0, from: -1, mind: null, honk: '' });
      return true;
    }
    return false;
  }
  #vacant(c, x, z, me) {
    const d = Math.hypot(x - me.x, z - me.z); if (d > this.far - 40 || d < (this.#fresh ? 24 : MOBILE ? 115 : 170)) return false;
    return !this.cars.some(o => o !== c && o.e && Math.hypot(o.x - x, o.z - z) < 11) && !crowds(this.coaches, x, z, 16) && !crowds(this.trams.bodies, x, z, 10);
  }

  // ---- one step
  /** Trams wait for what is on their track; cars and buses, moving after them, keep out of the trams. */
  bodies() {
    this.solids.clear();
    for (const c of this.cars) if (c.e && c.yaw !== null) this.solids.add({ owner: c, x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw, half: c.half, w: c.w });
    for (const c of this.coaches) for (let o = c; o; o = o.trailer) this.solids.add({ owner: c, x: o.x, y: c.y ?? 0, z: o.z, yaw: o.yaw, half: o.half, w: o.w });
  }
  /** `folk` are the people on foot and on bicycles near the roadway. */
  drive(dt, me, player, folk) {
    this.occupied.clear();
    for (const c of this.cars) if (c.e) this.#enter(c);
    for (const c of this.cars) if (c.e) this.#step(c, dt, me, player, folk);
  }
  #enter(c) { const queue = this.occupied.get(c.e); if (queue) queue.push(c); else this.occupied.set(c.e, [c]); }
  #queue(e) { return this.occupied.get(e) ?? []; }
  #step(c, dt, me, player, folk) {
    c.n ??= this.streets.next(c);
    const L = this.kinds[c.m].l, rem = c.e.L - c.s, go = { want: c.top * c.e.pace, gap: 99, aside: 0 }, here = this.#queue(c.e);
    this.#light(c, rem, go);
    const stop = kerbStop(c, here, me, dt);
    c.responding = c.m === 'ambulance' && this.time % 95 < 32;
    if (c.responding) go.want *= 1.24;
    if (stop) { go.want = Math.min(go.want, stop.limit); go.gap = Math.min(go.gap, stop.gap); }
    c.filter = filterLane(c, here, rem);
    if (c.filter) go.want = Math.min(3.2, go.want);
    const released = c.unlock > 0; // let out of a ring of drivers who all wait for each other (gridlock.js)
    if (!released) { this.#follow(c, rem, go); this.#followBuses(c, go); }
    if (go.gap > .5 && folk.length) go.gap = Math.min(go.gap, this.#yields(c, folk, dt)); // whoever stands at a red light need not look
    this.#leaveBusLane(c);
    this.#heedPlayer(c, dt, me, player, rem, !stop && !c.filter, go);
    if (rem < 14 && c.n) { const [x, z] = outward(c.n); if (x * c.e.dx + z * c.e.dz < .7) go.want = 4.2; }
    const hit = {}, clear = this.#free(c, hit), through = insist(c, clear < .4 && c.v < .3 && go.gap > 1, dt, me) || released; // held by that alone, not by a light or a queue
    if (this.#givesUp(c, through, dt, me)) return;
    c.touching = !through && clear < .4 && clear < go.gap; // held by another's body more than by anything ahead
    if (!through) go.gap = Math.min(go.gap, clear);
    const was = c.v;
    c.v += clamp(Math.min(go.want, approach(go.gap)) - c.v, -8 * dt, 2.6 * dt);
    if (!through && clear <= Math.max(0, c.v) * dt + .02) c.v = 0; // never into another
    c.by = c.v < .3 && !through ? c.touching ? hit.by : go.gap < 1 ? go.by : null : null;
    signals(c, was, dt, stop?.turn ?? (c.from >= 0 ? -Math.sign(c.shift) : bearing(c, rem)));
    stopSignals(c, stop);
    c.s += Math.max(0, c.v) * dt;
    if (c.s >= c.e.L && !this.#nextStreet(c, me)) return;
    this.#move(c, dt, stop, go.aside, through);
    if (c.k === 'moto') c.tilt = lerp(c.tilt, clamp(Math.atan(c.v * c.turnRate / 9.81), -.37, .37), Math.min(1, dt * 6));
    else settle(c, was, L, dt);
  }

  // ---- what holds a car up
  /** Whether a car comes to the light at the end of its street within `far` metres, and it is not green. */
  #facesLight(c, rem, far) { return c.e.L > 34 && !c.e.free && this.phase[c.e.ax] !== 2 && rem > c.e.halt - 1 && rem < c.e.halt + far; }
  #light(c, rem, go) {
    if (!this.#facesLight(c, rem, 42)) return;
    const line = rem - c.e.halt - this.kinds[c.m].l / 2;
    if (this.phase[c.e.ax] === 0 || c.v * c.v < 9 * Math.max(.3, line)) go.gap = Math.min(go.gap, line); // at amber, whoever cannot stop calmly drives on
  }
  /** Holds a car to `gap` metres, and notes who it is for. */
  #behind(go, gap, who) { if (gap < go.gap) { go.gap = gap; go.by = who; } }
  /** Those ahead in the same lane, on this street and the next. */
  #follow(c, rem, go) {
    const L = this.kinds[c.m].l;
    for (const edge of [c.e, c.n]) for (const o of this.#queue(edge)) {
      const lane = nth(edge, c.lane);
      if (o === c || o.e !== edge || nth(edge, o.lane) !== lane && o.from !== lane) continue;
      if (edge === c.e && (o.call?.time && !o.call.leaving || c.filter || o.filter) && Math.abs(o.shift - c.shift) > (c.w + o.w) / 2 + .13) continue; // there is room to pass
      const distance = edge === c.e ? o.s - c.s : rem + o.s;
      if (distance > 0) this.#behind(go, distance - (L + this.kinds[o.m].l) / 2 - 1.6, o);
    }
    this.#merge(c, rem, go);
  }
  /** Where lanes run together at the end of a street, the one ahead goes first. Side by side into one lane, each would
      stand in the other's way. */
  #merge(c, rem, go) {
    if (!c.n || rem > MERGE) return;
    const lane = nth(c.e, c.lane), into = nth(c.n, c.lane);
    for (const o of this.#queue(c.e)) {
      if (o === c || o.e !== c.e || o.n !== c.n || nth(c.e, o.lane) === lane || nth(c.n, o.lane) !== into) continue;
      if (o.s < c.s || o.s === c.s && o.serial > c.serial) continue;
      this.#behind(go, o.s - c.s - (this.kinds[c.m].l + this.kinds[o.m].l) / 2 - 1.6, o);
    }
  }
  #followBuses(c, go) {
    const { l, w } = this.kinds[c.m];
    for (const bus of this.coaches) {
      if (Math.abs((bus.y ?? c.y ?? 0) - (c.y ?? bus.y ?? 0)) > 3) continue; // on another level
      this.#behind(go, busGap(c, bus, l, w), bus);
      if (bus.trailer) this.#behind(go, busGap(c, bus.trailer, l, w), bus);
    }
  }
  /** The gap a car keeps to people on a crossing and to cyclists, wherever its lane leads next. */
  #yields(c, folk, dt) {
    const { l: L, w } = this.kinds[c.m], near = this.#near, far = 9 + L / 2 + c.v * c.v / 6; near.length = 0;
    for (const f of folk) if (Math.abs(f.x - c.x) < far + 8 && Math.abs(f.z - c.z) < far + 8 && !(f.bike && c.held > 10 && f.vx * f.vx + f.vz * f.vz < .1)) near.push(f);
    if (!near.length || c.yaw === null) { c.held = 0; return Infinity; }
    const way = [];
    for (let d = L / 2; d < far; d += 1.5) { const p = later(c, d); if (!p) break; way.push(p); }
    const gap = heed(way, L / 2, w / 2, c.v, near);
    c.held = gap < 2 && c.v < .5 ? (c.held ?? 0) + dt : c.held > 10 && c.v < 2 ? c.held : 0;
    return gap;
  }
  /** Metres a car may go on its way before its box would meet another vehicle. */
  #free(c, hit) {
    const { l, w } = this.kinds[c.m], half = l / 2, reach = 1.2 + c.v * c.v / 7, others = this.solids.near(c.x, c.z, c.y ?? 0, reach + 14, c, this.#close);
    if (!others.length || c.yaw === null) return Infinity;
    return clearway({ x: c.x, z: c.z, yaw: c.yaw, half, w }, d => { const p = later(c, d); return p && { x: p.x, z: p.z, yaw: Math.atan2(-p.dx, -p.dz), half, w }; }, others, reach, hit);
  }
  /** Out of sight, a car that is stuck for good, or long in a jam, or in the way of a tram, simply leaves. Nobody drives through anybody there. */
  #givesUp(c, through, dt, me) {
    c.blocksTram = c.tramWaits && c.v < 1 ? (c.blocksTram ?? 0) + dt : 0; c.tramWaits = false;
    c.stood = c.v < .5 && !c.call ? (c.stood ?? 0) + dt : 0;
    if (!(through || c.blocksTram > 3 || c.stood > STOOD) || !unseen(c, me)) return false;
    c.through = c.blocksTram = c.stood = 0;
    const q = this.occupied.get(c.e); q?.splice(q.indexOf(c), 1);
    c.e = null; c.x = 1e6;
    return true;
  }

  // ---- changing lanes
  /** Moves a car to lane `to`: from here on it is counted there, and `shift` is what it still has to cross. */
  #change(c, to) { const mine = nth(c.e, c.lane); c.from = mine; c.shift = (c.shift ?? 0) + c.e.lan[mine] - c.e.lan[to]; c.lane += to - mine; }
  /** The others on a car's street that are in lane `to`, or about to leave it. */
  #inLane(c, to) { return this.#queue(c.e).filter(q => q !== c && q.e === c.e && (nth(c.e, q.lane) === to || q.from === to)); }
  /** A bus lane is for buses and taxis. Who came round the corner into one moves over as soon as there is room. */
  #leaveBusLane(c) {
    if (!(c.e.bus >= 0) || c.k === 'taxi' || nth(c.e, c.lane) !== c.e.bus || c.from >= 0 || c.s <= bend(c.e)) return;
    const to = beside(c.e.bus, c.e.lan.length), L = this.kinds[c.m].l;
    if (!this.#inLane(c, to).some(q => Math.abs(q.s - c.s) < (L + this.kinds[q.m].l) / 2 + 4)) this.#change(c, to);
  }
  /** The nearest lane on that side, if nobody is in it or about to be; else -1. */
  #bay(c, side) {
    const o = off(c.e, c.lane), lan = c.e.lan, L = this.kinds[c.m].l; let to = -1;
    lan.forEach((v, i) => { if ((v - o) * side > 1.5 && (to < 0 || (v - lan[to]) * side < 0)) to = i; });
    if (to < 0 || crowds(this.coaches, c.x, c.z, 18)) return -1;
    const taken = this.#inLane(c, to).some(q => { const d = q.s - c.s, room = (L + this.kinds[q.m].l) / 2; return d < room + 5 && d > -room - 3 - Math.max(0, q.v - c.v) * 2.5; });
    return taken ? -1 : to;
  }
  /** The player: see courtesy.js. Only who is close has to think about it. `may`: whether the car is free to change lanes. */
  #heedPlayer(c, dt, me, player, rem, may, go) {
    c.honk = '';
    if (Math.abs(me.x - c.x) + Math.abs(me.z - c.z) >= 60 || Math.abs((c.y ?? me.y) - me.y) >= 3 || c.yaw === null || me.h >= 1.3) return;
    const { l: L, w } = this.kinds[c.m], o = off(c.e, c.lane), mine = nth(c.e, c.lane), them = sight(c, me, player.length, player.width), left = this.#bay(c, -1), right = this.#bay(c, 1);
    const theirs = to => Math.abs(them.side - (c.e.lan[to] - o) + (c.shift ?? 0)) < w / 2 + them.wide + .3 && them.ahead > -7;
    const settled = Math.abs(c.shift ?? 0) < .8 && !(c.prev && c.s < bend(c.e)), open = to => settled && to >= 0 && !theirs(to);
    const around = {
      lights: this.#facesLight(c, rem, 30), rem: rem - c.e.halt, room: [left < 0 ? SHY : BESIDE, right < 0 ? SHY : BESIDE], lanes: [open(left), open(right)],
      queue: this.#queue(c.e).some(q => q !== c && q.v < 2 && nth(c.e, q.lane) === mine && q.s - c.s > them.ahead && q.s - c.s < them.ahead + 12),
    };
    const does = mind(c, them, L, w, dt, around, me.yield);
    go.gap = Math.min(go.gap, does.gap); go.want = Math.min(go.want, does.limit); go.aside = does.shift; c.honk = does.honk;
    if (does.turn && may) this.#change(c, does.turn < 0 ? left : right);
  }

  // ---- moving
  /** At the end of its street a car goes on into the next, or starts anew elsewhere. False if it found no place. */
  #nextStreet(c, me) {
    c.call = null; c.filter = 0; c.from = -1;
    if (c.n) { c.s -= c.e.L; c.prev = c.e; c.e = c.n; c.n = this.streets.next(c); this.#enter(c); return true; }
    c.e = null; if (this.start(c, me)) return true;
    c.x = 1e6; return false;
  }
  /** Along its lane, and sideways no faster than the wheels allow, with the nose following. */
  #move(c, dt, stop, aside, through) {
    const { p, turns } = spot(c), before = c.shift ?? 0, aim = turns ? 0 : stop?.shift ?? (c.filter || aside), pace = stop ? Math.min(1.7, c.v * .56) : Math.min(1.5, .25 + c.v * .22);
    const run = Math.hypot(p[2], p[3]) || 1, nx = -p[3] / run, nz = p[2] / run;
    c.shift = before + clamp((aim - before) * 2.2, -pace, pace) * dt;
    if (c.shift !== before && !through && c.yaw !== null && this.#meetsBeside(c, p, nx, nz, before)) c.shift = before;
    if (c.from >= 0 && Math.abs(c.shift) < .7) c.from = -1;
    const slip = dt > 0 && c.v > .5 ? (c.shift - before) / dt / Math.max(2, c.v) : 0;
    c.x = p[0] + nx * c.shift; c.z = p[1] + nz * c.shift;
    const yaw = Math.atan2(-(p[2] / run + nx * slip), -(p[3] / run + nz * slip));
    if (c.yaw === null) c.yaw = yaw;
    c.turnRate = Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * 14;
    c.yaw += c.turnRate * Math.min(dt, 1 / 14);
  }
  /** Whether moving over would bring a car into another one. */
  #meetsBeside(c, p, nx, nz, before) {
    const { l, w } = this.kinds[c.m], at = s => ({ x: p[0] + nx * s, z: p[1] + nz * s, yaw: c.yaw, half: l / 2, w }), now = at(before), to = at(c.shift);
    return this.solids.near(c.x, c.z, c.y ?? 0, 16, c, this.#close).some(o => meets(now, to, o, .05));
  }
}
/** The front wheels point where the car goes, and the nose dips on the brakes. */
function settle(c, was, L, dt) {
  const turnTo = c.v > .4 ? clamp(-Math.atan(L * .6 * c.turnRate / Math.max(2, c.v)), -.6, .6) : c.steering ?? 0;
  c.steering = lerp(c.steering ?? 0, turnTo, Math.min(1, dt * 7));
  c.nod = lerp(c.nod ?? 0, dt > 0 ? clamp((c.v - was) / dt * .0035, -.02, .01) : 0, Math.min(1, dt * 5));
}
