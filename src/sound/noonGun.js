import * as FACTS from '#city/facts';
import { clamp } from '../shared/numbers.js';

/** A gun that marks noon, where the city has one: it goes off when the clock is moved on to twelve or past it. */
export function makeNoonGun(me, sound, say) {
  const NOON = FACTS.NOON;
  let fired = -1e9;
  return function moved(was, hour) {
    if (!NOON || was >= 12 || hour < 12 || hour > 13 || performance.now() - fired < 8000) return;
    fired = performance.now();
    const far = Math.hypot(me.x - NOON.at[0], me.z - NOON.at[1]);
    setTimeout(() => sound.gun(clamp(1.1 - far / 5000)), far / 343 * 1000); // sound takes its time
    say(NOON.says);
  };
}
