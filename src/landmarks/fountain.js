/* A kind: the round fountain of stone, told by where it is, how wide it is and what stands in the middle: a 'bowl', figures, or nothing ('sea', where a scan
   stands). `fountain` draws it and `basin` plays its water; how many jets there are and how high they go is by eye. */
import { THREE, drum, tint } from './kit.js';
import { hash } from '../shared/hash.js';
import { TRAVERTINE, PALE, WATER, street, figure } from './classical.js';

/** A round basin with a bowl or figures in the middle, where the map has a fountain; in the `sea` one stands a scan instead. */
export function fountain(w, x, z, r, kind = 'bowl') { const y = street(x, z); w.add(drum(r, r, .75, x, y - .1, z, PALE, 20), drum(r * .9, r * .9, .06, x, y + .63, z, WATER, 20)); const k = Math.min(1.6, r / 4);
  if (kind === 'bowl') w.add(drum(.5 * k, .35 * k, 2 * k, x, y, z, TRAVERTINE, 8), drum(.5 * k, 1.9 * k, .5 * k, x, y + 2 * k, z, TRAVERTINE, 14), drum(.2 * k, .1 * k, 1 * k, x, y + 2.5 * k, z, '#cfe0e2', 6));
  else for (let i = 0; i < (kind === 'sea' ? 0 : 5); i++) { const a = i * 1.257, q = i ? r * .5 : 0; w.add(tint(new THREE.IcosahedronGeometry(k * (i ? .9 : 1.5), 0).scale(1.2, .8, 1).translate(x + q * Math.cos(a), y + .9, z + q * Math.sin(a)), '#c5b999'), ...figure(x + q * Math.cos(a), y + (i ? 1.2 : 1.8), z + q * Math.sin(a), k * (i ? 1 : 1.5), PALE)); } }

// ---- its water
export const G = 9.81, round = (n, f) => { for (let i = 0; i < n; i++) f(Math.cos(i / n * 6.2832), Math.sin(i / n * 6.2832), i); };
/** Water that runs over the lip of a bowl of radius `r` and falls `drop` metres. */
export function brim({ rows, stream, thin }, x, y, z, r, drop, n) {
  round(n, (c, s, i) => stream(rows, x + c * r, y, z + s * r, [c * .35, 0, s * .35], Math.sqrt(2 * drop / G), Math.round(26 * thin), .022, 0, hash(i, 4), i + Math.round(x)));
}
/** Jets from the rim of a basin towards its middle. */
function inward({ rows, throwJet, thin }, x, y, z, r, n, h) {
  round(n, (c, s, i) => throwJet(rows, x + c * r * .8, y, z + s * r * .8, h, -c * r * .3, -s * r * .3, 0, thin, i + Math.round(x)));
}
/** The water of a basin that fountain() draws, whose measures these are. */
export function basin(x, z, r, kind = 'bowl') {
  const k = Math.min(1.6, r / 4);
  return { x, z, play(tools, X, Z) {
    const y = street(x, z) + .7;
    if (kind === 'bowl') { tools.throwJet(tools.rows, X, y + 2.8 * k, Z, .5 + .35 * k, 0, 0, 0, tools.thin, Math.round(x)); brim(tools, X, y + 1.8 * k, Z, 1.9 * k, 1.8 * k, 10); }
    else inward(tools, X, y, Z, r, Math.min(16, Math.round(r * 1.6)), Math.min(2.4, .4 + .13 * r));
    if (r > 14) tools.throwJet(tools.rows, X, y + 6, Z, 7, 0, 0, 0, tools.thin, 3); // a great one spouts high from the middle
  } };
}
