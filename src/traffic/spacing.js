import { wrap } from '../shared/numbers.js';
// Cars use road coordinates, scheduled buses use world coordinates. Project
// the bus footprint into the driver's frame, allowing for slightly curved roads.
export function busGap(car, bus, length, width) {
  const x = bus.x-car.x, z = bus.z-car.z;
  if (x*x+z*z > 42*42 || car.yaw == null) return Infinity;
  const alignment = Math.cos(car.yaw-bus.yaw);
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  const ahead = -x*s-z*c;
  // A bus still crossing the junction goes first. It never waits for crossing cars, so nobody gets stuck.
  if (Math.abs(alignment) < .6) {
    const across = Math.sqrt(1-alignment*alignment), deep = (bus.half??6)*Math.abs(alignment)+1.25*across;
    if (ahead <= 0 || ahead > 16 || Math.abs(x*c-z*s) > (bus.half??6)*across+width/2+.4) return Infinity;
    return ahead - length/2 - deep - 1.2;
  }
  if (alignment < .86) return Infinity;
  if (ahead <= 0 || Math.abs(x*c-z*s) > width/2+1.35) return Infinity;
  return ahead - length/2 - (bus.half??6) - 1.8;
}

// Reduce the stride before a close encounter. Ignore riders moving away.
export function walkingPace(q, rider) {
  const x = rider.x-q.x, z = rider.z-q.z;
  if (q.yaw == null || x*x+z*z > 36) return 1;
  const vx = Math.sin(rider.yaw)*rider.v + Math.sin(q.yaw)*Math.abs(q.v);
  const vz = -Math.cos(rider.yaw)*rider.v + Math.cos(q.yaw)*Math.abs(q.v);
  const t = -(x*vx+z*vz)/(.01+vx*vx+vz*vz);
  if (t <= 0 || t > 1.5) return 1;
  const miss = Math.hypot(x+t*vx,z+t*vz);
  return Math.min(1, .12 + .88*Math.max(t/1.5, (miss-.55)/.85));
}

// Predict a short encounter in the rider's frame. Freeze route progress while
// dodging so the return lands on the same piece of pavement.
export function dodge(q, me, dt, ground, walls, stride = 1.15) {
  let jump = q.jump;
  if (!jump) {
    if (q.yaw == null || Math.abs(me.v) < 2.8 || me.h > 1.3) return;
    const x = q.x - me.x, z = q.z - me.z;
    if (x*x + z*z > 625) return;
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    const ahead = (x*s - z*c) * Math.sign(me.v);
    const side = x*c + z*s, width = me.travel === 'lizard' ? 1.9 : me.travel === 'car' ? 1.65 : 1.05;
    if (ahead <= 0 || ahead > .64*Math.abs(me.v) + 1 || Math.abs(side) > width) return;
    const preferred = side < 0 ? -1 : 1;
    let offset = 0;
    for (const sign of [preferred, -preferred]) {
      if (sign !== preferred && Math.abs(side) > .25) break;
      for (let i = 1; i <= 8; i++) {
        const step = sign * i * .24;
        const p = { x: q.x + c*step, z: q.z + s*step };
        if (!ground.raised(p.x,p.z) || walls.out(p,.26)) break;
        if (Math.abs(step) > Math.abs(offset)) offset = step;
        if (Math.abs(side + step) > width + .25) break;
      }
      if (Math.abs(side + offset) > width) break;
    }
    jump = q.jump = { age: 0, x: q.x, z: q.z, dx: c*offset, dz: s*offset };
  }
  const t = jump.age += dt;
  if (t >= 1.8) { q.jump = null; return; }
  // A short load, ballistic flight, then two recovery steps.
  const flight = .36;
  const u = Math.max(0,Math.min(1,(t-.085)/flight)), back = Math.max(0,(t-.93)/.87);
  const reach = u*(1-back*back*(3-2*back));
  q.x = jump.x + jump.dx*reach;
  q.z = jump.z + jump.dz*reach;
  // Turn toward the return path before walking, and match the walk cycle
  // to actual displacement. Looking at the rider throughout caused skating.
  const returning = t > .68 && (jump.dx || jump.dz);
  const target = returning ? Math.atan2(jump.dx,jump.dz) : Math.atan2(q.x-me.x,q.z-me.z);
  const delta = wrap(target-q.yaw);
  q.yaw += Math.max(-dt*8, Math.min(dt*8,delta));
  if(back) q.ph = (q.ph + ((jump.lastReach ?? 1)-reach)*Math.hypot(jump.dx,jump.dz)/stride) % 1;
  jump.lastReach = reach;
  return 4.905*flight*flight*u*(1-u);
}
