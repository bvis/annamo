import {openness,cityHour,kioskOpen} from './business.js';
/* What walkers do besides walking: go in twos, look into a shop window, stop to talk or to read their phone.
   Nothing in here draws, so the tests can run it: see buildPeople() in life.js.
   A walker q has a place (x, z), a direction (yaw), a speed over the ground (vx, vz) and a point of its stride (ph). */
export const ASIDE = .64;      // from one friend to the other, walking
const FACING = .98;            // and when they stop to talk
const HANG = 1.05;             // how far one walks behind the other where the pavement is narrow
const LOST = 6;                // farther apart than this, a friend is put back in place
const turn = (from, to, most) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, d)); };
export const facing = (x, z) => Math.atan2(-x, -z);

/** One step towards a place that itself moves with (ux, uz). Turns the body the way it goes, or to `yaw` once it is there. Returns whether it stands. */
export function follow(q, x, z, dt, { ux = 0, uz = 0, most = 2.3, yaw = null, long = 1.4, slack = .1 } = {}) {
  const ex = x - q.x, ez = z - q.z, e = Math.hypot(ex, ez), moving = Math.hypot(ux, uz) > .15, near = e < slack && !moving;
  let vx = near ? 0 : ux + ex * 1.8, vz = near ? 0 : uz + ez * 1.8;
  const v = Math.hypot(vx, vz), k = v > most ? most / v : !near && !moving && v < .4 ? .4 / (v || 1) : 1, s = 1 - Math.exp(-dt * 6);
  q.vx = (q.vx ?? 0) + (vx * k - (q.vx ?? 0)) * s; q.vz = (q.vz ?? 0) + (vz * k - (q.vz ?? 0)) * s;
  const go = Math.hypot(q.vx, q.vz), stands = near && go < .22;
  if (stands) q.vx = q.vz = 0;
  else { q.x += q.vx * dt; q.z += q.vz * dt; q.ph = (q.ph + go * dt / long) % 1; }
  if (!stands && go > .22) q.yaw = turn(q.yaw ?? facing(q.vx, q.vz), facing(q.vx, q.vz), dt * 5);
  else if (yaw !== null) q.yaw = turn(q.yaw ?? yaw, yaw, dt * 3.2);
  return stands;
}

/** Where the friend of a walker goes: beside, on the side that has room, or behind if neither has. free(x, z) tells about the pavement.
    Looks again only now and then, and keeps to a side for a while. */
export function beside(q, lead, dt, free, rnd = Math.random) {
  const fx = -Math.sin(lead.yaw), fz = -Math.cos(lead.yaw), at = (s, w) => [lead.x - fz * w * s, lead.z + fx * w * s];
  q.hand ??= rnd() < .5 ? -1 : 1; q.look = (q.look ?? 0) - dt;
  if (q.look <= 0) {
    q.look = .25 + rnd() * .15;
    // A little farther on, too: room for one step is no room to walk.
    const room = s => [0, .7, 1.4].every(a => { const [x, z] = at(s, ASIDE + .12); return free(x + fx * a, z + fz * a); });
    if (room(q.hand)) q.file = false; else if (room(-q.hand)) { q.hand *= -1; q.file = false; } else q.file = true;
  }
  const [x, z] = q.file ? [lead.x - fx * HANG, lead.z - fz * HANG] : at(q.hand, ASIDE);
  return { x, z };
}

/** What a walker stops for. panes: shop windows near by, as {x, z, nx, nz}; from (x, z) the shop lies against the normal. */
export function reason(q, panes, free, taken = () => false, rnd = Math.random) {
  const fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw);
  let best = null, most = 3.1;
  for (const p of panes) {
    if(p.code!==undefined && openness(p.code,cityHour.value)<.75 || p.kiosk && !kioskOpen(cityHour.value)) continue;
    const x = p.x + p.nx * .62, z = p.z + p.nz * .62, a = x - q.x, b = z - q.z, d = Math.hypot(a, b), along = a * fx + b * fz;
    if (d >= most || along < -.2 || along > 1.4 || a * p.nx + b * p.nz > .3) continue; // passed it, or it is still to come, or on the wrong side
    if (!free(x, z) || taken(x, z)) continue;
    best = { kind: 'window', x, z, yaw: facing(-p.nx, -p.nz), left: 5 + rnd() * 8 }; most = d;
  }
  return best;
}
/** Standing where one is: to talk with a friend, or to read the phone. */
export const pause = (q, rnd = Math.random) => q.mate
  ? { kind: 'chat', x: q.x, z: q.z, yaw: q.yaw, left: 8 + rnd() * 12 }
  : { kind: 'phone', x: q.x, z: q.z, yaw: q.yaw + (rnd() < .5 ? -1 : 1) * (.3 + rnd()), left: 7 + rnd() * 13 };

/** The place of the friend while the first one has stopped. */
export function company(stop, lead, side, free) {
  const s = Math.sin(stop.yaw), c = Math.cos(stop.yaw);
  if (stop.kind === 'window') { // next to each other at the glass
    for (const k of [side, -side]) { const x = stop.x + c * .72 * k, z = stop.z - s * .72 * k; if (free(x, z)) return { x, z, yaw: stop.yaw + .3 * k }; }
  }
  return null;
}
/** Two who stop to talk turn to each other, at arm's length. */
export function opposite(lead, q, free) {
  const a = q.x - lead.x, b = q.z - lead.z, d = Math.hypot(a, b) || 1, x = lead.x + a / d * FACING, z = lead.z + b / d * FACING;
  const spot = free(x, z) ? { x, z } : { x: q.x, z: q.z };
  return { ...spot, yaw: facing(-a, -b) };
}
export const astray = (q, x, z) => q.x == null || q.yaw == null || Math.hypot(q.x - x, q.z - z) > LOST;

/** Who comes the other way: both step aside, each to the side that is nearer, so half the room is enough. */
export const meeting = (q, all, near = 2.6) => all.filter(o => o !== q && o !== q.mate && o !== q.lead && Math.abs(o.x - q.x) < near && Math.abs(o.z - q.z) < near && Math.sin(o.yaw) * Math.sin(q.yaw) + Math.cos(o.yaw) * Math.cos(q.yaw) < -.3).map(o => ({ x: o.x, z: o.z, wide: .5 }));

/** How far to the right a walker keeps, in metres, to get round those who stand in the way. (fx, fz) is the way it goes. */
export function round(x, z, fx, fz, standing, free, room = .66) { // `o.wide`: a thing that takes more room than a person
  let slip = 0, first = 2.1;
  for (const o of standing) {
    const a = o.x - x, b = o.z - z, need = o.wide ?? room, ahead = a * fx + b * fz, side = b * fx - a * fz;
    if (ahead < -.6 || ahead > first || Math.abs(side) >= need) continue;
    const ways = side > 0 ? [side - need, side + need] : [side + need, side - need]; // the shorter way first
    const way = ways.find(w => free(x - fz * w, z + fx * w)); if (way === undefined) continue;
    slip = way; first = Math.max(0, ahead);
  }
  return slip;
}

/** Goes from one way of holding the body to the next without a jolt. Returns [pose, phase, share] of what is fading out, or null. */
export function fade(q, pose, phase, dt) {
  if (q.pose !== undefined && q.pose !== pose) { q.old = [q.pose, q.at, 1]; }
  q.pose = pose; q.at = phase;
  if (!q.old) return null;
  q.old[2] -= dt / .38;
  return q.old[2] > 0 ? q.old : q.old = null;
}
