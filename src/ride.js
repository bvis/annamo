/* On the buses and trams: waiting at a stop, stepping in, the ride itself and stepping out. */
import { BUSES, TRAM } from '#city/facts';
import { THREE, clamp } from './util.js';
import { drive } from './travel.js';
import { CROWD, Walkers } from './crowd.js';
import { SIT, WAIT, PHONE, variants } from './poses.js';
import { advance, transitNow } from './transitClock.js';
import { PACE, SHAPES, boardWait, boardable, doorAt, lastInside, namer, place, stopIndex, tidy, walkIn } from './rideLogic.js';
import { buildCabin } from './rideCabin.js';

const colorOf = (kind, op) => kind === 'tram' ? TRAM.mark : BUSES.mark(op);
const minutes = s => s < 45 ? 'now' : Math.round(s / 60) + ' min';

export function makeRide({ scene, traffic, tiles, me, hi, say, sound, metro, names, el, onBoard, onLeave, onSkip, travelFoot }) {
  let seen = 0, here = null, offer = null, on = null, T = 0, indexes = null, look = 0, walkers = null, listed = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), A = new THREE.Vector3();
  const open = (x, z) => tiles.open(x, z);
  const networks = () => ({ bus: traffic.transit.network, tram: traffic.trams.network });
  function index() {
    const n = networks(); if (!n.bus || !n.tram) return null;
    if (!indexes) {
      const named = namer(names);
      indexes = { bus: stopIndex(n.bus, named, open), tram: stopIndex(n.tram, named, open) };
      for (const i of Object.values(indexes)) i.of = new Map(i.stops.flatMap(s => s.refs.map(r => [r.join(), s])));
    }
    return indexes;
  }
  const stopName = (kind, pattern, i) => { const own = networks()[kind].data.patterns[pattern][4]?.[i]; return typeof own === 'string' ? tidy(own) : index()?.[kind].of.get(pattern + ',' + i)?.name || 'Next stop'; };
  const metroNear = (x, z) => [...new Set(metro.filter(m => m[4] !== 'tram' && Math.hypot(m[0] - x, m[1] - z) < 160).flatMap(m => m[3]))].sort().join(', ');

  /** Buses and trams that stand or drive near: what they are and where their parts are. */
  function vehicles() {
    const found = [];
    for (const [id, c] of traffic.transit.vehicles) {
      if (c.yaw === undefined || c.y === undefined || !boardable(c.run.op)) continue;
      const bendy = c.m === 'bendy' && c.trailer?.yaw != null, t = c.trailer;
      found.push({ id, kind: bendy ? 'bendy' : 'bus', net: 'bus', line: c.run.number, run: c.run, c, x: c.x, z: c.z, door: c.door ?? 0, v: c.v ?? 0,
        frames: bendy ? [{ from: -3.5, to: 5.8, mid: 0, x: c.x, y: c.y, z: c.z, yaw: c.yaw }, { from: -11.7, to: -3.5, mid: -7.77, x: t.x, y: t.y ?? c.y, z: t.z, yaw: t.yaw }] : [{ from: -5.8, to: 5.8, mid: 0, x: c.x, y: c.y, z: c.z, yaw: c.yaw }] });
    }
    for (const run of traffic.trams.runs()) {
      const train = traffic.trams.fleet.get(run.id); if (!train?.frames?.length) continue;
      const d = traffic.trams.driven.get(run.id), mid = train.frames[2];
      found.push({ id: run.id, kind: 'tram', net: 'tram', line: run.number, run: d?.run ?? run, c: d, train, x: mid.x, z: mid.z, door: d ? d.door : run.speed ? 0 : 1, v: d ? d.v : run.speed, frames: train.frames });
    }
    return found;
  }
  /** The stop where a ride on this vehicle would end: the last one inside the map. */
  const ends = v => { const net = networks()[v.net], dist = net.data.patterns[v.run.pattern][3], s = v.c?.s ?? v.run.s; let i = 0; while (i < dist.length - 1 && dist[i] < s - 3) i++; return lastInside(net, v.run.pattern, i, open); };
  const distance = v => Math.min(...SHAPES[v.kind].doors.flatMap(a => (v.kind === 'tram' ? [-1, 1] : [1]).map(side => { const q = place(v.frames, a, side * (SHAPES[v.kind].half + .1)); return Math.hypot(q.x - me.x, q.z - me.z); })));

  /* ---- waiting ---- */
  function panel() {
    const i = index(); if (!i) return;
    const slow = Math.abs(me.v) < 2.5 && !me.deck;
    here = slow ? [i.bus, i.tram].map((s, k) => { const stop = s.near(me.x, me.z, 22, q => (me.x - q.x) * q.right[0] + (me.z - q.z) * q.right[1] > -2) ?? s.near(me.x, me.z, 22); return stop && { stop, net: k ? 'tram' : 'bus' }; }).filter(Boolean).sort((a, b) => Math.hypot(a.stop.x - me.x, a.stop.z - me.z) - Math.hypot(b.stop.x - me.x, b.stop.z - me.z))[0] ?? null : null;
    if (!here) return void (el.stop.hidden = true);
    const now = transitNow(), net = networks()[here.net], seenLines = new Set(), rows = [];
    // Buses and trams on the streets say themselves how far off they are, late ones included.
    const live = vehicles().filter(v => v.c && v.net === here.net);
    for (const a of net.arrivals(now - 300, here.stop.refs, 3900)) {
      const [op, line, , dist] = net.data.patterns[a.pattern]; if (a.stop >= dist.length - 1) continue;
      const last = lastInside(net, a.pattern, a.stop, open); if (last === a.stop) continue;
      const to = stopName(here.net, a.pattern, last); if (seenLines.has(line + to)) continue;
      const v = live.find(v => v.run.pattern === a.pattern && Math.abs(v.run.time[a.stop] - a.at) < 1);
      const wait = boardWait(a, now, dist, v?.c, here.net === 'bus'); if (wait === null) continue;
      seenLines.add(line + to); rows.push({ op, line, to, wait, at: a.at }); if (rows.length === 4) break;
    }
    rows.sort((a, b) => a.wait - b.wait);
    el.stop.hidden = false; el.stopName.textContent = here.stop.name || 'Stop';
    const text = JSON.stringify(rows.map(r => [r.line, r.to, minutes(r.wait)]));
    if (el.rows.dataset.text === text) return;
    el.rows.dataset.text = text;
    el.rows.replaceChildren(...rows.map(r => {
      const b = document.createElement('button'); b.type = 'button';
      const mark = document.createElement('i'); mark.textContent = r.line; mark.style.background = colorOf(here.net, r.op);
      const to = document.createElement('span'); to.textContent = r.to;
      const wait = document.createElement('small'); wait.textContent = r.wait > 45 ? r.at - now > 45 ? `${minutes(r.wait)} · skip` : minutes(r.wait) : 'now';
      b.append(mark, to, wait); b.setAttribute('aria-label', `Line ${r.line} to ${r.to}, ${minutes(r.wait)}. Skip the wait`);
      b.onclick = () => { b.blur(); const jump = r.at - transitNow() - 12; if (jump > 0) { advance(jump); onSkip(jump); say(`Line ${r.line} is coming`, 'Step in when its doors open'); } };
      return b;
    }));
    if (!rows.length) el.rows.textContent = 'No more services for now';
  }
  /** While on foot in the street: who may be boarded, and which vehicles wait for it. */
  function street(dt) {
    offer = null; let best = 9;
    for (const v of vehicles()) {
      const d = Math.hypot(v.x - me.x, v.z - me.z), close = d < 60 && !!here;
      if (v.net === 'bus') { v.c.wanted = close; v.c.dwell = close ? 9 : undefined; v.c.waited = close && v.c.door > 0 && d < 16 ? (v.c.waited ?? 0) + dt : 0; v.c.keepOpen = v.c.waited > 0 && v.c.waited < 40; }
      else if (close && !v.c) { const c = traffic.trams.take(v.run); c.dwell = 9; }
      else if (v.c) { v.c.waited = v.c.door > 0 && d < 22 ? (v.c.waited ?? 0) + dt : 0; v.c.keepOpen = v.c.waited > 0 && v.c.waited < 40; if (d > 260) traffic.trams.drop(v.id); }
      if (v.door > .5 && d < 30 && (v.c?.s ?? v.run.s) < networks()[v.net].data.patterns[v.run.pattern][3][ends(v)] - 3) { const l = distance(v); if (l < best) { best = l; offer = v; } }
    }
    el.board.hidden = !offer;
    if (offer) el.boardText.textContent = `Get on ${offer.line} to ${stopName(offer.net, offer.run.pattern, ends(offer))}`;
  }

  /* ---- aboard ---- */
  function board(v = offer) {
    if (on || !v) return false;
    let c = v.c; if (v.net === 'tram') { c = traffic.trams.take(v.run); c.dwell = 9; c.door ||= 1; c.v = 0; c.nextStop = null; c.boardTime = 2; }
    const shape = SHAPES[v.kind], sides = v.kind === 'tram' ? [-1, 1] : [1];
    let door = shape.doors[0], side = 1, best = 1e9;
    for (const a of shape.doors) for (const s of sides) { const q = place(v.frames, a, s * shape.half), d = Math.hypot(q.x - me.x, q.z - me.z); if (d < best) { best = d; door = a; side = s; } }
    const net = networks()[v.net], [, , path, dist] = net.data.patterns[v.run.pattern];
    // The last stop inside the map ends the ride.
    let from = 0; while (from < dist.length - 1 && dist[from] < c.s - 3) from++;
    c.ridden = true; c.keepOpen = false; c.terminal = lastInside(net, v.run.pattern, from, open);
    travelFoot();
    on = { id: v.id, net: v.net, kind: v.kind, line: v.line, run: v.run, c, path, a: door, u: side * (shape.half - .2), side, sit: false, you: { yaw: -side * Math.PI / 2, v: 0, travel: 'foot' }, stride: 0, stopped: true, last: 0, inside: true, cabin: buildCabin(scene, v.kind), riders: [] };
    me.aboard = true; me.v = 0; offer = null; here = null; el.stop.hidden = el.board.hidden = true; seen = 0;
    let seed = 0; for (const ch of String(v.id)) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    const rnd = () => (seed = (seed * 7919 + 13) % 9973) / 9973;
    for (const a of shape.seats) for (const s of [-1, 1]) if (rnd() < .38) on.riders.push({ a: a + .02, u: s * (shape.half - .36), h: 0, pose: SIT, seed: rnd() });
    for (const d of shape.doors.slice(1)) if (rnd() < .7) on.riders.push({ a: d + (rnd() - .5), u: -.62 * (rnd() < .5 ? -1 : 1), h: rnd() * 6, pose: rnd() < .4 ? PHONE : WAIT, seed: rnd() });
    on.riders.push({ a: shape.to - .75, u: -.55, h: 0, pose: SIT, seed: .5 });
    if (!walkers && CROWD.list.length) walkers = new Walkers(scene, hi);
    onBoard(on); say(`Line ${on.line} to ${stopName(on.net, on.run.pattern, c.terminal)}`, 'Space to sit down, L for the stops, walk out to get off', 5200);
    return true;
  }
  /** Out: onto the street beside a door, or wherever `to` says. */
  function leave(side = 1, stay = false) {
    if (!on) return false;
    const v = current(), shape = SHAPES[on.kind];
    if (!stay && v) {
      const a = shape.doors.reduce((b, d) => Math.abs(d - on.a) < Math.abs(b - on.a) ? d : b), q = place(v.frames, a, side * (shape.half + 1.3));
      Object.assign(me, { x: q.x, z: q.z, yaw: -q.yaw + side * Math.PI / 2, v: 0, gy: q.y });
    }
    const c = on.c; c.ridden = false; c.inside = false; c.keepOpen = false; c.terminal = undefined;
    if (v?.train) v.train.inside = false;
    sound.stopVoice(null); on.cabin.dispose(); walkers?.begin(0, 0); walkers?.end(); on = null; me.aboard = false; me.v = 0; el.bar.hidden = el.list.hidden = true; listed = false; onLeave();
    return true;
  }
  function current() {
    if (!on) return null;
    if (on.net === 'bus') { const c = on.c, bendy = on.kind === 'bendy', t = c.trailer;
      return traffic.transit.vehicles.get(on.id) !== c || c.yaw === undefined ? null : { frames: bendy ? [{ from: -3.5, to: 5.8, mid: 0, x: c.x, y: c.y, z: c.z, yaw: c.yaw }, { from: -11.7, to: -3.5, mid: -7.77, x: t.x, y: t.y ?? c.y, z: t.z, yaw: t.yaw }] : [{ from: -5.8, to: 5.8, mid: 0, x: c.x, y: c.y ?? me.gy, z: c.z, yaw: c.yaw }] }; }
    const train = traffic.trams.fleet.get(on.id); return train?.frames?.length ? { frames: train.frames, train } : null;
  }
  const upcoming = () => { const dist = on.run.dist; let i = 0; while (i < dist.length - 1 && dist[i] < on.c.s - 2) i++; return Math.min(i, on.c.terminal); };
  /** The stops still ahead; choosing one skips to it. */
  function list(show = !listed) {
    listed = show && !!on; el.list.hidden = !listed; if (!listed) return;
    const next = upcoming(), rows = [];
    for (let k = next + (on.stopped ? 1 : 0); k <= on.c.terminal; k++) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = stopName(on.net, on.run.pattern, k);
      const s = document.createElement('small'); s.textContent = minutes(Math.max(0, on.run.dist[k] - on.c.s) / PACE); // a ridden one does not wait for its timetable b.append(s);
      b.onclick = () => { b.blur(); skipTo(k); }; rows.push(b);
    }
    el.listRows.replaceChildren(...rows);
    if (!rows.length) el.listRows.textContent = 'This is the last stop';
  }
  async function skipTo(k) {
    if (!on) return; list(false);
    const { c, run } = on, seconds = Math.max(0, run.time[k] - run.time[upcoming()] - 10);
    advance(seconds); onSkip(seconds, true);
    Object.assign(c, { s: Math.max(c.s, run.dist[k] - 30), v: 5, nextStop: k, boardTime: 0, door: 0, stuck: 0 });
    if (on.net === 'bus') { c.target = c.s; c.offset = c.yaw = c.rear = undefined; if (c.trailer) c.trailer.yaw = null; }
  }

  function ticket(dt, input, v) {
    const shape = SHAPES[on.kind], c = on.c, sides = c.door > .75 ? on.kind === 'tram' ? [-1, 1] : [1] : [];
    const you = on.you;
    if (on.sit) { you.yaw += input.turn * 2 * dt; you.v = 0; if (input.go > .6) on.sit = false; }
    else {
      drive(you, dt, input.go, input.brake, input.turn, false);
      const s = clamp(you.v, -1.2, 1.7) * dt;
      if (s) { const q = walkIn(shape, on.a, on.u, Math.cos(you.yaw) * s, Math.sin(you.yaw) * s, sides); on.stride += Math.hypot(q.a - on.a, q.u - on.u) / 1.3; on.a = q.a; on.u = q.u; if (q.out) return void leave(q.out); }
    }
    // Doors closing on whoever stands in one.
    if (!sides.length && Math.abs(on.u) > shape.half - .3 && doorAt(shape, on.a) !== undefined) on.u = Math.sign(on.u) * (shape.half - .3);
    c.keepOpen = !on.sit && Math.abs(on.u) > .7 && c.door > 0 && (c.waited = (c.waited ?? 0) + dt) < 30;
    const next = upcoming(), name = stopName(on.net, on.run.pattern, next), end = next >= c.terminal;
    const stopped = c.door > .1;
    if (stopped && !on.stopped) { c.waited = 0; const m = metroNear(me.x, me.z); say(name, end ? 'Last stop. Everybody out' : m ? 'Change for metro ' + m : 'Line ' + on.line); sound.bell(); }
    if (!stopped && on.stopped) { say('Next stop', name); if (!end || on.c.terminal === next) sound.stopVoice(name); }
    if (stopped && !on.stopped && !end) sound.stopVoice(stopName(on.net, on.run.pattern, next + 1), false);
    on.stopped = stopped; on.last = end && stopped && c.v < .3 ? on.last + dt : 0;
    on.cabin.show(on.line, name, colorOf(on.net, on.run.op));
    el.barText.textContent = `${on.line} · ${stopped ? '' : 'Next: '}${name}`;
    el.out.hidden = !sides.length;
    if (on.last > 9) return void leave(on.side);
  }

  /** One step, after the traffic has moved. */
  function step(dt, input, chase) {
    T += dt;
    if (!on) {
      if ((look -= dt) < 0) { look = .25; panel(); street(.25); }
      return;
    }
    const v = current();
    if (!v) { if ((seen += dt) > 4) leave(1, true); return; } // e.g. its model is still loading
    seen = 0;
    ticket(dt, input, v); if (!on) return;
    on.inside = !chase; on.c.inside = on.inside; if (v.train) v.train.inside = on.inside;
    on.frames = v.frames; on.cabin.root.visible = on.inside; on.cabin.pose(v.frames);
    on.cabin.open(on.c.door ?? 0, on.kind === 'tram' ? [-1, 1] : [1]);
    el.bar.hidden = false;
    const floor = SHAPES[on.kind].floor, q = chase ? place(v.frames, on.kind === 'bendy' ? -2 : 0, 0) : place(v.frames, on.a, on.u);
    Object.assign(me, { x: q.x, z: q.z, gy: q.y, y: q.y + floor, yaw: -q.yaw + (chase ? 0 : on.you.yaw), v: on.c.v ?? 0, h: 0, vy: 0, lean: 0, pitch: 0, tilt: 0 });
    if (walkers) {
      walkers.begin(0, 0);
      if (on.inside) for (const r of on.riders) {
        if (Math.hypot(r.a - on.a, r.u - on.u) < .5) continue;
        const p = place(v.frames, r.a, r.u);
        M.compose(P.set(p.x, p.y + floor, p.z), Q.setFromAxisAngle(Y, p.yaw + r.h), ONE);
        walkers.put(Math.floor(r.seed * variants), Math.hypot(r.a - on.a, r.u - on.u), M.elements, T * .1 + r.seed, .8 + .2 * r.seed, r.pose);
      }
      walkers.end();
    }
  }
  /** The eye, inside or behind. */
  function eye(cam, mode, turned) {
    if (!on?.frames) return false;
    const floor = SHAPES[on.kind].floor, yaw = me.yaw + turned.x, pitch = -.06 - turned.y;
    if (mode === 0) {
      const bob = on.sit ? 0 : Math.sin(on.stride * 4 * Math.PI) * Math.min(.03, Math.abs(on.you.v) * .012);
      cam.position.set(me.x, me.y + (on.sit ? 1.16 : 1.62) + bob, me.z);
      cam.lookAt(A.set(me.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y + Math.sin(pitch), me.z - Math.cos(yaw) * Math.cos(pitch)));
      cam.fov = 66;
    } else {
      const d = mode === 1 ? on.kind === 'tram' ? 27 : 15 : 34, h = (mode === 1 ? 6 : 24) + turned.y * d * .5;
      cam.position.set(me.x - Math.sin(yaw) * d, me.y - floor + Math.max(2, h), me.z + Math.cos(yaw) * d);
      cam.lookAt(A.set(me.x, me.y + 1, me.z));
      cam.fov = 58;
    }
    cam.near = .1; cam.updateProjectionMatrix();
    return true;
  }
  return {
    step, eye, board, leave, list, vehicles,
    stopsNear: (x, z) => { const i = index(); return i && [i.bus, i.tram].map(s => { const q = s.near(x, z, 40); return q && [q.name, Math.round(Math.hypot(q.x - x, q.z - z)), [...q.lines].join()]; }); },
    get aboard() { return !!on; }, get offer() { return offer; }, get state() { return on; }, get listed() { return listed; },
    /** Where no rain falls: the pieces of the vehicle one is inside. */
    roofs() { return on?.inside ? on.cabin.pieces.map(p => { const l = p.mid - (p.from + p.to) / 2; return [p.x + Math.sin(p.yaw) * l, p.z + Math.cos(p.yaw) * l, p.yaw, SHAPES[on.kind].half + .15, (p.to - p.from) / 2 + .05, p.y]; }) : []; },
    sit() { if (!on) return; if (on.sit) { on.sit = false; on.u = Math.sign(on.u) * .2; return; } const shape = SHAPES[on.kind]; on.sit = true; on.a = shape.seats.reduce((b, a) => Math.abs(a - on.a) < Math.abs(b - on.a) ? a : b); on.u = (Math.sign(on.u) || 1) * (shape.half - .36); on.you.yaw = 0; on.riders = on.riders.filter(r => Math.hypot(r.a - on.a, r.u - on.u) > .3); },
    hide() { el.stop.hidden = el.board.hidden = true; offer = null; }
  };
}
