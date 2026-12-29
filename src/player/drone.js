import { within } from '../buildings/blocks.js';
import { clamp } from '../shared/numbers.js';
/* The camera drone. It takes off from where one stands, and while it flies `me` is the drone: the city is built and heard
   round it, and the pilot waits at `home` for it to be put away. Speeds are metres a second. */

const CRUISE = 8, FAST = 16, BACK = 6, CLIMB = 4, FAST_CLIMB = 7, TURN = 1.8;
const HIGHEST = 300; // metres over the ground
const BODY = .4; // metres from its middle to the tips of its propellers
const FEET = .12; // its middle over what it stands on
const AROUND = [[0, 0], [BODY, 0], [-BODY, 0], [0, BODY], [0, -BODY]];

export function makeDrone({ me, tiles, blocks, solid, limit, sound, say }) {
  let home = null, rise = 0, told = -9, time = 0;

  /** The highest surface under `y` at a point, and whether something solid stands in the drone's way there. */
  function probe(x, z, y) {
    let floor = tiles.height(x, z, y), wall = false;
    for (const [dx, dz] of AROUND) blocks.near(x + dx, z + dz, .05, b => {
      if (!within(b, x + dx, z + dz)) return;
      const top = b.field ? b.field.top(x + dx, z + dz) : b.hi;
      if (top <= y + .35) floor = Math.max(floor, top); // under it: something to stand on
      else if (!b.open && b.lo < y + .2) wall = true;
    });
    return { floor, wall };
  }
  function place(x, z, y) {
    me.x = x; me.z = z; me.y = y;
    me.gy = tiles.height(x, z, y);
    me.h = y - me.gy;
  }

  /** Off the ground, a step ahead of the pilot. */
  function launch() {
    const gy = tiles.height(me.x, me.z, me.gy);
    home = { x: me.x, z: me.z, yaw: me.yaw, gy, y: gy, h: 0, v: 0, travel: 'foot' };
    const x = me.x + Math.sin(me.yaw) * 1.8, z = me.z - Math.cos(me.yaw) * 1.8;
    const free = !probe(x, z, gy + .5).wall && !solid.out({ x, z }, BODY, gy);
    place(free ? x : me.x, free ? z : me.z, gy + FEET);
    me.v = me.vy = 0;
    rise = 2.6;
  }
  /** Back into the pilot's hands. */
  function leave() {
    if (!home) return;
    const { x, z, yaw, gy } = home;
    home = null;
    Object.assign(me, { x, z, yaw, v: 0, vy: 0, h: 0, pitch: 0, lean: 0 });
    me.gy = me.y = tiles.height(x, z, gy);
    tiles.aloft(false);
  }
  function bump(speed) {
    if (speed > 4) sound.thud(clamp(speed / 16, .2, .7));
  }

  /** ahead, turn, up: -1 to 1, as the sticks of a drone's remote. */
  function step(dt, { ahead = 0, turn = 0, up = 0, fast = false }) {
    time += dt;
    const top = ahead > 0 ? fast ? FAST : CRUISE : BACK;
    me.v += (ahead * top - me.v) * (1 - Math.exp(-dt * (ahead ? 2.2 : 3)));
    if (Math.abs(me.v) < .02) me.v = 0;
    me.yaw += turn * TURN * dt;
    if (up) rise = 0;
    const climb = up ? up * (fast ? FAST_CLIMB : CLIMB) : rise > 0 ? 2 : 0;
    rise = Math.max(0, rise - 2 * dt);
    me.vy += (climb - me.vy) * (1 - Math.exp(-dt * 6));
    me.lean += (clamp(turn * me.v / 20, -.45, .45) - me.lean) * (1 - Math.exp(-dt * 6));
    me.pitch += (clamp(ahead * (fast ? .32 : .2), -.2, .32) - me.pitch) * (1 - Math.exp(-dt * 5));

    let { x, z, y } = me;
    const nx = x + Math.sin(me.yaw) * me.v * dt, nz = z - Math.cos(me.yaw) * me.v * dt;
    if (limit.leaves(x, z, nx, nz)) {
      me.v = 0;
      if (time - told > 4) { told = time; say('The city limit', 'The drone goes no further'); }
    } else if (tiles.tile(nx, nz)) { // else: wait for the street to be built
      // along the wall where it cannot go through it
      const way = [[nx, nz], [nx, z], [x, nz]].find(([a, b]) => !probe(a, b, y).wall);
      if (!way) { bump(Math.abs(me.v)); me.v = 0; }
      else {
        if (way[0] !== nx || way[1] !== nz) me.v *= Math.exp(-dt * 3);
        [x, z] = way;
      }
    }
    // Trunks, posts and fences count close to the ground.
    if (me.h < 1.5) {
      const at = { x, z };
      if (solid.out(at, BODY, y)) { ({ x, z } = at); me.v *= Math.exp(-dt * 6); }
    }
    let to = y + me.vy * dt;
    const { floor, wall } = probe(x, z, Math.max(y, to));
    if (to > y && wall) { to = y; me.vy = 0; }
    if (to <= floor + FEET) { to = floor + FEET; if (me.vy < -3) bump(-me.vy * 2); me.vy = Math.max(0, me.vy); }
    const highest = tiles.height(x, z, y) + HIGHEST;
    if (to > highest && to > y) { to = Math.max(y, highest); me.vy = 0; }
    place(x, z, to);
    me.deck = false;
    tiles.aloft(me.h > 5);
  }

  /** Where view `m` has the camera: in the drone's own lens, close behind it, or high behind it. */
  function eye(m, look, e, l, back) {
    const yaw = me.yaw + look.x + (back ? Math.PI : 0), s = Math.sin(yaw), c = Math.cos(yaw);
    if (m === 0) {
      const tip = clamp(-.14 - look.y * 1.9, -1.35, .7);
      e.set(me.x + Math.sin(me.yaw) * .3, me.y - .02, me.z - Math.cos(me.yaw) * .3);
      l.set(e.x + s * Math.cos(tip) * 5, e.y + Math.sin(tip) * 5, e.z - c * Math.cos(tip) * 5);
      return;
    }
    const far = m === 1 ? 3.4 : 13, high = (m === 1 ? .9 : 9) + far * look.y * .8;
    let k = 1; // closer where a house is behind
    while (k > .2 && probe(me.x - s * far * k, me.z + c * far * k, me.y + high * k).wall) k -= .1;
    const x = me.x - s * far * k, z = me.z + c * far * k;
    let y = Math.max(me.y + high * k, tiles.height(x, z, me.y) + .5);
    if (m === 1 && probe(x, z, y).floor > me.y + .2) y = me.y + .1; // under the same awning as the drone
    e.set(x, y, z);
    l.set(me.x + s * 3, me.y - (m === 1 ? .1 : 1), me.z - c * 3);
  }

  return {
    launch, leave, step, eye,
    /** Where the pilot stands while the drone is out, else null. */
    get home() { return home; }
  };
}
