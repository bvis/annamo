import { PIGEONS } from '#city/facts';
import { hash } from './hash.js';
import { openGround } from './plaza.js';
/* Where pigeons gather and what they do. Nothing in here draws: see pigeons.js. */
const FREE = 13;
/** The flocks of a tile, in its own metres: on the famous squares, in every plaza (tools/squares.py) and, `most` of them, by fountains, benches and café tables elsewhere. */
export function roosts(tile, most = 9) {
  const T = tile.W.things, out = [], { clear, inBuilding } = openGround(tile), wide = (x, z) => clear(x, z) && [0, 1, 2, 3, 4, 5].every(k => { const a = k * Math.PI / 3; return tile.paved(x + 2.1 * Math.cos(a), z + 2.1 * Math.sin(a)); });
  // how far out they may circle before a house is in the way
  const room = (x, z) => { let r = FREE; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; for (let d = 3; d < r; d += 1.5) if (inBuilding(x + d * Math.cos(a), z + d * Math.sin(a))) r = Math.max(2.5, d - 1.5); } return r; };
  const add = (x, z, n, spread, apart = 34) => { if (!out.some(f => Math.hypot(f.x - x, f.z - z) < apart)) out.push({ x, z, n, spread, room: room(x, z), seed: hash(x * 10, z * 10, 71) }); };
  // as near to the middle as the pavement allows
  const settle = (a, b, n, spread, tries) => { if (a < 0 || b < 0 || a >= 400 || b >= 400) return; for (let k = 0; k < tries; k++) { const d = k * .5, X = a + d * Math.cos(k * 2.4), Z = b + d * Math.sin(k * 2.4); if (wide(X, Z)) return add(X, Z, n, spread, 14); } };
  for (const [x, z, n, spread] of PIGEONS) settle(x - tile.ox, z - tile.oz, n, spread, 60);
  const F = tile.W.flocks ?? []; for (let i = 0; i < F.length; i += 4) settle(F[i] * .1, F[i + 1] * .1, F[i + 3], F[i + 2] * .1, 14);
  most += out.length;
  const near = [...(T.fount ?? []).map(r => [r, .75]), ...(T.bench ?? []).map(r => [r, .3]), ...(T.table ?? []).map(r => [r, .22])].map(([r, chance], i) => [hash(r[0] * 10, r[1] * 10, 73) / chance, r]).filter(q => q[0] < 1).sort((p, q) => p[0] - q[0]);
  for (const [, r] of near) {
    if (out.length >= most) break;
    for (let k = 0; k < 6; k++) { const a = (hash(r[0] * 10, r[1] * 10, 79) + k / 6) * Math.PI * 2, x = r[0] + 3.6 * Math.cos(a), z = r[1] + 3.6 * Math.sin(a); if (wide(x, z)) { add(x, z, 9 + (hash(x * 10, z * 10, 83) * 14 | 0), 2.8); break; } }
  }
  return out;
}
/** Walks across the plazas of a tile: long rounds from one open place to another, in the city's metres. Flocks stand on the same places, so they have to make way. */
export function strolls(tile, most = 8) {
  const F = tile.W.flocks ?? [], out = [], { clear } = openGround(tile), at = []; for (let i = 0; i < F.length; i += 4) at.push([F[i] * .1, F[i + 1] * .1, F[i + 2] * .1]);
  for (let i = 0; i < at.length && out.length < most; i++) for (let j = i + 1; j < at.length && out.length < most; j++) {
    const [a, b, r] = at[i], [c, d, s] = at[j], l = Math.hypot(c - a, d - b); if (l > 62) continue; const x = (c - a) / l, z = (d - b) / l;
    // as wide as the smaller place allows, or else narrower
    for (const w of [Math.min(r, s), 1.8]) {
      const p = [[-w * .6, -w], [l + w * .6, -w], [l + w * .6, w], [-w * .6, w]].map(([u, v]) => [a + x * u - z * v, b + z * u + x * v]);
      if (p.every((q, k) => { const e = p[(k + 1) % 4], n = Math.ceil(Math.hypot(e[0] - q[0], e[1] - q[1]) / 1.5); for (let h = 0; h < n; h++) if (!clear(q[0] + (e[0] - q[0]) * h / n, q[1] + (e[1] - q[1]) * h / n)) return false; return true; })) { out.push(p.flatMap(([u, v]) => [u + tile.ox, v + tile.oz])); break; }
    }
  }
  return out;
}
const TAU = Math.PI * 2, turn = (from, to, most) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, d)); };
/** A flock on the ground or in the air. `at` is in the city's metres; `floor(x, z)` gives the height, `free(x, z)` whether a bird may walk there. */
export class Flock {
  constructor(at, floor, free = () => true, rnd = Math.random) {
    Object.assign(this, at, { floor, free, rnd, birds: [], T: 0, calm: 9, away: false, way: rnd() < .5 ? -1 : 1, up: 0 });
    for (let i = 0; i < at.n; i++) { const [x, z] = this.spot(); this.birds.push({ x, y: floor(x, z), z, yaw: rnd() * TAU, vx: 0, vy: 0, vz: 0, air: false, late: -1, go: null, wait: rnd() * 3, step: 0, peck: 0, tone: rnd(), size: .92 + rnd() * .16, beat: rnd(), flap: 0, bank: 0 }); }
  }
  spot() { let x = this.x, z = this.z; for (let k = 0; k < 8; k++) { const a = this.rnd() * TAU, r = Math.sqrt(this.rnd()) * this.spread, X = this.x + r * Math.cos(a), Z = this.z + r * Math.sin(a); if (this.free(X, Z) && (k > 5 || !this.taken(X, Z, .34))) { x = X; z = Z; break; } } return [x, z]; }
  /** Whether another bird than b stands within `room` metres, or is about to land there. */
  taken(x, z, room, b) { return this.birds.some(o => o !== b && (o.air ? o.land && Math.hypot(o.land[0] - x, o.land[1] - z) < room : Math.hypot(o.x - x, o.z - z) < room)); }
  /** Birds in the air. */
  get flying() { return this.birds.reduce((n, b) => n + (b.air ? 1 : 0), 0); }
  scare(b, late = 0) { if (!b.air && b.late < 0) b.late = late; }
  /** movers: {x, z, v} with v in m/s; roost: they are to leave for the night. Returns how many took off just now. */
  update(dt, movers, roost = false) {
    this.T += dt; let rose = 0; const near = movers.filter(m => Math.hypot(m.x - this.x, m.z - this.z) < this.spread + 9);
    // people strolling by do not keep the others from landing
    const danger = near.some(m => Math.hypot(m.x - this.x, m.z - this.z) < this.spread + 2.2 && m.v > 2.3); this.calm = danger ? 0 : this.calm + dt;
    if (roost && !this.away) { this.away = true; for (const b of this.birds) this.scare(b, this.rnd() * 2.5); } else if (!roost && this.away) { this.away = false; }
    for (const b of this.birds) {
      if (b.late >= 0 && (b.late -= dt) < 0) { b.late = -1; this.rise(b, near); rose++; }
      if (b.air) this.fly(b, dt); else this.walk(b, dt, near);
    }
    return rose;
  }
  rise(b, near) {
    let dx = b.x - this.x, dz = b.z - this.z, best = 1e9; for (const m of near) { const d = Math.hypot(b.x - m.x, b.z - m.z); if (d < best) { best = d; dx = b.x - m.x; dz = b.z - m.z; } }
    const l = Math.hypot(dx, dz) || 1, s = 2 + this.rnd() * 1.5, a = (this.rnd() - .5) * 1.1, c = Math.cos(a), q = Math.sin(a);
    Object.assign(b, { air: true, since: 0, vx: (dx * c - dz * q) / l * s, vz: (dx * q + dz * c) / l * s, vy: 2.6 + this.rnd() * 1.2, ang: Math.atan2(b.z - this.z, b.x - this.x), high: 5 + this.rnd() * 4, wide: this.room * (.62 + this.rnd() * .34), stay: 4 + this.rnd() * 4.5, land: null });
  }
  walk(b, dt, near) {
    let fear = 0, fx = 0, fz = 0;
    for (const m of near) {
      const x = b.x - m.x, z = b.z - m.z, d = Math.hypot(x, z) || 1, reach = 1 + .62 * Math.min(9, m.v);
      if (d < reach * .62 && m.v > .3) { // too close: up, and most of those around it too
        this.scare(b, this.rnd() * .12);
        for (const o of this.birds) if (o !== b && !o.air && Math.hypot(o.x - b.x, o.z - b.z) < 1.6 + m.v * .35 && this.rnd() < .5 + m.v * .07) this.scare(o, .06 + this.rnd() * .4);
        return;
      }
      if (d < reach + .7) { fear = 1; fx += x / d / d; fz += z / d / d; }
    }
    if (fear) { const l = Math.hypot(fx, fz) || 1; b.go = [b.x + fx / l * 1.2 + fz / l * (b.tone - .5), b.z + fz / l * 1.2 - fx / l * (b.tone - .5)]; b.wait = 0; } // hurries aside first
    b.wait -= dt; b.peck = Math.max(0, b.peck - dt); b.flap = 0;
    if (b.wait > 0) return;
    if (!b.go) { if (this.rnd() < .55) { b.peck = .55; b.wait = .6 + this.rnd() * .5; if (this.rnd() < .4) return; } b.go = this.rnd() < .7 ? [b.x + (this.rnd() - .5) * 1.6, b.z + (this.rnd() - .5) * 1.6] : this.spot(); }
    const x = b.go[0] - b.x, z = b.go[1] - b.z, d = Math.hypot(x, z), v = fear ? .85 : .28;
    b.yaw = turn(b.yaw, Math.atan2(-x, -z), dt * (fear ? 11 : 5));
    const s = v * dt, X = b.x - Math.sin(b.yaw) * s, Z = b.z - Math.cos(b.yaw) * s;
    if (d < .08 || !this.free(X, Z) || Math.hypot(X - this.x, Z - this.z) > this.spread + 3) { b.go = null; b.wait = .3 + this.rnd() * 2.2; if (this.taken(b.x, b.z, .2, b)) { b.go = [b.x + (this.rnd() - .5) * 1.4, b.z + (this.rnd() - .5) * 1.4]; b.wait = this.rnd() * .3; } return; }
    b.x = X; b.z = Z; b.y = this.floor(X, Z); b.step += s;
  }
  fly(b, dt) {
    b.since += dt; let x, y, z, most = 8.5; const base = this.floor(this.x, this.z);
    if (!b.land && !this.away && b.since > b.stay && this.calm > 2.5) b.land = this.spot();
    if (b.land && this.calm < .1 && b.y - base > 1.2) { b.land = null; b.stay = b.since + 2 + this.rnd() * 3; }
    if (b.land) { [x, z] = b.land; const d = Math.hypot(x - b.x, z - b.z); y = this.floor(x, z) + Math.min(6, d * .55); most = 1.1 + Math.min(6.5, d * 1.05); }
    else { b.ang += this.way * dt * Math.min(1.5, 6.5 / b.wide); x = this.x + b.wide * Math.cos(b.ang); z = this.z + b.wide * Math.sin(b.ang); y = base + (this.away ? 40 : b.high + Math.sin(this.T * .9 + b.tone * 9) * .6); }
    let dx = x - b.x, dy = y - b.y, dz = z - b.z; const d = Math.hypot(dx, dy, dz) || 1;
    if (b.land && d < .22) { Object.assign(b, { air: false, x, y: this.floor(x, z), z, vx: 0, vy: 0, vz: 0, wait: .4 + this.rnd(), go: null, bank: 0, flap: 0 }); return; }
    const v = Math.min(most, d * 1.7) / d, k = 1 - Math.exp(-dt * (b.since < .7 ? 1.4 : 3.2)); b.vx += (dx * v - b.vx) * k; b.vy += (Math.min(4, dy * v) - b.vy) * k; b.vz += (dz * v - b.vz) * k;
    b.x += b.vx * dt; b.y = Math.max(this.floor(b.x, b.z) + .02, b.y + b.vy * dt); b.z += b.vz * dt;
    const was = b.yaw; if (Math.hypot(b.vx, b.vz) > .3) b.yaw = turn(b.yaw, Math.atan2(-b.vx, -b.vz), dt * 7);
    const rate = dt > 0 ? Math.atan2(Math.sin(b.yaw - was), Math.cos(b.yaw - was)) / dt : 0; b.bank += (Math.max(-.8, Math.min(.8, rate * .35)) - b.bank) * Math.min(1, dt * 5);
    // hard strokes on the way up and to brake, now and then a glide in between
    const glide = b.since > 1.5 && !b.land && Math.sin(this.T * 1.3 + b.tone * 20) > .55; b.flap += ((glide ? .12 : 1) - b.flap) * Math.min(1, dt * 7); b.beat = (b.beat + dt * (b.since < 1 ? 9 : 6.5)) % 1;
  }
}
