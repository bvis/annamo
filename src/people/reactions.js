import { facing } from './company.js';
import { PALM, LOOK, WIPE, MASK, SNAP } from './poses.js';
/* What a walker does about the weather and the sights. Nothing in here draws: see walkers.js.
   A sky is {kind, rain, flash}; each walker has a `tone` that stays, so the same one always does the same. */
const part = (q, k) => q.tone * k % 1;
/** How hard it has to rain before one opens an umbrella. crowd.js counts the same way; above .74 there is none to open. */
const nerve = q => part(q, 97.31);
export const dry = q => nerve(q) < .74;
/** How much faster or slower than usual one walks: careful on snow, slow in dust and heat, quick in rain without an umbrella. */
export const hurry = (q, rain, heat, kind) => kind === 'snow' ? .75 : rain > .3 && !dry(q) ? 1.4 : kind === 'calima' ? .9 : heat && rain <= 0 ? .85 : 1;

const halt = (q, kind, pose, left, yaw = q.yaw) => ({ kind, pose, left, x: q.x, z: q.z, yaw, weather: true });
/** A stop that a change in the sky brings, from how it was a moment ago to how it is, or null. */
export function skyStop(q, was, now) {
  if (now.kind !== was.kind && (now.kind === 'snow' || now.kind === 'calima')) return part(q, 53.3) < .85 ? halt(q, 'glance', now.kind === 'snow' && part(q, 7.7) < .65 ? PALM : LOOK, 2 + 2 * part(q, 3.1)) : null;
  if (now.flash > .3 && was.flash <= .3) return part(q, 31.7) < .8 ? halt(q, 'startle', LOOK, 1 + part(q, 13.9)) : null;
  const first = .02 + nerve(q) * .5;
  if (was.rain < first && now.rain >= first && now.rain > was.rain) return part(q, 53.3) < .85 ? halt(q, 'glance', part(q, 7.7) < .65 ? PALM : LOOK, 1.4 + part(q, 3.1)) : null;
  if (was.rain >= .25 && now.rain < .25) return part(q, 41.9) < .6 ? halt(q, 'check', part(q, 7.7) < .4 ? PALM : LOOK, 1.5 + 2 * part(q, 3.1)) : null;
  return null;
}
export const wipe = q => halt(q, 'wipe', WIPE, 2.2 + part(q, 3.1));
/** What snow or dust has somebody stop for, now and then, or null: flakes on the hand or a hand over the mouth, and a picture of it all. */
export function marvel(q, kind, rnd = Math.random) {
  if (kind !== 'snow' && kind !== 'calima') return null;
  const r = rnd();
  if (r < .35) return halt(q, kind === 'snow' ? 'flakes' : 'cough', kind === 'snow' ? PALM : MASK, 2 + 3 * rnd());
  return r < (kind === 'snow' ? .75 : .6) ? halt(q, 'photo', SNAP, 3 + 4 * rnd(), q.yaw + (rnd() - .5)) : null;
}
/** A picture of the sight that is near, or null. sights: [name, x, z, half width, how far off one stands]. */
export function photo(q, sights, rnd = Math.random) {
  const s = sights.find(([, x, z, wide, off]) => Math.hypot(q.x - x, q.z - z) < wide + off + 15);
  return s ? { kind: 'photo', pose: SNAP, left: 4 + rnd() * 5, x: q.x, z: q.z, yaw: facing(s[1] - q.x, s[2] - q.z) } : null;
}
/** Who waits out a downpour: whoever has no umbrella, and some who have. */
export const shelters = q => !dry(q) || part(q, 19.3) < .3;
/** The nearest front one can walk straight to and stand against, its back to the wall, or null. free(x, z): open pavement. panes: {x, z, nx, nz}. */
export function shelter(q, panes, free, taken = () => false, reach = 9) {
  let best = null, most = reach;
  for (const p of panes) {
    const x = p.x + p.nx * .5, z = p.z + p.nz * .5, a = x - q.x, b = z - q.z, d = Math.hypot(a, b);
    if (d >= most || a * p.nx + b * p.nz > .3 || taken(x, z) || !free(x, z)) continue;
    let way = true; for (let u = .5; u < d && way; u += .5) way = free(q.x + a * u / d, q.z + b * u / d);
    if (way) { best = { kind: 'shelter', x, z, yaw: facing(p.nx, p.nz), left: 1e9 }; most = d; }
  }
  return best;
}
