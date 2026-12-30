/* The water of the fountains that are drawn by hand or come as models. All others on the map play by themselves: tools/world/build_water.py puts
   their jets into world/water.json. How many jets there are and how high they go is by eye. */
import { hash } from '../../src/shared/hash.js';
import { TILE } from '../../src/shared/land.js';
import { place, street } from './centro.js';
import { MONUMENTS, spot } from './monuments.js';
import { PAOLA } from './south.js';
import { SQUARE } from './facts.js';
import BASINS from './basins.json';

const G = 9.81, round = (n, f) => { for (let i = 0; i < n; i++) f(Math.cos(i / n * 6.2832), Math.sin(i / n * 6.2832), i); };
/** Water that runs over the lip of a bowl of radius `r` and falls `drop` metres. */
function brim({ rows, stream, thin }, x, y, z, r, drop, n) {
  round(n, (c, s, i) => stream(rows, x + c * r, y, z + s * r, [c * .35, 0, s * .35], Math.sqrt(2 * drop / G), Math.round(26 * thin), .022, 0, hash(i, 4), i + Math.round(x)));
}
/** Jets from the rim of a basin towards its middle. */
function inward({ rows, throwJet, thin }, x, y, z, r, n, h) {
  round(n, (c, s, i) => throwJet(rows, x + c * r * .8, y, z + s * r * .8, h, -c * r * .3, -s * r * .3, 0, thin, i + Math.round(x)));
}
/** One of the basins that fountain() in centro.js draws, whose measures these are. */
function basin(x, z, r, kind = 'bowl') {
  const k = Math.min(1.6, r / 4);
  return { x, z, play(tools, X, Z) {
    const y = street(x, z) + .7;
    if (kind === 'bowl') { tools.throwJet(tools.rows, X, y + 2.8 * k, Z, .5 + .35 * k, 0, 0, 0, tools.thin, Math.round(x)); brim(tools, X, y + 1.8 * k, Z, 1.9 * k, 1.8 * k, 10); }
    else inward(tools, X, y, Z, r, Math.min(16, Math.round(r * 1.6)), Math.min(2.4, .4 + .13 * r));
    if (r > 14) tools.throwJet(tools.rows, X, y + 6, Z, 7, 0, 0, 0, tools.thin, 3); // the Naiads: Glaucus holds a fish that spouts high
  } };
}
/** Maderno's and Bernini's twins in St Peter's Square: a thick jet, and water over two bowls. */
const twin = s => ({ x: SQUARE[0], z: SQUARE[1] + s * 59.8, play(tools, X, Z) {
  const y = street(this.x, this.z); for (let i = 0; i < 3; i++) tools.throwJet(tools.rows, X, y + 6.7, Z, 3.2 - i * .7, 0, 0, 0, tools.thin, i + s);
  brim(tools, X, y + 6.8, Z, 1.7, 1.8, 14); brim(tools, X, y + 5, Z, 3.4, 3.9, 26);
} });
/** The Acqua Paola: a sheet of water falls through each of the three great arches into the pool. */
const paola = { x: PAOLA.x, z: PAOLA.z, play({ rows }, X, Z) {
  const y = street(...place(PAOLA, [0, 6])) + .86, c = Math.cos(PAOLA.yaw), s = Math.sin(PAOLA.yaw);
  for (const u of [-6, 0, 6]) { const v = 2; rows.push([[X + u * c + v * s, y + 4.4, Z - u * s + v * c, hash(u, 1)], [2.3 * c, -4.4, -2.3 * s, 1], [3, 1, 3, 0]]);
    for (let i = -1; i < 2; i++) rows.push([[X + (u + i * .8) * c + (v + .4) * s, y + .03, Z - (u + i * .8) * s + (v + .4) * c, hash(u, i)], [0, 0, 0, 1], [2, .9, 3, i]]); }
} };
/** The Trevi Fountain: down the rocks under Ocean, and to either side of the horses. Rows: metres to its left, to its front, how high the ledge is, how wide. */
const trevi = { x: MONUMENTS.trevi.x, z: MONUMENTS.trevi.z, play({ rows, throwJet, thin }, X, Z) {
  const m = MONUMENTS.trevi, pool = m.y - .12, a = m.front * Math.PI / 180, at = (u, v) => { const [x, z] = spot(m, [u, v]); return [x - this.x + X, z - this.z + Z]; };
  for (const [u, v, top, wide] of [[.4, -4.9, 1.75, 3.4], [-9.6, -4.4, 1.05, 3.2], [9.4, -3.4, .75, 2.6]]) {
    const [x, z] = at(u, v), y = m.y + top; rows.push([[x, y, z, hash(u, v)], [-Math.cos(a) * wide, pool - y, -Math.sin(a) * wide, 1], [3, 1, 3, 0]]);
    for (let i = -1; i < 2; i++) { const [p, q] = at(u + i * wide * .32, v + .5); rows.push([[p, pool + .03, q, hash(u, i)], [0, 0, 0, 1], [2, .95, 3, i]]); }
  }
  for (const u of [-13, -6, -3.4, 4.2, 6.8, 12.6]) { const [x, z] = at(u, -2.2); throwJet(rows, x, pool, z, .55, Math.sin(a) * .7, -Math.cos(a) * .7, 0, thin, u + 40); }
} };
export const FOUNTAINS = [...Object.values(BASINS).flat().map(q => basin(...q)), twin(-1), twin(1), paola, trevi];
/** For the game, one square at a time: see src/landmarks/plainScenery.js. */
export function falls(t, tools) {
  for (const f of FOUNTAINS) if (Math.floor(f.x / TILE) === t.i && Math.floor(f.z / TILE) === t.j) f.play(tools, f.x - t.ox, f.z - t.oz);
}
