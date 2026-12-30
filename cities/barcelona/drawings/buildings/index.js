import { livingAs } from './kit.js';
import { BUILDINGS as A } from './group_a.js';
import { BUILDINGS as B } from './group_b.js';
import { BUILDINGS as C } from './group_c.js';
import { BUILDINGS as D } from './group_d.js';
/* The notable buildings that are described in this folder, by the number of their house on the map. */
/** Where people live: Casa Bloc and the like. Behind the glass of every other one there are offices. */
const HOMES = [2760891, 2356993, 1385331, 7183220, 1238552, 1912387];
/** What is behind their windows, see `livingAs` in kit.js. */
const lived = (b, { build, ...rest }) => ({ ...rest, build(w, units) { livingAs(HOMES.includes(+b) ? 'home' : 'office'); build(w, units); } });
export const BUILDINGS = Object.fromEntries(Object.entries({ ...A, ...B, ...C, ...D }).map(([b, entry]) => [b, lived(b, entry)]));
