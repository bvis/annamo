import { wading } from '../shared/river.js';
import { WORDS } from '#city/facts';
import { H } from '../shared/land.js';
import { clamp, lerp } from '../shared/numbers.js';
import { hinge } from '../traffic/articulation.js';
import { strideAt } from './gait.js';
import { R as WHEEL } from './scooter.js';
import { bounce, driveScooterWeighted, driveWeighted, kick, upset } from './handling.js';
import { drive, driveScooter, integrateMove, limitSpeed, resolveCarBump, resolveWallImpact, resolveWalls, travel, walks } from './travel.js';

/** How the rider moves above ground: what they ask for, then walls, cars, the edge of the city and the ground. */
export function makeRiding({ trip, me, controls, pad, flight, drone, aranya, lizard, pilot, showPilot, traffic, tiles, limit, solid, ground, weather, sound, say, hour }) {
  const { key, touch } = controls;
  let trick = { k: '', t: 0 }, honked = 0, grab = 0, edge = -9;

  const keepSafe = () => { trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; };
  /** Something was hit: one hears it, the picture shakes and so does the gamepad. */
  function jolt(strong, loud, shake, duration) {
    sound.thud(loud);
    trip.shake = Math.max(trip.shake, shake);
    pad.rumble(strong, duration);
  }

  function swing(dt, { go, brake, turn, boost }) {
    const p = pad.ride, up = touch.on && touch.y > -.3 ? 1 : go;
    const pace = touch.on ? clamp((touch.y - .12) / .6) : p.go ? p.go * (p.stand ? 1 : .6) : boost ? 1 : 0;
    trip.shake = Math.max(trip.shake, aranya.step(me, dt, { turn, go: up, brake, pace, hold: !!(key.Space || p.hop), haul: !!boost }));
    if (me.h < .05 && !solid.out({ x: me.x, z: me.z }, .5, me.gy)) keepSafe();
    sound.motor(aranya.swing.speed, 0, 0, false, 'aranya');
  }

  /** Whoever steers or brakes for a moment has the wheel again. */
  function takeOver(dt, { turn, brake }) {
    grab = Math.abs(turn) > .4 || brake > .4 ? grab + dt : 0;
    if (grab <= .12) return;
    pilot.off(me);
    showPilot();
    say('Autopilot off', 'The wheel is yours');
  }
  function letPilot(dt, profile, fast) {
    const cars = traffic.cars.filter(c => c.x < 1e5).map(c => [c, traffic.kinds[c.m]]);
    const trams = traffic.trams.bodies.map(c => [c, { w: c.w, l: 2 * c.half }]);
    pilot.step(me, dt, { ...profile, fast, cars: cars.concat(trams) });
  }
  /** Whether the new handling drives what is ridden; feet and paws keep their own. */
  const weighted = () => !!me.modern && !walks(me.travel);
  function push(dt, asked, air, up) {
    const { go, brake, turn, boost } = asked, p = pad.ride, id = me.travel, skid = p.skid || key.KeyC;
    if (pilot.on && !air) takeOver(dt, asked);
    if (pilot.on) {
      if (!air) letPilot(dt, travel[id], boost || p.go > .5 || key.KeyW || key.ArrowUp);
      if (!pilot.on) showPilot();
    } else if (id !== 'scooter') {
      me.braking = brake > .1;
      if (!air) (weighted() ? driveWeighted : drive)(me, dt, go, brake, turn, boost, { skid, wet: weather.ground, up });
    } else {
      (me.modern ? driveScooterWeighted : driveScooter)(me, dt, { go, brake, turn, boost, skid, wheel: p.wheel || key.KeyX, hands: !!(p.hands || key.KeyZ) }, { air, up, wet: weather.ground });
    }
  }

  function trickNow(v, air) {
    const car = me.travel === 'car';
    if (Math.abs(me.pitch) > .32) return me.pitch > 0 ? 'Wheelie' : 'Stoppie';
    if (me.hands) return 'No hands';
    if (air) return 'Air';
    if (v > 3 && Math.abs(me.slip) > (car ? .22 : .3)) return car ? 'Drift' : 'Skid';
    return '';
  }
  /** Says what a trick was once it is over, if it lasted. */
  function watchTricks(dt, v, air) {
    const k = trickNow(v, air);
    if (k !== trick.k) {
      if (trick.t > .7 && trick.k) {
        const spin = Math.round(Math.abs(me.spin) / Math.PI) * 180;
        say(trick.k === 'Air' && spin ? spin + '° spin' : trick.k, `${trick.t.toFixed(1)} s`);
      }
      trick = { k, t: 0 };
    }
    trick.t += dt;
  }

  function meetWalls(dt) {
    const hit = resolveWalls(me, solid);
    if (!hit) return false;
    const force = resolveWallImpact(me, hit, dt);
    if (weighted()) upset(me, force);
    if (force > 3) jolt(force / 14, clamp(force / 8, .35, 1), clamp(force / 28, .12, .3), 150);
    return true;
  }
  /** Pushes the rider off one carriage of a vehicle, whose middle lies `shift` metres from where it is drawn. */
  function meetCarriage(c, vehicle, shift, yaw) {
    const dx = me.x - c.x, dz = me.z - c.z;
    if (Math.abs(dx) + Math.abs(dz) > 14 || Math.abs((c.y ?? vehicle.y ?? me.y) - me.y) > 2.5) return;
    const kind = traffic.kinds[c.m] ?? c; if (me.travel === 'lizard' && kind.l && lizard.stepsOver(kind)) return;
    const s = Math.sin(c.yaw), q = Math.cos(c.yaw), X = dx * q - dz * s, Z = dx * s + dz * q + shift;
    const long = me.travel === 'car' ? 1.02 : 0, half = travel[me.travel].width / 2;
    const px = kind.w / 2 + half + long * Math.abs(Math.sin(c.yaw + yaw)) - Math.abs(X);
    const pz = (c.half ?? kind.l / 2) - shift + half + long * Math.abs(Math.cos(c.yaw + yaw)) - Math.abs(Z);
    if (px <= 0 || pz <= 0 || me.h >= 1.2) return;
    const lx = px < pz ? Math.sign(X || 1) * px : 0, lz = px < pz ? 0 : Math.sign(Z || 1) * pz; // the shorter way out
    const wx = lx * q + lz * s, wz = -lx * s + lz * q, l = Math.hypot(wx, wz) || 1;
    me.x += wx;
    me.z += wz;
    const force = resolveCarBump(me, wx / l, wz / l);
    if (weighted()) upset(me, force);
    if (force > 2.2) jolt(force / 14, clamp(force / 8, .4, 1), clamp(force / 26, .14, .32), 150);
  }
  function meetTraffic(yaw) {
    for (const vehicle of traffic.cars.concat(traffic.trams.bodies))
      for (let c = vehicle; c; c = c.trailer) meetCarriage(c, vehicle, c.trailer ? (6 - hinge) / 2 : 0, yaw);
  }
  function hearHorns() {
    for (const c of traffic.cars) if (c.honk && trip.time - honked > .7) {
      honked = trip.time;
      sound.horn(c, me, c.honk);
      c.honk = '';
    }
  }
  /** Back to where one was if there is no city here. */
  function stayInside(x, z, yaw) {
    const out = !pilot.on && !pilot.ghost && limit.leaves(x, z, me.x, me.z); // tours may follow a street that dips out and back
    if (!out && tiles.tile(me.x, me.z)) return;
    Object.assign(me, { x, z, v: me.v * .5, lat: 0 });
    if (!out && tiles.open(x + Math.sin(yaw) * 12, z - Math.cos(yaw) * 12) || trip.time - edge <= 4) return;
    edge = trip.time;
    say('The city limit', WORDS.edge);
  }

  function fall(dt, gy) {
    me.vy -= 9.8 * dt;
    me.h += me.vy * dt - (gy - (me.gy ?? gy));
    if (me.h > 0) return;
    if (me.vy < -2) {
      sound.thud(.8);
      trip.shake = Math.min(.2, -me.vy * .03);
      pad.rumble(-me.vy / 16, 95);
    }
    me.h = 0;
    me.vy = 0;
  }
  /** The slope tilts the rider, and slows down or speeds up. */
  function lean(dt, gy, { go, brake }, v, air) {
    const s = Math.sin(me.yaw) * .65, c = Math.cos(me.yaw) * .65;
    const slope = Math.atan2(ground.height(me.x + s, me.z - c, gy) - ground.height(me.x - s, me.z + c, gy), 1.3);
    me.tilt = lerp(me.tilt ?? 0, air ? 0 : slope, 1 - Math.exp(-dt * 10));
    if (air || walks(me.travel)) return;
    const rolls = Math.abs(me.v) > .3 || Math.abs(slope) > .06 && !brake && v > .05;
    // With the new handling a climb is felt in the legs.
    const uphill = weighted() && slope > 0 ? { bike: 5.2, scooter: 3.2, car: 2.6 }[me.travel] ?? 1.6 : 1.6;
    if (rolls) me.v -= Math.sin(clamp(slope, -.25, .25)) * (go ? uphill : 4.2) * dt;
  }
  /** A kerb or a step under the wheels: more of a rise than the slope explains. */
  function jar(dt, gy, way, air) {
    if (!weighted()) return 0;
    const rise = gy - (me.gy ?? gy) - Math.tan(me.tilt ?? 0) * way;
    if (!air && Math.abs(rise) > .05 && Math.abs(rise) < .4) {
      const strong = kick(me, rise);
      if (strong > .35) {
        sound.thud(strong * .25);
        pad.rumble(strong * .4, 60);
      }
    }
    return bounce(me, dt);
  }
  function stand(dt, asked, v, air, way) {
    const gy = ground.height(me.x, me.z, me.gy);
    if (air || me.vy) fall(dt, gy);
    const bob = jar(dt, gy, way, air);
    lean(dt, gy, asked, v, air);
    me.gy = gy;
    me.deck = Math.abs(gy - H(me.x, me.z)) > 1.2;
    me.y = gy + Math.max(0, me.h) + bob;
  }
  /** Wheels, pedals and legs turn with the way that was made. */
  function turnWheels(way, { go, brake }, v) {
    const id = me.travel;
    me.roll += id === 'scooter' ? way / WHEEL : way;
    if (walks(id)) me.stride += way / strideAt(v);
    me.pedaling = id === 'bike' && (pilot.on ? !me.braking : go > 0 && !brake) && me.v > 0;
    if (me.pedaling) me.stride += way / 5.5;
    me.foot = v < .35;
  }

  function step(dt) {
    const asked = controls.steer(pad.ride), { go: gas, brake, turn, boost } = asked, id = me.travel;
    if (flight.elevated) {
      const pitch = touch.on ? -touch.y : pad.ride.y + brake - gas;
      flight.step(dt, { go: gas, brake, turn, boost, pitch: clamp(pitch, -1, 1) }, hour());
      return;
    }
    if (id === 'aranya') return swing(dt, asked);
    if (id === 'drone') {
      drone.step(dt, controls.drone(pad.ride));
      sound.motor(Math.abs(me.v), 0, 0, false, 'drone');
      return;
    }
    const air = me.h > .01, up = ground.raised(me.x, me.z), v = Math.abs(me.v);
    push(dt, asked, air, up);
    { const deep = air ? 0 : wading(me.x, me.z, me.gy); if (deep > .15) me.v *= Math.exp(-dt * deep * 2.4); } // water holds back whoever goes through it
    watchTricks(dt, v, air);
    const { x, z, yaw } = me;
    integrateMove(me, dt);
    const hit = !pilot.ghost && meetWalls(dt);
    hearHorns();
    if (!pilot.ghost) meetTraffic(yaw);
    stayInside(x, z, yaw);
    const way = Math.hypot(me.x - x, me.z - z) * Math.sign(me.v);
    stand(dt, asked, v, air, way);
    me.v = limitSpeed(id, me.v);
    turnWheels(way, asked, v);
    if (id === 'lizard') trip.shake = Math.max(trip.shake, lizard.step(me, dt));
    if (!hit && v > 2 && Math.abs(me.pitch) < .1 && !up) keepSafe();
    sound.motor(Math.abs(me.v), gas, brake, me.stand || (id === 'car' && boost), id === 'glider' ? 'foot' : id, Math.abs(me.slip ?? 0));
  }
  return { step, forgetTrick() { trick = { k: '', t: 0 }; } };
}
