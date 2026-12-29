import { clamp, lerp, smooth, smoothstep, wrap } from '../shared/numbers.js';
/* How the giant lizard walks: where its two feet stand, how its tail trails behind and how low it ducks. No drawing here, so it can
   be tested by itself. Metres, ahead is -z, and the heading `yaw` turns to the right. Sizes are by eye: as tall as a fourth floor,
   and slim enough for a lane. */
/** The body is modelled this many times smaller than it walks the streets. */
export const SIZE = 1.7;
export const FOOT = .9 * SIZE;
/** The tail at rest as modelled: how far behind the middle and how high each joint lies, down to the tip. */
export const SPINE_OF_TAIL = [[1.1, 2.45], [2.3, 1.8], [3.5, 1.2], [4.7, .8], [5.9, .55], [7, .45], [8, .42]];
export const TAIL = SPINE_OF_TAIL.map(([back, high]) => [back * SIZE, high * SIZE]);
const EYE = 6.3 * SIZE, TALL = 7.4 * SIZE, LOW = 3.2 * SIZE; // the eyes, and the whole beast upright and ducked
const ROAR = 1.9; // seconds

/** How a stride at speed v goes: metres until the same foot is down again, and the share of it that the foot stands. */
export function strideOf(v) {
  const s = Math.abs(v);
  return { long: 2.2 * SIZE + s * .62, down: lerp(.62, .4, smoothstep(3.5, 8, s)) };
}
/** Moves `p` to the nearest place beside a box, `gap` metres off. The box has its middle, its heading, its width w and its length l. */
export function beside(p, box, gap) {
  const s = Math.sin(box.yaw), c = Math.cos(box.yaw), dx = p.x - box.x, dz = p.z - box.z, X = dx * c - dz * s, Z = dx * s + dz * c;
  const px = box.w / 2 + gap - Math.abs(X), pz = box.l / 2 + gap - Math.abs(Z);
  if (px <= 0 || pz <= 0) return false;
  const lx = px <= pz ? Math.sign(X || 1) * px : 0, lz = px <= pz ? 0 : Math.sign(Z || 1) * pz;
  p.x += lx * c + lz * s;
  p.z += lz * c - lx * s;
  return true;
}

