import { hash } from '../shared/hash.js';
import { BAYS, PI, SEAT, isFree } from './trainShape.js';

const STANDING = [[1, -6.6, -1.0, PI], [2, -2.0, -1.0, PI], [3, 2.35, -1.0, PI], [4, 6.3, -1.0, PI], [5, 7.55, .98, 0], [6, -7.55, .98, 0]]; // by the doors nobody uses and at the ends of the cars: number, x, z, yaw

/** Who travels in car number `i`, whose middle is at `mid`: some on the seats, some on their feet. */
export function riders(i, way, nose, mid) {
  const dice = (a, b = 0, c = 0) => hash(i * 31 + way * 7 + a * 5.3, b * 3.1 + 11, c + 1), all = [];
  for (const x of BAYS) for (const d of [1, -1]) {
    if (isFree(nose, x, d)) continue;
    for (let k = 0; k < 4; k++) if (dice(x, d, k) < .46)
      all.push({ x: mid + x + (k - 1.5) * SEAT, z: d * 1.185, yaw: d > 0 ? 0 : PI, sits: true, seed: dice(x, d, k + 9) });
  }
  for (const [k, x, z, yaw] of STANDING) if (dice(k, 40) < .42 && !(nose && x * nose > 7))
    all.push({ x: mid + x, z, yaw: yaw + (dice(k, 41) - .5) * .7, reads: dice(k, 42) < .6, seed: dice(k, 43) });
  return all;
}
