import { WORDS } from '#city/facts';
import { clamp } from '../shared/numbers.js';

// Speeds are metres per second.
export const travel = {
  scooter: { label: 'Scooter', width: .7, length: 1.8, radius: .42 },
  foot: { label: 'Walk / run', width: .54, length: .6, radius: .28, max: 5 },
  bike: { label: 'Bicycle', width: .65, length: 1.8, radius: .39, max: 12.5 },
  car: { label: 'Compact car', width: 1.46, length: 3.55, radius: .77, max: 120 / 3.6 },
  aranya: { label: WORDS.swinger, width: .54, length: .6, radius: .34, max: 60 }, // moved by swing.js
  glider: { label: 'Hang glider', width: .54, length: .6, radius: .28, max: 5 },
  lizard: { label: WORDS.lizard, width: 3.4, length: 4, radius: 1.5, max: 13 }, // its feet and tail: lizardWalk.js
  drone: { label: 'Camera drone', width: .7, length: .7, radius: .4, max: 16 }, // moved by drone.js
};

/** On legs of one's own: speed walking, running and backwards, how fast it gets there and how fast it turns. */
const AFOOT = { walk: 1.55, run: 5, back: 1.65, slow: 10, gain: 8, turn: 2.35 };
const LEGS = { foot: AFOOT, glider: AFOOT, lizard: { walk: 4.6, run: 13, back: 2.8, slow: 8, gain: 5, turn: 1.2 } };
export const walks = id => Object.hasOwn(LEGS, id);
/** What carries parcels and follows a tour by itself. */
export const ordinary = id => !['aranya', 'glider', 'lizard', 'drone'].includes(id);

export function switchTravel(me, id) {
  if (!Object.hasOwn(travel, id)) return;
  Object.assign(me, {
    travel: id, v: 0, lat: 0, yawRate: 0, steer: 0, lean: 0, slip: 0,
    pitch: 0, dive: 0, hold: 0, gear: 1, h: 0, vy: 0, spin: 0,
    roll: 0, stride: 0, braking: false, stand: false, hands: false, foot: true,
    // of the new handling (handling.js): eased steering, pedals, springs, grip and what is left of a hit
    stick: 0, pedal: 0, throttle: 0, load: 0, loose: 0, bank: 0, bankSpeed: 0, leanSpeed: 0, diveSpeed: 0, bob: 0, bobSpeed: 0, wobble: 0, shaking: 0
  });
}

// 5-speed Fiat 500 gear ratios for engine audio & shift feel.
const GEARS = [0, 9.5, 16.5, 23, 29, 36];
export function carGearRpm(speed) {
  const v = Math.abs(speed);
  let gear = 1;
  while (gear < 5 && v > GEARS[gear]) gear++;
  const lo = gear === 1 ? 0 : GEARS[gear - 1] * .72;
  const hi = GEARS[gear];
  const rpm = clamp((v - lo) / Math.max(1, hi - lo), 0, 1);
  return { gear, rpm };
}

/** Brakes down to a stop, stands for `hold` seconds, and only then rolls backwards, at `most` m/s. Below `slow` it counts as standing. */
export function brakeOrHold(me, dt, brake, { slow, force, hold, back, most }) {
  if (me.v > slow) {
    if (brake) me.v = Math.max(0, me.v - force * brake * dt);
    me.hold = hold;
  } else if (!brake) {
    if (me.v === 0) me.hold = 0;
  } else if (me.v >= -.05 && me.hold > 0) {
    me.v = 0;
    me.hold = Math.max(0, me.hold - dt);
  } else {
    me.hold = 0;
    me.v = Math.max(-most, me.v - back * brake * dt);
  }
}

/**
 * Compact car, bicycle, and foot dynamics.
 * Optional 7th arg `{ skid, wet, up }` enables handbrake drift, wet-road grip loss,
 * and pavement drag while keeping 6-arg callers fully compatible.
 */
