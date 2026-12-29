import { lerp } from '../shared/numbers.js';
import { LizardWalk, SIZE, beside } from './lizardWalk.js';
/* The giant lizard in the city. It means no harm: it steps over cars and people, ducks under bridges, and houses stop it. */
const LONG = 7; // whatever is longer is too tall to step over: buses and trams

export function makeLizard({ tiles, solid, traffic, sound, folk }) {
  let level; // the height of the ground one stands on, which tells a bridge from the road below it
  const walk = new LizardWalk({ height: (x, z) => tiles.height(x, z, level), ceiling: (x, z) => tiles.overhead(x, z, level), clear, wall: (p, r) => solid.out(p, r, level) });
  /** Not on a car, nor on anybody's toes. */
  function clear(p) {
    for (let k = 0; k < 2; k++) {
      solid.near(p.x, p.z, s => { if (s.low?.w) beside(p, s.low, .7); });
      for (const c of traffic.cars) if (Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 12) { const { l, w } = traffic.kinds[c.m]; beside(p, { x: c.x, z: c.z, yaw: c.yaw, l, w }, .7); }
    }
    for (const q of folk()) if (q.x !== null && Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 4) beside(p, { x: q.x, z: q.z, yaw: q.yaw ?? 0, w: .5, l: .5 }, .9);
  }
  const api = {
    walk,
    start(me) { level = me.gy; walk.rest(me); },
    /** One step, once `me` has moved. Returns how much the picture shakes. */
    step(me, dt) {
      level = me.gy;
      const hit = walk.step(me, dt);
      if (hit) sound.stomp(hit);
      return hit * .24;
    },
    /** Back to a small body: not inside a car that was stepped over. */
    leave(me) {
      solid.near(me.x, me.z, s => { if (s.low?.w) beside(me, s.low, .5); });
    },
    roar() { if (walk.last && walk.bellow()) sound.roar(); },
    stepsOver: kind => kind.l < LONG,
    /** Where the eye goes. m: 0 own eyes, 1 behind, 2 far. */
    place(m, me, look, e, l, behind) {
      const yaw = me.yaw + look.x + (behind ? Math.PI : 0), s = Math.sin(yaw), c = Math.cos(yaw);
      if (m === 0) {
        const { up, ahead } = walk.eye, pitch = -.2 + (me.tilt ?? 0) * .5 - look.y;
        e.set(me.x + Math.sin(me.yaw) * ahead, me.y + up, me.z - Math.cos(me.yaw) * ahead);
        l.set(e.x + s * Math.cos(pitch) * 5, e.y + Math.sin(pitch) * 5, e.z - c * Math.cos(pitch) * 5);
        return;
      }
      const d = (m === 1 ? 12 : 24) * SIZE, high = (m === 1 ? 9.6 : 20) * SIZE + look.y * d * .8;
      let x = me.x - s * d, z = me.z + c * d;
      const t = Math.max(.1, solid.ray(me.x, me.z, x, z, me.gy, true) - .05); // in front of a wall rather than behind it
      x = lerp(me.x, x, t); z = lerp(me.z, z, t);
      // Under the same roof as the lizard, not on top of it.
      const roof = Math.min(tiles.overhead(me.x, me.z, me.gy), tiles.overhead(x, z, me.gy)) - me.y - .5;
      const { duck } = walk, up = lerp(lerp(9.6 * SIZE, Math.max(1, high), t), 3.4, duck);
      e.set(x, Math.min(me.y + roof, Math.max(me.y + up, tiles.height(x, z, me.gy) + .6)), z);
      l.set(me.x + s * 3.5 * SIZE, me.y + lerp(4.5 * SIZE, 2.2, duck), me.z - c * 3.5 * SIZE);
    }
  };
  return api;
}
