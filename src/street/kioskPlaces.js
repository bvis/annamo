/* Street kiosks (things.kiosk, from tools/passes/terraces.py): their size, and where people stand at them. Nothing in here draws. */
import { hash } from '../shared/hash.js';
export const PRESS = 0, FLOWERS = 1;
/** Half the length and half the depth of the body. The front looks to local +z. */
export const HALF = [1.7, 1.02];
/** From a kiosk's own metres to those of the tile. */
export const spot = ([x, z, a], u, w) => { const c = Math.cos(-a), s = Math.sin(-a); return [x + u * c + w * s, z - u * s + w * c]; };
/** Which way someone looks who faces the kiosk, and who looks out of it. A body looks to its own -z. */
export const yaws = ([, , a]) => ({ at: -a, out: -a + Math.PI });
/** The walls to bump into. */
export function walls(row, ox, oz) {
  const [l, d] = HALF, q = [[-l, -d], [l, -d], [l, d], [-l, d]].map(([u, w]) => spot(row, u, w)); return q.map((p, i) => [p[0] + ox, p[1] + oz, q[(i + 1) % 4][0] + ox, q[(i + 1) % 4][1] + oz]);
}
/** Who is at a kiosk: the one who sells, and up to three who buy or look. {x, z, yaw, seed, role}, in the tile's metres. */
export function customers(row) {
  const seed = hash(row[0] * 10, row[1] * 10, 31), { at, out } = yaws(row), put = (u, w, yaw, i, role) => { const [x, z] = spot(row, u, w); return { x, z, yaw, seed: (seed * 7.3 + i * .27) % 1, role }; }; // nobody twice
  const l = [row[3] === FLOWERS ? put(1.05, 1.42, out - .5, 0, 'seller') : put(.35, .1, out, 0, 'seller')];
  if (row[3] === FLOWERS) l.push(put(.35, 2.3, at - .45, 1, 'talks')); else l.push(put(.3, 1.78, at, 1, seed < .5 ? 'talks' : 'looks'));
  if (seed < .8) l.push(put(-1.0, 1.9, at + .15, 2, 'looks'));
  if (seed < .35) l.push(put(-1.72, 2.12, at - .35, 3, 'looks'));
  return l;
}