export function drive(me, dt, go, brake, turn, boost, opts = {}) {
  const legs = LEGS[me.travel], car = me.travel === 'car';
  const skid = !!opts.skid, wet = clamp(opts.wet ?? 0), up = !!opts.up;
  if (legs) {
    const target = brake ? -legs.back * brake : go * (boost ? legs.run : legs.walk);
    me.v += Math.max(-legs.slow * dt, Math.min(legs.gain * dt, target - me.v));
    me.lat = 0; me.yawRate = 0; me.slip = 0; me.dive = 0;
    me.yaw += turn * legs.turn * dt;
    return;
  }
  if (!car) {
    // Bicycle: light, nimble, coasts freely, leans into turns, no reverse under braking.
    const cap = boost ? travel.bike.max : 7.5;
    if (brake) {
      if (me.v > 0) me.v = Math.max(0, me.v - brake * (5.8 - 1.1 * wet) * dt);
    } else if (go && me.v < cap) {
      const force = boost ? 3.3 : 2.1;
      me.v = Math.min(cap, me.v + dt * go * force * (1 - .62 * me.v / cap));
    } else if (!go || me.v > cap) {
      const drag = me.v < 0 ? 3 : .43 + .007 * me.v ** 2;
      me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), drag * dt);
    }
    const base = 1.06, v2 = Math.max(1, me.v ** 2);
    const limit = Math.min(.72, Math.atan((9.5 - 2 * wet) * base / v2) + .02);
    const centering = Math.abs(turn) < .05 || Math.sign(turn) !== Math.sign(me.steer);
    me.steer += (turn * limit - me.steer) * (1 - Math.exp(-dt * (centering ? 12 : 8.5)));
    const yawRate = me.v * Math.tan(me.steer) / base;
    me.yaw += yawRate * dt;
    me.lat = 0; me.slip = 0; me.dive = 0; me.yawRate = yawRate;
    me.lean += (clamp(Math.atan(me.v * yawRate / 9.81), -.65, .65) - me.lean) * (1 - Math.exp(-dt * 8));
    return;
  }

  // Compact car (Fiat 500): responsive city torque, speed-sensitive steering,
  // 2D tire-grip & controllable handbrake drift, wet-road grip loss, body roll & pitch.
  const prevV = me.v, cap = travel.car.max, speed = Math.abs(me.v);
  const gripEnv = 1 - .24 * wet;
  me.lat ??= 0; me.yawRate ??= 0; me.hold ??= 0; me.dive ??= 0;

  brakeOrHold(me, dt, brake, { slow: .08, force: 13.5 * gripEnv, hold: .24, back: 3.6, most: 4 });
  if (!brake) {
    if (go && me.v < cap) {
      // If reversing and pressing throttle, brake smoothly back to forward first.
      if (me.v < 0) me.v = Math.min(0, me.v + 12 * go * dt);
      else {
        const force = (boost ? 9.6 : 7.4) * (1 - .1 * wet);
        const drag = .48 + .0017 * me.v * me.v + (up ? 1.3 : 0);
        const driveA = go * force * (1 - .54 * me.v / cap) - drag;
        me.v = Math.min(cap, Math.max(0, me.v + driveA * dt));
      }
    } else if (!go || me.v > cap) {
      const drag = me.v < 0 ? 3.8 : .68 + .0021 * me.v * me.v + (up ? 1.3 : 0);
      me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), drag * dt);
    }
  }

  // Handbrake (`C` / skid): slows rear wheels gently and loosens tail grip for tight city corners.
  if (skid && speed > .2) {
    me.v -= Math.sign(me.v) * Math.min(speed, (5.8 * gripEnv) * dt);
  }

  // Speed-sensitive steering with tight urban lock (0.64 rad) and comfortable highway authority.
  const base = 2.3;
  const aLatMax = (11.5 * gripEnv) * (skid ? 1.18 : 1);
  const steerLimit = Math.min(.64, Math.atan(aLatMax * base / Math.max(8, speed * speed)) + .042);
  const shapedTurn = Math.sign(turn) * Math.pow(Math.abs(turn), 1.12);
  const targetSteer = shapedTurn * steerLimit;
  const centering = Math.abs(turn) < .05 || (me.steer !== 0 && Math.sign(turn) !== Math.sign(me.steer));
  const steerRate = centering ? 13 : clamp(8.2 - speed * .1, 4.8, 8.2);
  me.steer += (targetSteer - me.steer) * (1 - Math.exp(-dt * steerRate));

  // Target yaw rate from steering geometry + handbrake oversteer bite.
  const revDamp = me.v < 0 ? .82 : 1;
  const handbrakeTurn = skid && me.v > 3.5 && Math.abs(turn) > .08 ? 1.38 : 1;
  const targetYaw = (me.v * Math.tan(me.steer) / base) * revDamp * handbrakeTurn;
  const yawResp = skid ? 7.5 : (11.5 * gripEnv + 2);
  me.yawRate += (targetYaw - me.yawRate) * (1 - Math.exp(-dt * yawResp));
  me.yaw += me.yawRate * dt;

  // 2D lateral tire slip: cornering pushes velocity sideways; tire grip pulls lateral velocity back to 0.
  const aLat = me.v * me.yawRate;
  const loadRatio = Math.abs(aLat) / Math.max(1, aLatMax);
  const slipBuild = skid && speed > 3 ? .92 : clamp(.22 + Math.max(0, loadRatio - .65) * .65 + .18 * wet, .2, .75);
  me.lat -= aLat * dt * slipBuild;
  const latGrip = (skid && speed > 2.5 ? 2.5 : (10.5 - Math.min(4.2, Math.max(0, loadRatio - .75) * 6))) * gripEnv;
  me.lat *= Math.exp(-Math.max(1.2, latGrip) * dt);
  if (Math.abs(me.lat) < .002) me.lat = 0;

  // Tire scrub bleeds a little forward speed during hard slides (not during straight-line accel).
  if (Math.abs(me.lat) > .35 && speed > 2) {
    const scrub = Math.min(Math.abs(me.lat) * .48, 3.2) * dt;
    me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), scrub);
  }

  // Slip angle, outward chassis body roll (negative lean on right turn), and brake dive / accel squat.
  const rawSlip = speed > 1.5 ? clamp(Math.atan2(me.lat, speed), -.55, .55) : 0;
  me.slip += (rawSlip - me.slip) * (1 - Math.exp(-dt * 12));
  if (Math.abs(me.slip) < .002) me.slip = 0;

  const targetRoll = clamp(-aLat / 9.81 * .078, -.09, .09);
  me.lean += (targetRoll - me.lean) * (1 - Math.exp(-dt * 9));

  const aLong = dt > 1e-5 ? (me.v - prevV) / dt : 0;
  const targetDive = clamp(aLong * .0045, -.058, .042);
  me.dive += (targetDive - me.dive) * (1 - Math.exp(-dt * 10));
  me.gear = carGearRpm(me.v).gear;
}

