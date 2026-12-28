/* Those who take pictures of the sights. Which sights there are: SIGHTS in cities/<city>/facts.js. */
import { hash } from '../shared/hash.js';
import { facing } from './company.js';
export const seen = (s, me, reach) => Math.hypot(s[1] - me.x, s[2] - me.z) < reach + s[3] + s[4] + 20;
/** Where people stand to look at a sight. free(x, z): open pavement; sees(x, z, X, Z): share of the way to the middle without a wall. Alone with the
    phone held up, in twos with one who poses, or side by side. Returns {x, z, yaw, seed, role}. */
export function visitors([, X, Z, wide, off], free, sees, most = 9) {
  const out = [], K = hash(X, Z, 3);
  for (let i = 0; i < 140 && out.length < most * 1.7; i++) {
    const a = (K + i * .381966) * Math.PI * 2, d = wide + off * (.45 + .85 * hash(i, X, Z)), x = X + d * Math.cos(a), z = Z + d * Math.sin(a), f = facing(X - x, Z - z);
    if (!free(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 3.4) || sees(x, z, X, Z) * d < d - wide * 1.1) continue;
    const seed = hash(i, X, 7), kind = hash(i, Z, 9), fx = -Math.sin(f), fz = -Math.cos(f), put = (x, z, yaw, role, k) => { if (free(x, z)) out.push({ x, z, yaw, seed: (seed + k) % 1, role }); };
    put(x, z, f + (kind - .5) * .2, 'takes', 0);
    if (kind < .42) put(x + fx * 2.4 + fz * .15, z + fz * 2.4 - fx * .15, f + Math.PI, 'poses', .5); else if (kind < .7) put(x - fz * .85, z + fx * .85, f - .25, 'looks', .5);
  }
  return out;
}
/** What one does just now: the phone goes up, then the picture is looked at. */
export const shot = (p, time) => p.role !== 'takes' ? p.role : (time / 17 + p.seed) % 1 < .62 ? 'takes' : 'checks';
