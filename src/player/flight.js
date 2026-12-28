import { Glide, downhill, slopeHeading, thermal } from './glide.js';
import { within } from '../buildings/blocks.js';
import * as FACTS from '#city/facts';
import { H } from '../shared/land.js';
import { SEA } from '../nature/beach.js';
import { offshore } from '../nature/water.js';
import { addTerrace } from './wing.js';
import { drive, integrateMove } from './travel.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = p => ({ x: p.x, z: p.z, yaw: p.yaw, gy: p.gy });
const reset = { v: 0, vy: 0, pitch: 0, lean: 0, lat: 0, tilt: 0, h: 0, deck: false };

export function makeFlight({ scene, tiles, blocks, solid, me, sound, weather, say, retry, onLand, seaDistance = offshore }) {
  const sites = (FACTS.LAUNCHES ?? []).filter(s => tiles.open(s.x, s.z)).map(s => {
    let roof;
    if (s.roof) {
      const [x,z,rise,radius] = s.roof;
      roof = { x, z, y: H(...(s.base ?? [x,z])) + rise, radius, yaw: s.yaw, name: s.name };
      addTerrace(scene, roof);
    }
    return { ...s, roof, kind: 'launch', sub: roof ? 'Roof lift · ' + Math.round(s.roof[2]) + ' m' : 'Downhill launch' };
  });
  let start, groundExit, tone = 0;

  function setRoof(roof) {
    me.roof = roof;
    Object.assign(me, reset, { x: roof.x, z: roof.z, yaw: roof.yaw, y: roof.y, deck: true });
    me.gy = tiles.height(me.x, me.z);
    me.h = me.y - me.gy;
    tiles.aloft(true);
  }
  function clear() {
    start = groundExit = me.roof = me.flight = null;
    me.runUp = 0;
    Object.assign(me, reset);
    tiles.aloft(false);
  }
  function descend() {
    const exit = groundExit;
    clear();
    Object.assign(me, exit);
    me.y = me.gy = tiles.height(me.x, me.z, me.gy);
  }
  const open = (x,z) => tiles.open(x,z);
  function slopeAt(x,z) {
    if (me.travel !== 'glider') return null;
    const yaw = slopeHeading(x,z,H,open);
    if (yaw == null) return null;
    return { x, z, yaw, kind: 'launch', custom: true, name: 'Downhill launch', sub: Math.round(H(x,z)) + ' m elevation' };
  }
  function clearSlope({ x, z, yaw }) {
    const y = tiles.height(x,z);
    if (seaDistance(x,z) > 0 || !downhill({ x, z, y, yaw }, H, open)) return false;
    let blocked = false;
    blocks.near(x,z,.4,b => {
      if (!b.open && b.lo < y + 1.8 && b.hi > y && within(b,x,z)) blocked = true;
    });
    return !blocked && !solid.out({ x,z }, .4, y);
  }
  function canLaunch() {
    return !!me.roof || (!me.deck && downhill(me, H, open));
  }
  function launch() {
    if (me.runUp || me.flight) return;
    if (!canLaunch()) {
      say('Find a steep downhill run', sites.length ? 'Search “launch” on the map for high points' : 'Face downhill on a high, open slope');
      return;
    }
    start = { ...point(me), roof: me.roof, exit: groundExit };
    // Run right up to the edge of the terrace, wherever the pilot faces.
    if (me.roof) {
      const dx = me.x - me.roof.x, dz = me.z - me.roof.z;
      const along = dx * Math.sin(me.yaw) - dz * Math.cos(me.yaw);
      me.runUp = Math.sqrt(along ** 2 + me.roof.radius ** 2 - dx ** 2 - dz ** 2) - along;
    } else me.runUp = 6;
    me.v = Math.max(2, me.v);
  }
  function runUp(dt) {
    me.v = Math.min(9, me.v + 6 * dt);
    const step = Math.min(me.runUp, me.v * dt);
    const x = me.x + step * Math.sin(me.yaw), z = me.z - step * Math.cos(me.yaw);
    const gy = tiles.height(x, z, me.gy);
    if (!me.roof && (!tiles.tile(x,z) || solid.out({ x,z }, .4, gy) || gy > me.y + .35)) {
      me.runUp = me.v = 0;
      say('Run blocked', 'Find a clear slope');
      return;
    }
    me.x = x; me.z = z; me.gy = gy; me.y = me.roof?.y ?? gy;
    me.h = me.y - gy;
    me.runUp -= step;
    if (me.runUp <= 0) {
      me.roof = null;
      me.flight = new Glide();
      me.deck = true;
      me.v = me.flight.speed;
      me.vy = me.v * Math.sin(me.flight.angle);
      tone = 0;
    }
  }

  // Check the pilot and a banked wingspan against the same walls, detailed
  // landmark surfaces and roof furniture used by the climbing mode.
  function obstructed() {
    const rightX = Math.cos(me.yaw) * Math.cos(me.lean);
    const rightZ = Math.sin(me.yaw) * Math.cos(me.lean);
    const tilt = Math.sin(me.lean);
    let hit = false;
    blocks.near(me.x, me.z, 5.2, b => {
      if (hit || b.hi < me.y - 3 || b.lo > me.y + 6) return;
      for (let i = -5; i <= 5; i++) {
        const y = me.y + (i ? 1.9 - i * tilt : .35);
        if (b.hi < y || b.lo > y) continue;
        const x = me.x + i * rightX, z = me.z + i * rightZ;
        if (within(b,x,z) && (!b.field || b.field.top(x,z) >= y)) { hit = true; break; }
      }
    });
    for (const { roof } of sites) {
      if (roof && me.y < roof.y && me.y > roof.y - 1 && distance(roof, me) < roof.radius) return true;
    }
    return hit;
  }
  function fly(dt, turn, pitch, hour) {
    // Keep the wing where it is while a neighbouring tile finishes loading.
    // The streamer keeps working, and R still returns to the launch point.
    const ahead = me.v * dt + .1;
    const x = me.x + ahead * Math.sin(me.yaw), z = me.z - ahead * Math.cos(me.yaw);
    if (tiles.open(x,z) && !tiles.tile(x,z)) return;
    const up = thermal(me.x, me.z, me.h, hour, weather.rain);
    const wind = 1 + 3 * weather.gust;
    me.flight.step(me, dt, turn, pitch, wind * .8, -wind * .6, up);
    if (!tiles.open(me.x,me.z)) return retry('Edge of the city');
    if (!tiles.tile(me.x,me.z)) return;
    me.gy = tiles.height(me.x,me.z,me.y);
    me.h = me.y - me.gy;
    if (me.y <= SEA && me.gy <= SEA && seaDistance(me.x,me.z) > 0) return retry('Water landing');
    if (me.h <= 0) {
      const soft = me.vy > -1 && me.v < 11;
      clear();
      me.y = me.gy;
      onLand();
      sound.thud(.25);
      say(soft ? 'Soft landing' : 'Landed', 'Continue on foot');
      return;
    }
    tiles.aloft(me.h > 5);
    if (obstructed()) return retry('Wing clipped an obstacle');
    tone -= dt;
    if (me.vy > .35 && up > 1 && tone <= 0) {
      sound.vario(me.vy);
      tone = Math.max(.18, .65 - me.vy * .13);
    }
  }
  return {
    sites, clear, descend, slopeAt, clearSlope, canLaunch, launch,
    get start() { return start; },
    get running() { return me.runUp > 0; },
    get elevated() { return !!(me.roof || me.runUp || me.flight); },
    get exit() { return groundExit ?? start; },
    near() { return sites.find(s => s.roof && distance(s, me) < 14); },
    ascend(site) {
      groundExit = point(me);
      start = null;
      setRoof(site.roof);
    },
    restore(from) {
      start = from;
      groundExit = from.exit;
      if (from.roof) setRoof(from.roof);
      Object.assign(me, point(from));
      me.gy = tiles.height(me.x,me.z,me.gy);
      me.y = from.roof?.y ?? me.gy;
      me.h = me.y - me.gy;
    },
    step(dt, input, hour) {
      if (me.flight) fly(dt, input.turn, input.pitch, hour);
      else if (me.runUp) runUp(dt);
      else if (me.roof) {
        drive(me, dt, input.go, input.brake, input.turn, input.boost);
        integrateMove(me, dt);
        const r = distance(me, me.roof), limit = me.roof.radius - .55;
        if (r > limit) {
          me.x = me.roof.x + (me.x - me.roof.x) * limit / r;
          me.z = me.roof.z + (me.z - me.roof.z) * limit / r;
          me.v = 0;
        }
      }
      sound.motor(Math.abs(me.v), 0, 0, false, 'foot');
    }
  };
}
