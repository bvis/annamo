/* Vehicles are solid. Each is a box on the ground; before one moves on, the way it would take is tried against every other.
   No graphics here, so tests can read it. A body: { x, z, yaw, half, w, y }, facing (-sin yaw, -cos yaw). */
const CELL = 24, key = (i, j) => i * 65536 + j;

/** Do two boxes overlap? `air` widens the first one on every side. */
export function overlap(a, b, air = 0) {
  const x = b.x - a.x, z = b.z - a.z;
  const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw);
  const al = a.half + air, aw = a.w / 2 + air, bl = b.half, bw = b.w / 2;
  const cos = Math.abs(as * bs + ac * bc), sin = Math.abs(as * bc - ac * bs);
  return Math.abs(x * as + z * ac) < al + bl * cos + bw * sin && Math.abs(x * ac - z * as) < aw + bw * cos + bl * sin
    && Math.abs(x * bs + z * bc) < bl + al * cos + aw * sin && Math.abs(x * bc - z * bs) < bw + aw * cos + al * sin;
}

/** Bodies by where they are. `owner` keeps one vehicle's parts from blocking each other. */
export class Bodies {
  cells = new Map();
  clear() { this.cells.clear(); }
  add(body) {
    const k = key(Math.floor(body.x / CELL), Math.floor(body.z / CELL)), cell = this.cells.get(k);
    cell ? cell.push(body) : this.cells.set(k, [body]);
  }
  /** Those whose middle lies within `r` metres, on the same level. */
  near(x, z, y, r, owner, out = []) {
    out.length = 0;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
        for (const b of this.cells.get(key(i, j)) ?? [])
          if ((b.owner ?? b) !== owner && Math.abs(b.x - x) <= r && Math.abs(b.z - z) <= r && !(Math.abs(b.y - y) > 2.5)) out.push(b);
    return out;
  }
}

/** Would the box `to`, moved on from `from`, run into `other`? One that already touches it may still draw away. */
export function meets(from, to, other, air = .15) {
  if (!overlap(to, other, air)) return false;
  return !overlap(from, other, air) || Math.hypot(to.x - other.x, to.z - other.z) < Math.hypot(from.x - other.x, from.z - other.z) - .01;
}

/** Metres that are free along a way: `at(d)` is the box d metres on, or null where the way ends. Infinity if all of it is.
    `hit.by` is told whose box ends it. */
export function clearway(now, at, others, reach, hit, step = .7) {
  // Only those that the box could touch at all.
  let n = 0;
  for (const o of others) if (Math.hypot(o.x - now.x, o.z - now.z) < reach + now.half + o.half + 1.5) others[n++] = o;
  others.length = n;
  if (!n) return Infinity;
  for (let d = Math.min(step, reach); ; d += step) {
    d = Math.min(d, reach);
    const to = at(d);
    if (!to) return Infinity;
    for (const o of others) if (meets(now, to, o)) { if (hit) hit.by = o.owner ?? o; return Math.max(0, d - step); }
    if (d >= reach) return Infinity;
  }
}

/** After waiting this long a driver noses through, or nobody would ever move again. Sooner where nobody is near to see. */
export const patience = (x, z, me) => Math.hypot(x - me.x, z - me.z) > 90 ? 6 : 30;

/** Counts how long a vehicle has been held. Says whether it may go through now. */
export function insist(c, held, dt, me) {
  if (c.through > 0) { c.through -= dt; return true; }
  c.blocked = held ? (c.blocked ?? 0) + dt : 0;
  if (c.blocked <= patience(c.x, c.z, me)) return false;
  c.blocked = 0; c.through = 3;
  return true;
}

/** Is a point in a tram, or just ahead of one that is coming? Whoever is about to cross waits. */
export function tramDanger(trams, x, z) {
  for (const b of trams) {
    const rx = x - b.x, rz = z - b.z;
    if (Math.abs(rx) > 45 || Math.abs(rz) > 45) continue;
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), ahead = -rx * s - rz * c, side = rx * c - rz * s;
    if (Math.abs(side) < b.w / 2 + .5 && ahead > -b.half - .3 && ahead < b.half + 1 + Math.min(10, b.v) * 3) return true;
  }
  return false;
}
