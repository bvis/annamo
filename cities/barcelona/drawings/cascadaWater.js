import { hash } from '../../../src/shared/hash.js';
import { H, TILE } from '../../../src/shared/land.js';
import { FALLS } from './steps.js';
/** Water falling over the rocks of the great cascade, and from the mouths of its griffins. */
export function cascade(t, { rows, thin, throwJet, stream }) {
  if (Math.floor(FALLS.x / TILE) !== t.i || Math.floor(FALLS.z / TILE) !== t.j) return;
  const y = H(FALLS.x, FALLS.z), x = FALLS.x - t.ox, z = FALLS.z - t.oz, T = y + FALLS.terrace, foot = y + .22;
  for (const [d, r, top] of [[1.4, 2.6, T - .4], [3.2, 3.6, T - 1.9], [5.2, 4.7, T - 3.6], [7.4, 6, T - 5.2]]) {
    const low = Math.max(foot, top - 1.75); rows.push([[x, top + .06, z + d + 1.33, 0], [r * 1.45, low - top, 0, 1], [3, 1, 3, 0]]);
    for (let i = 0; i < 7; i++) rows.push([[x + (i / 6 - .5) * r * 1.3, low + .12, z + d + 1.75, hash(i, d)], [0, 0, 0, 1], [2, .75, 3, i]]);
  }
  let s = 77; for (const k of [-1, 1]) for (const [a, d] of [[8.6, 12], [10.2, 22]]) {
    stream(rows, x + k * a, y + 2.5, z + d + 1.4, [-k * 1.2, 1.5, 2.4], .85, 60 * thin, .03, 3, s, s++);
    rows.push([[x + k * (a - 1), foot + .03, z + d + 3.4, .3], [0, 0, 0, 1], [2, .8, 3, 1]]);
  }
  for (let i = 0; i < 5; i++) throwJet(rows, x + (i - 2) * 6.5, foot, z + 47 - Math.abs(i - 2) * 2.5, 1.5, 0, 0, 0, thin, 90 + i);
}