export class LizardWalk {
  /** `height(x, z)` is the ground, `ceiling(x, z)` what hangs over it, `clear(p)` moves a foot off what it must not step on, and
      `wall(p, r)` moves a joint of the tail out of a wall. */
  constructor({ height, ceiling = () => Infinity, clear = () => {}, wall = () => {} }) {
    Object.assign(this, { height, ceiling, clear, wall });
    this.feet = [-1, 1].map(side => ({ side, x: 0, y: 0, z: 0, yaw: 0, up: 0, from: null }));
    this.tail = TAIL.map(() => ({ x: 0, y: 0, z: 0 }));
    this.last = null;
  }
  /** Stands still where `me` is, with the tail straight behind. */
  rest(me) {
    this.phase = .1; this.duck = this.roar = this.pace = this.turn = this.time = 0;
    for (const f of this.feet) this.plant(f, this.home(f, me), me);
    TAIL.forEach(([back], i) => Object.assign(this.tail[i], this.behind(me, back)));
    this.lay();
    this.last = { x: me.x, z: me.z, yaw: me.yaw };
  }
  behind(me, back) { return { x: me.x - Math.sin(me.yaw) * back, z: me.z + Math.cos(me.yaw) * back }; }
  /** Below the hip, `ahead` metres before it. */
  home(f, me, ahead = 0) {
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), side = f.side * FOOT;
    return { x: me.x + c * side + s * ahead, z: me.z + s * side - c * ahead };
  }
  plant(f, p, me) { Object.assign(f, { x: p.x, z: p.z, y: this.height(p.x, p.z), yaw: me.yaw, up: 0, from: null }); }

  /** One step of the game. Returns how hard a foot came down, or 0. */
  step(me, dt) {
    const { last } = this;
    if (!last || Math.hypot(me.x - last.x, me.z - last.z) > 6) { this.rest(me); return 0; } // carried somewhere else
    if (dt <= 0) return 0;
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), follow = k => 1 - Math.exp(-dt * k);
    const v = ((me.x - last.x) * s - (me.z - last.z) * c) / dt, rate = wrap(me.yaw - last.yaw) / dt;
    this.last = { x: me.x, z: me.z, yaw: me.yaw };
    this.time += dt;
    this.pace += (v - this.pace) * follow(8);
    this.turn += (rate - this.turn) * follow(5);
    this.roar = Math.max(0, this.roar - dt);
    this.stoop(me, follow(4));
    const hit = me.h > .05 ? this.hang(me) : this.tread(me, dt, v, rate);
    this.trail(me, dt);
    return hit;
  }
  /** Ducks for tunnels and bridges, before the head gets there. */
  stoop(me, w) {
    let roof = Infinity;
    for (const ahead of [-1.5, 0, 2.5, 5]) roof = Math.min(roof, this.ceiling(me.x + Math.sin(me.yaw) * ahead * SIZE, me.z - Math.cos(me.yaw) * ahead * SIZE));
    this.duck += (clamp((TALL + .4 - (roof - me.y)) / (TALL - LOW)) - this.duck) * w;
  }
  hang(me) {
    for (const f of this.feet) Object.assign(f, this.home(f, me), { y: me.y, yaw: me.yaw, up: 0, from: null });
    return 0;
  }
  /** Whether both feet stand about where they belong. */
  settled(me) { return this.feet.every(f => { const p = this.home(f, me); return !f.from && Math.hypot(f.x - p.x, f.z - p.z) < .4 && Math.abs(wrap(f.yaw - me.yaw)) < .3; }); }
  tread(me, dt, v, rate) {
    const speed = Math.abs(v), { long, down } = strideOf(v), way = Math.sign(v), lead = long * clamp(speed / 1.5); // standing, a step goes nowhere
    const least = this.settled(me) ? 0 : .75;
    this.phase = (this.phase + dt * Math.max(least, speed / long + Math.abs(rate) * .4)) % 1;
    let hit = 0;
    for (const f of this.feet) {
      const at = (this.phase + (f.side > 0 ? .5 : 0)) % 1;
      if (at < down) {
        if (f.from) { this.plant(f, f.to, me); hit = clamp(.45 + speed / 18); }
        continue;
      }
      const t = (at - down) / (1 - down);
      f.from ??= { x: f.x, y: f.y, z: f.z, yaw: f.yaw };
      f.to = this.home(f, me, way * lead * ((1 - t) * (1 - down) + down / 2));
      this.clear(f.to);
      const k = smooth(t), y = this.height(f.to.x, f.to.z);
      f.x = lerp(f.from.x, f.to.x, k); f.z = lerp(f.from.z, f.to.z, k); f.yaw = f.from.yaw + wrap(me.yaw - f.from.yaw) * k;
      f.up = Math.sin(Math.PI * t) * (.55 + clamp(speed / 13) * .45) * SIZE;
      f.y = lerp(f.from.y, y, k) + f.up;
    }
    return hit;
  }
  /** Each joint is drawn after the one before it, the tip the most slowly, and stays out of the walls. */
  trail(me, dt) {
    const { tail } = this; let way = me.yaw;
    Object.assign(tail[0], this.behind(me, TAIL[0][0]));
    for (let i = 1; i < tail.length; i++) {
      const p = tail[i], q = tail[i - 1], long = TAIL[i][0] - TAIL[i - 1][0], stiff = 1 - Math.exp(-dt * (5.5 - i * .65));
      const sway = .05 * Math.sin(this.time * 1.1 - i * .7) + .07 * clamp(Math.abs(this.pace) / 3) * Math.sin(this.phase * 2 * Math.PI - i * .8);
      let yaw = Math.atan2(q.x - p.x, p.z - q.z);
      yaw += wrap(way + sway - yaw) * stiff;
      yaw = way + clamp(wrap(yaw - way), -.7, .7);
      p.x = q.x - Math.sin(yaw) * long; p.z = q.z + Math.cos(yaw) * long;
      this.wall(p, .3 * SIZE);
      way = Math.atan2(q.x - p.x, p.z - q.z);
      p.x = q.x - Math.sin(way) * long; p.z = q.z + Math.cos(way) * long;
    }
    this.lay(me);
  }
  lay(me) {
    this.tail.forEach((p, i) => { p.y = this.height(p.x, p.z) + TAIL[i][1] * (1 - this.duck * .3) + Math.max(0, me?.h ?? 0); });
    if (me) this.tail[0].y = me.y + TAIL[0][1] * (1 - this.duck * .4);
  }
  bellow() { if (this.roar > .5) return false; this.roar = ROAR; return true; }
  /** How far the mouth stands open, 0 to 1. */
  get mouth() { const t = ROAR - this.roar; return this.roar > 0 ? smoothstep(0, .25, t) * (1 - smoothstep(1.3, ROAR, t)) : 0; }
  /** Up and down with every step. */
  get bob() { return Math.cos(this.phase * 4 * Math.PI) * -.09 * SIZE * clamp(Math.abs(this.pace) / 2.5); }
  /** Where the eyes are: height over the ground, and how far before the middle. */
  get eye() { return { up: lerp(EYE, 2.3 * SIZE, this.duck) + this.bob, ahead: lerp(1.6, 3.4, this.duck) * SIZE }; }
}
