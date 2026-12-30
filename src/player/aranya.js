import { WORDS } from '#city/facts';
import { clamp } from '../shared/util.js';
import { Swing } from './swing.js';
import { CityBlocks, within } from '../buildings/blocks.js';
/* Aranya in the city: hands the player's wishes to the physics (swing.js) and what comes of it back to the game. */
const WIDE = .34;
export function makeAranya({ tiles, limit, solid, traffic, sound, stands, say }) {
  const blocks = new CityBlocks(tiles, stands), swing = new Swing({ ground: (x, z, y) => tiles.height(x, z, y), near: (...a) => blocks.near(...a), perches: (...a) => blocks.perches(...a) });
  let zip = false, push = false, last = null, quiet = 0, tip = 0;
  const api = {
    swing, blocks, held: false, zipNow() { zip = true; }, pushNow() { push = true; },
    start(me) { last = null; api.held = zip = push = false; tip = 0; },
    /** One step of the game. Returns how hard something was hit, for the shake. */
    step(me, dt, input) {
      const gy0 = tiles.height(me.x, me.z, me.gy);
      if (!last || Math.hypot(me.x - last.x, me.z - last.z) > .01 || last.h !== me.h) swing.place(me.x, gy0 + Math.max(0, me.h), me.z, me.yaw); // carried somewhere else
      const was = swing.p.slice(); swing.step(dt, { ...input, hold: input.hold || api.held, zip, push }); zip = push = false;
      const { p, v } = swing; let shake = 0;
      if (!tiles.tile(p[0], p[2]) || limit.leaves(was[0], was[2], p[0], p[2])) { p[0] = was[0]; p[2] = was[2]; v[0] *= -.3; v[2] *= -.3; swing.drop(); if (quiet <= 0) { quiet = 4; say('The city limit', WORDS.edge); } }
      const gy = tiles.height(p[0], p[2], swing.feet); 
      if (swing.feet < gy + 2) { // down in the street: posts, trees and cars
        const q = { x: p[0], z: p[2] }, hit = solid.out(q, WIDE, gy); if (hit && Math.hypot(q.x - p[0], q.z - p[2]) < .5) { const into = v[0] * hit[0] + v[2] * hit[1]; p[0] = q.x; p[2] = q.z; if (into < 0) { v[0] -= hit[0] * into; v[2] -= hit[1] * into; } }
        for (const o of traffic.cars) for (let c = o; c; c = c.trailer) {
          const x = p[0] - c.x, z = p[2] - c.z; if (Math.abs(x) + Math.abs(z) > 14 || Math.abs((c.y ?? o.y ?? gy) - gy) > 2.5) continue;
          const k = traffic.kinds[c.m], s = Math.sin(c.yaw), n = Math.cos(c.yaw), X = x * n - z * s, Z = x * s + z * n, w = k.w / 2 + WIDE, l = (c.half ?? k.l / 2) + WIDE; if (Math.abs(X) > w || Math.abs(Z) > l || swing.feet > gy + 1.5) continue;
          const side = w - Math.abs(X) < l - Math.abs(Z), dx = side ? Math.sign(X || 1) : 0, dz = side ? 0 : Math.sign(Z || 1), d = side ? w - Math.abs(X) : l - Math.abs(Z), nx = dx * n + dz * s, nz = -dx * s + dz * n, into = v[0] * nx + v[2] * nz;
          p[0] += nx * d; p[2] += nz * d; if (into < 0) { v[0] -= nx * into * 1.2; v[2] -= nz * into * 1.2; if (into < -3) { sound.thud(.5); shake = .15; } }
        }
      }
      quiet -= dt; tiles.aloft(swing.feet > gy + 5);
      api.landed = 0;
      const events = swing.events.splice(0), pushed = events.some(e => e[0] === 'push');
      for (const [what, how] of events) {
        if (what === 'line') sound.line(how); else if (what === 'drop') sound.line(0); else if (what === 'push') { sound.line(2); shake = Math.max(shake, .06); }
        else if (what === 'land' && how > 4) { api.landed = how; sound.thud(clamp(how / 18, .2, 1)); shake = Math.max(shake, clamp(how / 60, 0, .3)); }
        else if (what === 'bump') { sound.thud(clamp(how / 14, .2, .9)); shake = Math.max(shake, clamp(how / 60, 0, .25)); }
        else if (what === 'nothing' && !pushed && quiet <= 0 && swing.feet < gy + 6) { quiet = 5; say('Nothing to hold on to here', 'Lines need houses, trees or lampposts close by'); }
      }
      const s = Math.sin(swing.yaw), c = Math.cos(swing.yaw), run = v[0] * s - v[2] * c;
      Object.assign(me, { x: p[0], z: p[2], yaw: swing.yaw, gy, y: swing.feet, h: Math.max(0, swing.feet - gy), v: run, vy: 0, lat: 0, lean: 0, pitch: 0, slip: 0, tilt: 0, foot: false, stand: false, hands: 0, deck: false });
      last = { x: me.x, z: me.z, h: me.h }; return shake;
    },
    /** Where the eye goes. m: 0 own eyes, 1 behind, 2 far. */
    place(m, me, look, e, l, behind) {
      const { v } = swing, p = swing.p.map((q, i) => q + swing.shift[i]), yaw = me.yaw + look.x + (behind ? Math.PI : 0), s = Math.sin(yaw), c = Math.cos(yaw), climb = swing.wall ? .22 : 0;
      const dive = clamp(v[1] / 26, -.75, .45), up = (swing.ground ? .3 : .24) - dive * .62 - climb + look.y;
      if (m === 0) { const a = clamp(dive * .8 - .06 + climb * 2 - look.y, -1.3, 1.3); e.set(p[0], p[1] + .55, p[2]); l.set(e.x + s * Math.cos(a) * 5, e.y + Math.sin(a) * 5, e.z - c * Math.cos(a) * 5); return; }
      const far = (m === 1 ? 5.2 : 11) + Math.min(3.4, swing.speed * .12), a = clamp(up + (m === 2 ? .2 : 0), -.5, 1.25), x = p[0], y = p[1] + .75, z = p[2];
      const dx = -s * Math.cos(a), dy = Math.sin(a), dz = c * Math.cos(a), t = api.free(x, y, z, dx, dy, dz, far);
      e.set(x + dx * t, y + dy * t, z + dz * t); e.y = Math.max(e.y, tiles.height(e.x, e.z, swing.feet) + .4);
      l.set(x + s * 1.6, y + (swing.wall ? .8 : .25), z - c * 1.6);
    },
    /** How far one can go back before a house is in the way. */
    free(x, y, z, dx, dy, dz, far) {
      const list = []; blocks.near(x + dx * far / 2, z + dz * far / 2, far / 2 + 1, b => { if (!b.open && !b.small) list.push(b); });
      for (let t = .4; t < far; t += .3) { const X = x + dx * t, Y = y + dy * t, Z = z + dz * t; for (const b of list) if (Y < b.hi + .3 && Y > b.lo && within(b, X, Z)) return Math.max(.7, t - .55); }
      return far;
    }
  };
  return api;
}
