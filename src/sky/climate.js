import { THREE } from '../shared/util.js';
import { lit } from '../nature/nature.js';
import { soak } from '../street/ground.js';
import { lampLevel } from '../street/lamps.js';
import { aim, makeStorm } from './storm.js';
import { makeRain, wet } from './weather.js';

/** What light and weather do to the city: lamps, wet streets, drops, lightning and their sound. `hour()` is the time of day. */
export function makeClimate({ scene, cam, hi, weather, sky, sound, rider, traffic, ground, temple, hour }) {
  const drops = makeRain(scene, hi), storm = makeStorm(scene), ahead = new THREE.Vector3();
  let dark = 0, shelter = 0; // shelter: 1 in a tunnel, where it does not rain
  weather.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  weather.strike = () => {
    cam.getWorldDirection(ahead);
    const p = aim(cam.position, ahead);
    storm.strike(p);
    wet.uBolt.value.set(p.x - cam.position.x, 260, p.z - cam.position.z).normalize();
    return p.dist;
  };
  /** Lamps and signs come on by night, and under a storm's dark sky. Returns how far it is night. */
  function shine() {
    const night = sky.set(hour(), weather.rain, weather.storm, weather.dust), glow = Math.max(night, .75 * weather.storm);
    dark = lampLevel.value = glow;
    lit.bulb.emissiveIntensity = glow * 4;
    rider.lights(glow);
    traffic.lights(Math.max(glow, .45 * weather.rain, .4 * weather.dust)); // drivers light up in the dust
    if (temple) {
      const { flood, star, cross } = temple.userData;
      flood(glow);
      star.material.emissiveIntensity = .05 + glow * 2.2;
      cross.material.emissiveIntensity = .04 + glow * 1.1;
    }
    return night;
  }
  return {
    shine,
    /** How dark it is, from 0 to 1. */
    get dark() { return dark; },
    /** The reflections are taken without drops. */
    hide(on) { drops.mesh.visible = !on && weather.rain > .02; },
    /** Time passes in the sky. `live`: one hears it; `speed`: how fast one rides through it. */
    step(dt, height, live, speed) {
      // While the clouds draw in, the light follows a little each frame. The street's own reflections catch up through the probe.
      if (weather.step(dt)) { shine(); sky.probe.seen = null; }
      soak(weather.ground);
      storm.step(weather.bolt, cam, height);
      const loud = live ? weather.rain * (1 + .6 * weather.storm) * (1 - .85 * shelter) : 0;
      sound.rain(loud, weather.ground, speed, weather.gust);
      const thunder = weather.consumeThunder();
      if (thunder && live) sound.thunder(thunder);
    },
    /** The drops in the air round the camera. `dry`: one looks out of a vehicle; `roofs`: those one rides under. */
    fall(dt, height, me, riding, dry, roofs) {
      const { x, z } = cam.position, under = riding && ground.under(x, z, me.gy ?? me.y) ? 1 : 0;
      shelter += (under - shelter) * (1 - Math.exp(-dt * 6));
      drops.dry = dry;
      drops.roofs = roofs;
      drops.step(dt, weather.rain * (1 - shelter), riding ? me : { yaw: 0, v: 0 }, cam, sky.U.haze.value, dark, height);
    }
  };
}
