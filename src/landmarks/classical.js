/* Stone as the old builders cut it, for the kinds drawn from it (church.js, fountain.js) and for a city's own drawings: its colors, a column, a gable and a statue. */
import { THREE, drum, cap, box, ball, rod, tint } from './kit.js';
import { H } from '../shared/land.js';

export const TRAVERTINE = '#d8ccb2', PALE = '#e4dac4', LEAD = '#8f9ba1', TILE = '#a5674a', BRONZE = '#4f5a4c', MARBLE = '#efebe0', GRANITE = '#a39a90', PINK = '#bd8670', WATER = '#54808a';
/** The ground above any wall along the water. */
export const street = (x, z) => H(x, z, 0);
export const facing = (x, z, nx, nz) => ({ x, z, yaw: Math.atan2(nx, nz) });
/** A gable: `w` wide, `h` high, `deep` from its front backwards, standing on y. */
export const gable = (w, h, deep, y, z, c) => tint(new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: false }).translate(0, y, z - deep), c);
export const column = (x, z, y, h, r, c = PALE, n = 9) => [drum(r, r * .86, h - r * 1.7, x, y + r * .7, z, c, n), box(r * 2.7, r * .7, r * 2.7, x, y + r * .35, z, c), box(r * 2.7, r, r * 2.7, x, y + h - r * .5, z, c)];
export const figure = (x, y, z, s, c) => [drum(.36 * s, .17 * s, 1 * s, x, y, z, c, 7), drum(.17 * s, .29 * s, .55 * s, x, y + 1 * s, z, c, 7), cap(.29 * s, .14 * s, x, y + 1.55 * s, z, c, 7), ball(.15 * s, x, y + 1.85 * s, z, c, 1, 1.2, 1, 6), rod([x - .26 * s, y + 1.55 * s, z], [x - .4 * s, y + .95 * s, z + .16 * s], .08 * s, c, .06 * s, 5), rod([x + .26 * s, y + 1.55 * s, z], [x + .72 * s, y + 1.75 * s, z + .2 * s], .08 * s, c, .05 * s, 5)];