/**
 * Classic scooter physics: nimble high-speed lean cornering, caster self-centering,
 * real powerslide on `skid`, wet-road grip/braking scaling, brake-hold before paddle reverse,
 * and full stunt support (wheelie, stoppie, no-hands, air spin).
 */
export function driveScooter(me, dt, input, env = {}) {
  const { go = 0, brake = 0, turn = 0, boost = false, skid = false, wheel = false, hands = false } = input;
  const air = !!env.air, up = !!env.up, wet = clamp(env.wet ?? 0);
  const v = Math.abs(me.v), prevV = me.v, gripEnv = 1 - .22 * wet;
  me.lat ??= 0; me.hold ??= 0; me.dive ??= 0; me.yawRate ??= 0;

  me.stand = boost && go > .3;
  me.braking = brake > .1;
  me.hands = !!hands && v > 3;
  const max = me.stand ? 25 : 12.5, top = me.stand ? 27.4 : 14.4; // 90 and 45 km/h

  if (!air) {
    if (go && me.v < max) {
      if (me.v < 0) me.v = Math.min(0, me.v + 9 * go * dt);
      else me.v = Math.min(max, me.v + (me.stand ? 7.2 : 3.6) * go * (1 - me.v / top) ** .6 * dt * 1.2);
    }
    brakeOrHold(me, dt, brake, { slow: .12, force: 8.4 * gripEnv, hold: .22, back: 1.8, most: 1.4 });
    if (skid && v > .1) me.v -= Math.sign(me.v) * Math.min(v, (3.4 * gripEnv) * dt);
    if (!go && !brake && me.v > .3) me.v -= Math.min(me.v, 1.05 * dt); // regenerative engine braking
    me.v -= me.v * (.028 + v * .0035 + (up ? .025 : 0)) * dt * (go ? .5 : 1);
    if (!go && !brake && Math.abs(me.v) < .12) me.v = 0;
    if (me.v < 0 && !brake) me.v = Math.min(0, me.v + 3.2 * dt);
  }

  // Lean-limited cornering envelope: nimble 13-14 m turns at 45 km/h, smooth sweeping carves at 80+ km/h.
  const aLatMax = 10.8 * gripEnv;
  const lim = Math.min(.64, Math.atan(aLatMax * 1.3 / Math.max(4, v * v)) + .025);
  const centering = Math.abs(turn) < .05 || (me.steer !== 0 && Math.sign(turn) !== Math.sign(me.steer));
  const rate = me.hands ? (centering ? 3.6 : 2.2) : (centering ? 13.5 : 8.5);
  me.steer += (turn * lim - me.steer) * (1 - Math.exp(-dt * rate));

  const sliding = skid && !air && v > 2.2;
  const w = (me.v * Math.tan(me.steer) / 1.3) * (sliding ? 1.25 : 1);
  me.yawRate = w;

  if (!air) {
    me.yaw += w * dt;
    // Real rear-wheel powerslide lateral velocity during skid, snapping smoothly back on release.
    const slipBuild = sliding ? .85 : .14 + .15 * wet;
    me.lat -= me.v * w * dt * slipBuild;
    const latGrip = (sliding ? 2.6 : 12.5) * gripEnv;
    me.lat *= Math.exp(-latGrip * dt);
    if (Math.abs(me.lat) < .002) me.lat = 0;
  } else if (skid) {
    me.spin += turn * 7.5 * dt;
    me.yaw += turn * 7.5 * dt;
  }

  // Blend real slide angle with expressive counter-tail visual slip when holding C.
  const dynSlip = !air && v > 2 ? clamp(Math.atan2(me.lat, v), -.55, .55) : 0;
  const targetSlip = sliding ? clamp(turn * .58 - dynSlip * .55, -.75, .75) : -dynSlip * .35;
  me.slip += (targetSlip - me.slip) * (1 - Math.exp(-dt * 6));
  if (Math.abs(me.slip) < .002) me.slip = 0;

  me.lean += (clamp(Math.atan(me.v * w / 9.8), -.72, .72) - me.slip * .18 - me.lean) * (1 - Math.exp(-dt * 9));

  const goal = wheel && !air ? (brake && v > 2 ? -.62 : .72) : 0;
  me.pitch += (goal - me.pitch) * (1 - Math.exp(-dt * (goal ? 3.4 : 7)));
  if (Math.abs(me.pitch) < .003) me.pitch = 0;

  const aLong = !air && dt > 1e-5 ? (me.v - prevV) / dt : 0;
  const targetDive = goal ? 0 : clamp(aLong * .0055, -.07, .055);
  me.dive += (targetDive - me.dive) * (1 - Math.exp(-dt * 10));
}

