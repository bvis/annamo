/* How a dog keeps to its owner, and what dogs do on their own in a dog area. Nothing in here draws: see dogs.js. */
import { turnTo as turn } from '../shared/numbers.js';
export const LEASH = 1.75;
class Dog {
  constructor(breed, size, rnd) { Object.assign(this, { breed, size, rnd, x: null, z: null, yaw: 0, v: 0, step: rnd(), sniff: 0, wag: .4, tone: rnd(), T: rnd() * 60 }); }
  /** One stretch of trot: legs keep time with the ground covered. `long` is how far one round of the legs carries. */
  move(vx, vz, dt, long) {
    this.x += vx * dt; this.z += vz * dt; const v = Math.hypot(vx, vz); this.v += (v - this.v) * Math.min(1, dt * 9);
    this.step = (this.step + v * dt / long) % 1; if (v > .12) this.yaw = turn(this.yaw, Math.atan2(-vx, -vz), dt * 8);
  }
}
/** A dog on a leash. */
export class Walked extends Dog {
  constructor(breed, size, rnd = Math.random) { super(breed, size, rnd); this.next = 5 + rnd() * 22; this.spot = null; this.stay = 0; this.side = 1; }
  /** The owner stands still while the dog looks into something. */
  get holds() { return this.spot !== null; }
  /** o: the owner {x, z, yaw}; find(x, z): something worth a sniff nearby, or null; free(x, z): pavement or not. */
  update(dt, o, find = () => null, free = () => true) {
    this.T += dt; const fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), lx = fz, lz = -fx; // ahead of the owner, and to the left
    if (this.x === null || Math.hypot(this.x - o.x, this.z - o.z) > 6) { this.x = o.x + lx * .55 + fx * .4; this.z = o.z + lz * .55 + fz * .4; this.yaw = o.yaw; this.spot = null; this.v = 0; }
    this.next -= dt; if (!this.spot && this.next < 0) { this.next = 14 + this.rnd() * 26; const s = find(this.x, this.z); if (s && Math.hypot(s.x - o.x, s.z - o.z) < LEASH + .1) { this.spot = s; this.stay = 2.8 + this.rnd() * 3.6; this.late = 7; } }
    let x, z, near = 0;
    if (this.spot) {
      const a = this.x - this.spot.x, b = this.z - this.spot.z, d = Math.hypot(a, b) || 1, off = (this.spot.r ?? .16) + .56 * this.size; x = this.spot.x + a / d * off; z = this.spot.z + b / d * off; near = Math.hypot(x - this.x, z - this.z);
      if (near < .16 || (this.late -= dt) < 0) { this.stay -= dt; this.yaw = turn(this.yaw, Math.atan2(a, b), dt * 5); } if (this.stay < 0) this.spot = null;
    } else {
      const ahead = .5 + .38 * Math.sin(this.T * .37) + .16 * Math.sin(this.T * 1.1), wide = s => .5 + .12 * Math.sin(this.T * .53) * s, put = s => [o.x + lx * wide(s) * s + fx * ahead, o.z + lz * wide(s) * s + fz * ahead];
      if (this.shift > 0) this.shift -= dt; else if (!free(...put(this.side)) && free(...put(-this.side))) { this.side *= -1; this.shift = 3; } [x, z] = put(this.side); near = Math.hypot(x - this.x, z - this.z);
    }
    const v = near < .04 ? 0 : Math.min(3.4, near * 2.6), k = near || 1; this.pull ??= [0, 0]; const s = 1 - Math.exp(-dt * 7); this.pull[0] += ((x - this.x) / k * v - this.pull[0]) * s; this.pull[1] += ((z - this.z) / k * v - this.pull[1]) * s;
    const [vx, vz] = this.pull;
    if (free(this.x + vx * dt, this.z + vz * dt) || !free(this.x, this.z)) this.move(vx, vz, dt, .62 * this.size + .22 * this.v);
    else { this.pull[0] = this.pull[1] = 0; this.move(0, 0, dt, .62 * this.size); }
    const a = this.x - o.x, b = this.z - o.z, d = Math.hypot(a, b); if (d > LEASH) { this.x = o.x + a / d * LEASH; this.z = o.z + b / d * LEASH; } else if (d < .34 && d > 0) { this.x = o.x + a / d * .34; this.z = o.z + b / d * .34; }
    const down = this.spot && near < .2 ? 1 : 0; this.sniff += (down - this.sniff) * Math.min(1, dt * 4); this.wag += ((down ? .75 : .32) - this.wag) * Math.min(1, dt * 2);
  }
}
/** A dog off the leash, inside a fence: `inside(x, z)` tells, `box` is [x, z, X, Z] round it. */
export class Loose extends Dog {
  constructor(breed, size, box, inside, rnd = Math.random) { super(breed, size, rnd); Object.assign(this, { box, inside, wait: rnd() * 3, pace: 2, pull: [0, 0] }); [this.x, this.z] = this.goal = this.pickGoal(); this.yaw = rnd() * 6; }
  pickGoal() { const [a, b, c, d] = this.box; for (let k = 0; k < 30; k++) { const x = a + this.rnd() * (c - a), z = b + this.rnd() * (d - b); if ([[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].every(([u, v]) => this.inside(x + u, z + v))) return [x, z]; } return this.x === null ? [(a + c) / 2, (b + d) / 2] : [this.x, this.z]; }
  update(dt, others = []) {
    this.T += dt; let v = 0; const friend = this.friend;
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.friend = this.rnd() < .45 ? others[this.rnd() * others.length | 0] : null; if (this.friend === this) this.friend = null; this.pace = this.friend ? 3.6 + this.rnd() * 1.4 : 1 + this.rnd() * this.rnd() * 4; this.goal = this.pickGoal(); this.run = 3 + this.rnd() * 5; } }
    else { if (friend) this.goal = [friend.x, friend.z]; const d = Math.hypot(this.goal[0] - this.x, this.goal[1] - this.z); if (d < (friend ? .9 : .25) || (this.run -= dt) < 0) { this.wait = .8 + this.rnd() * 4.5; this.friend = null; } else v = Math.min(this.pace, .4 + d * 1.6); }
    const x = this.goal[0] - this.x, z = this.goal[1] - this.z, d = Math.hypot(x, z) || 1, k = 1 - Math.exp(-dt * 4); this.pull[0] += (x / d * v - this.pull[0]) * k; this.pull[1] += (z / d * v - this.pull[1]) * k;
    if (!this.inside(this.x + this.pull[0] * dt * 3, this.z + this.pull[1] * dt * 3)) { this.pull[0] = this.pull[1] = 0; this.goal = this.pickGoal(); this.friend = null; }
    this.move(...this.pull, dt, .62 * this.size + .22 * this.v);
    const down = v === 0 && Math.sin(this.T * .8 + this.tone * 9) > -.1 ? 1 : 0; this.sniff += (down - this.sniff) * Math.min(1, dt * 4); this.wag += ((this.v > 1.5 || down ? .8 : .45) - this.wag) * Math.min(1, dt * 2);
  }
}
