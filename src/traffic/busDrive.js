import {followHitch} from './articulation.js';
import { point } from '../transit/transit.js';
import { busLane } from './busLane.js';
import { heed } from './courtesy.js';
import { clamp } from '../shared/numbers.js';
/* How a twelve metre bus goes round a corner. The front axle keeps to the route, the rear one is drawn along behind it and never
   slides sideways, so the tail cuts in. Before a tight corner the driver takes the front wide, and slows down. */
export const FRONT = 3.45, BASE = 7.1; // front axle ahead of the middle, wheelbase
const heading = (points, s, r = 5) => { const [x, z] = point(points, s - r), [a, b] = point(points, s + r), l = Math.hypot(a - x, b - z) || 1; return [(a - x) / l, (b - z) / l]; };
/** The angle from one heading to another, positive to the right. */
const swerve = ([a, b], [c, d]) => Math.atan2(a * d - b * c, a * c + b * d);
/** The route with its corners rounded off. */
function soft(points, s) { let x = 0, z = 0; for (const [d, w] of [[-7, 1], [-3.5, 4], [0, 6], [3.5, 4], [7, 1]]) { const [a, b] = point(points, s + d); x += a * w / 16; z += b * w / 16; } return [x, z]; }

/** What the bends ahead allow, in m/s. */
export function cornering(points, s) {
  let v = 17;
  for (const d of [0, 6, 12, 19]) { const k = Math.abs(swerve(heading(points, s + d - 4, 4), heading(points, s + d + 4, 4))) / 8; v = Math.min(v, Math.sqrt((k > .012 ? Math.max(9, 1.45 / k) : 289) + 1.5 * d)); }
  return v;
}

/** Puts the bus where its wheels take it. Says whether there is room for it at all. */
export function steer(c, points, step, streets, raised, fresh = false) {
  const flex=c.m==='bendy';
  const nose=flex?3.29:c.m==='bus'?3.333:FRONT;
  const base=flex?5.1:c.m==='bus'?6.343:BASE;
  const s = c.s + nose, [x, z] = soft(points, s), h = heading(points, s);
  const new_ = c.offset === undefined || fresh;
  if (c.sample === undefined || fresh || Math.abs(c.sample - s) > 2.5) {
    c.lane = busLane(x, z, Math.atan2(-h[0], -h[1]), streets, raised, new_ ? null : c.offset);
    c.sample = s;
    // A clipped kerb or a short break in the street mask isn't a new trip.
    // Keep the last track and both axles. Never use this to spawn on a plaza.
    if (c.lane !== null) c.lastClear = s;
    else if (!new_ && Math.abs(s - c.lastClear) <= 16) {
      // Only bridge a bounded gap with a confirmed exit on the same track.
      for (let ahead=2; s+ahead <= c.lastClear+18; ahead+=2) {
        const [u,v]=soft(points,s+ahead), [dx,dz]=heading(points,s+ahead);
        const clear=k=>!raised(u-dz*(c.offset+k),v+dx*(c.offset+k));
        if (clear(0) && clear(-1.25) && clear(1.25)) { c.lane=c.offset; break; }
      }
    }
  }
  if (c.lane === null) { c.offset = c.rear = c.yaw = undefined; return false; }
  const okAt = o => { const fx = x - h[1] * o, fz = z + h[0] * o; return !raised(fx, fz) && !raised(fx - h[1] * 1.3, fz + h[0] * 1.3) && !raised(fx + h[1] * 1.3, fz - h[0] * 1.3); };
  const bend = swerve(heading(points, s - 6), heading(points, s + 9));
  let wide = Math.abs(bend) < .3 ? 0 : -Math.sign(bend) * Math.min(1.5, Math.abs(bend) * 1.25);
  const baseOff = new_ ? c.lane : c.offset;
  if (wide && !okAt(baseOff + wide)) wide = okAt(baseOff + wide * .5) ? wide * .5 : 0;
  if (new_) {
    const o = c.lane + wide, fx = x - h[1] * o, fz = z + h[0] * o;
    const blocked = a => { const px = fx - h[0] * a, pz = fz - h[1] * a; return raised(px, pz) || raised(px - h[1] * 1.2, pz + h[0] * 1.2) || raised(px + h[1] * 1.2, pz - h[0] * 1.2); };
    if (blocked(base) || blocked(nose + 5.8) || (flex && blocked(nose+11.7))) { c.offset = c.rear = c.yaw = undefined; return false; }
    c.offset = c.lane; c.wide = wide; c.shy = c.over = 0;
  }
  const drift = Math.max(.25, Math.min(1.5, c.v * .3)) * step;
  const pull = okAt(c.offset) ? drift : Math.max(drift, 1.6 * step);
  c.offset += clamp((c.lane - c.offset) * (1 - Math.exp(-step * 3)), -pull, pull); c.wide += clamp(wide - c.wide, -drift, drift);
  // A wheel or overhang near a kerb on one side only: move over, and drift back once clear.
  if (c.yaw !== undefined && !new_ && Math.abs(s - (c.felt ?? -99)) > .45) {
    c.felt = s; const ex = -Math.sin(c.yaw), ez = -Math.cos(c.yaw), near = k => [5.6, nose, 0, nose - base, -5.6].some(a => raised(c.x + ex * a - ez * k * 1.38, c.z + ez * a + ex * k * 1.38)), left = near(-1), right = near(1);
    c.shy = left === right ? (c.shy ?? 0) * .93 : clamp((c.shy ?? 0) + (left ? .42 : -.42), -2.5, 2.5);
  }
  const dodge = Math.abs((c.shy ?? 0) - (c.over ?? 0)) > .2 ? Math.max(drift, 1.5 * step) : drift;
  c.over = new_ ? 0 : (c.over ?? 0) + clamp((c.shy ?? 0) - (c.over ?? 0), -dodge, dodge);
  const o = c.offset + c.wide + c.over, front = [x - h[1] * o, z + h[0] * o];
  if (new_ || !c.rear) c.rear = [front[0] - h[0] * base, front[1] - h[1] * base];
  const dx = front[0] - c.rear[0], dz = front[1] - c.rear[1], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l;
  c.rear[0] = front[0] - fx * base; c.rear[1] = front[1] - fz * base;
  c.x = front[0] - fx * nose; c.z = front[1] - fz * nose; c.yaw = Math.atan2(-fx, -fz);
  c.steering=clamp(swerve([fx,fz],h),-.55,.55);
  if(flex) followHitch(c,new_);
  return true;
}