/** Integrates both forward (`me.v`) and lateral slip (`me.lat`) velocity into world (x, z). */
export function integrateMove(me, dt) {
  const a = me.yaw, s = Math.sin(a), c = Math.cos(a), lat = me.lat ?? 0;
  me.x += (s * me.v + c * lat) * dt;
  me.z += (-c * me.v + s * lat) * dt;
}

export function limitSpeed(id, v) {
  if (id === 'scooter') return v;
  return Math.max(id === 'car' ? -4 : -(LEGS[id]?.back ?? 0), Math.min(travel[id].max, v));
}

// Three overlapping discs keep the nose and tail clear of kerbs and walls.
export function resolveWalls(me, solid) {
  const radius = travel[me.travel].radius;
  if (me.travel !== 'car') return solid.out(me, radius, me.gy, me.travel === 'lizard');
  let hit = null;
  for (const d of [0, 1.02, -1.02]) {
    const x = Math.sin(me.yaw) * d, z = -Math.cos(me.yaw) * d;
    const point = { x: me.x + x, z: me.z + z };
    const normal = solid.out(point, radius, me.gy);
    if (normal) { hit = normal; me.x = point.x - x; me.z = point.z - z; }
  }
  return hit;
}

/** The speed over the ground, split at something hit: `into` it (below zero) and `past` it. */
function split(me, nx, nz) {
  const fx = Math.sin(me.yaw), fz = -Math.cos(me.yaw), lat = me.lat ?? 0;
  const vx = fx * me.v - fz * lat, vz = fz * me.v + fx * lat;
  return { fx, fz, vx, vz, into: vx * nx + vz * nz, past: vz * nx - vx * nz };
}
/** The other way round: `keep` of the speed past it, and `off` it at so many m/s, become speed ahead and sideways slip. */
function join(me, { fx, fz, past }, nx, nz, keep, off) {
  const vx = -nz * past * keep + nx * off, vz = nx * past * keep + nz * off;
  me.v = vx * fx + vz * fz;
  me.lat = (vz * fx - vx * fz) * .5;
}

/**
 * Resolves velocity after a wall pushout `hit = [nx, nz]`:
 * glancing scrapes slide smoothly along the wall with light friction instead of dead-stopping,
 * while head-on hits absorb momentum cleanly. Returns impact speed (m/s) for audio/shake.
 */
export function resolveWallImpact(me, hit, dt) {
  const [nx, nz] = hit;
  const was = split(me, nx, nz), { fx, fz } = was;
  if (was.into >= 0) return 0;

  const impact = -was.into;
  const speed = Math.hypot(was.vx, was.vz) || 1;
  const ratio = impact / speed; // 0 = parallel scrape, 1 = head-on crash
  const scrub = Math.max(.25, 1 - ratio * .65);
  const bounce = impact > 3 ? .08 * impact : 0;
  join(me, was, nx, nz, scrub, bounce);

  // Gently align heading along the wall on a shallow scrape so vehicles never glue to corners.
  if (ratio > .12 && ratio < .82 && Math.abs(me.v) > .5) {
    const side = fx * nz - fz * nx;
    me.yaw += Math.sign(side || 1) * Math.min(.045, ratio * dt * 3.2) * (me.v >= 0 ? 1 : -1);
  }
  return impact;
}

/** Resolves velocity after pushing out of a traffic vehicle along unit normal `(nx, nz)`. */
export function resolveCarBump(me, nx, nz) {
  const was = split(me, nx, nz), impact = -was.into;
  if (impact <= 0) return 0;
  join(me, was, nx, nz, .72, Math.min(1.6, impact * .22));
  return impact;
}