/** Whether something stands close behind, waiting to get by: then a bus does not sit out its timetable at the stop. */
export function waitedFor(c, others) {
  if (c.yaw == null) return false;
  const dx = -Math.sin(c.yaw), dz = -Math.cos(c.yaw);
  return others.some(o => { if (o === c || o === c.trailer || o.yaw == null || !((o.v ?? 9) < 1)) return false; const x = o.x - c.x, z = o.z - c.z, f = x * dx + z * dz; return f < -4 && f > -22 && Math.abs(x * dz - z * dx) < 2.2 && Math.cos(o.yaw - c.yaw) > .7; });
}

/** Room to the stop line of a red light, and to what stands ahead in the way. `ahead.by` is told who that is. */
export function room(c, streets, phase, others, folk = [], ahead) {
  const dx = -Math.sin(c.yaw), dz = -Math.cos(c.yaw); let gap = 99, best = 5.5, edge = null, rest = 0;
  for (const e of streets) {
    if (e.L <= 34 || Math.abs(c.x - e.cx) > e.r || Math.abs(c.z - e.cz) > e.r) continue;
    for (let i = 1; i < e.p.length; i++) {
      const [a, b, m] = e.p[i - 1], [u, v, n] = e.p[i], l = n - m; if (l < .01) continue; const ax = (u - a) / l, az = (v - b) / l; if (ax * dx + az * dz < .9) continue;
      const along = (c.x - a) * ax + (c.z - b) * az; if (along < 0 || along > l) continue; const off = Math.abs((c.z - b) * ax - (c.x - a) * az); if (off < best) { best = off; edge = e; rest = e.L - m - along; }
    }
  }
  if (edge && phase && phase[edge.ax] !== 2 && rest > edge.halt - 1 && rest < edge.halt + 42) gap = rest - edge.halt - 6;
  for (const o of others) { if (o === c || o.yaw == null) continue; const x = o.x - c.x, z = o.z - c.z; if (x * x + z * z > 1600) continue; const f = x * dx + z * dz, half = o.half ?? 2.2; if (f <= 0 || Math.abs(x * dz - z * dx) > 1.25 + (o.w ?? 1.8) / 2 || Math.cos(o.yaw - c.yaw) < .7) continue; if (f - 6 - half - 1.4 < gap) { gap = f - 6 - half - 1.4; if (ahead) ahead.by = o.owner ?? o; } }
  // people on a crossing and cyclists, straight ahead of the nose
  const close = folk.filter(f => Math.abs(f.x - c.x) < 34 && Math.abs(f.z - c.z) < 34);
  if (close.length) { const way = []; for (let at = 6; at < 32; at += 1.5) way.push({ x: c.x + dx * at, z: c.z + dz * at, dx, dz, at }); gap = Math.min(gap, heed(way, 6, 1.25, c.v ?? 0, close)); }
  return gap;
}
