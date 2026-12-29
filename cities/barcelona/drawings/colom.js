import { Sheet, THREE, box, ball, rod, tint, drum, spire } from '../../../src/landmarks/kit.js';
import { once, walls } from '../../../src/landmarks/shapes.js';
/* The Columbus monument of 1888: a round flight of steps with eight lions, an eight-sided pedestal with reliefs, buttresses with seated figures,
   an iron column, a crown and the seven-metre bronze that points out to sea. Outline and levels from OpenStreetMap, the rest by eye. */
export const COLUMN = [1402.6, 693.6];
const ST = '#c2b69d', SL = '#d5cab2', IRON = '#55605a', BR = '#4c5a52', GOLD = '#b0934c';
const ring = (r, turn = Math.PI / 8) => Array.from({ length: 8 }, (_, k) => [COLUMN[0] + Math.sin(k * Math.PI / 4 + turn) * r, COLUMN[1] + Math.cos(k * Math.PI / 4 + turn) * r]);
const lower = once(() => { const s = new Sheet(6.6, 4.6, 80); s.stone(ST, 1.1, .5, 'rgba(60,50,35,.3)').r(.7, .9, 5.2, 2.9, SL).r(.9, 1.1, 4.8, 2.5, '#57625a'); for (let i = 0; i < 11; i++) { const x = 1.25 + i * .42, h = 1.3 + (i * 7 % 5) * .12; s.shape([[x - .2, 1.2], [x + .2, 1.2], [x + .12, 1.2 + h], [x - .12, 1.2 + h]], i % 2 ? '#7d887e' : '#6c776e').disc(x, 1.35 + h, .13, '#8a958a'); } return s.band(4.1, .4, SL).r(0, 0, 6.6, .5, '#a3977e'); });
const upper = once(() => { const s = new Sheet(4.9, 7.6, 80); s.stone(ST, 1, .46, 'rgba(60,50,35,.3)').fill(1.15, .8, 2.6, 4.6, 'round', SL).fill(1.4, .8, 2.1, 4.2, 'round', '#8d816a').disc(2.45, 6.1, .55, SL).disc(2.45, 6.1, .4, BR); return s.band(6.9, .5, SL, .5); });
const person = (h, c) => [drum(h * .2, h * .13, h * .55, 0, 0, 0, c, 7), ball(h * .15, 0, h * .6, 0, c, 1.3, 1.1, .9, 7), ball(h * .085, 0, h * .84, 0, c, 1, 1.2, 1, 7)];
export function columbus(w) {
  const [X, Z] = COLUMN, at = (parts, a, r, y = 0) => parts.map(p => p.translate(0, y, r).rotateY(a).translate(X, 0, Z)), P = [];
  for (let i = 0; i < 6; i++) P.push(drum(14 - i * .55, 14 - i * .55, .2, X, -.05 + i * .2, Z, i % 2 ? '#bcb09a' : '#c8bda6', 40)); // the steps
  walls(w, ring(8.6), lower(), 1, 5.6); w.cap(ring(8.6), 5.6, SL); walls(w, ring(6.4), upper(), 5.6, 13.2); w.cap(ring(6.9), 13.2, SL); P.push(drum(6.9, 6.9, .4, X, 12.8, Z, SL, 8, Math.PI / 8));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, b = a + Math.PI / 8; // a lion on its block on every side, seated or standing
    P.push(...at([box(1.7, 1.5, 3.3, 0, 1.6, 0, SL), box(.8, .8, 1.9, 0, 3.1, -.1, BR), ball(.62, 0, 3.6, .85, BR, 1, 1.1, .9, 8), ball(.34, 0, 3.65, 1.4, BR, .9, .8, 1, 7), ...[-.26, .26].flatMap(x => [rod([x, 3, .6], [x, 2.35, 1.4], .15, BR, .13, 5), rod([x, 3, -.8], [x, 2.35, -.7], .16, BR, .13, 5)]), rod([0, 3.2, -1], [.3, 3.7, -1.6], .07, BR, .05, 4)], a, 10.5));
    P.push(...at([box(1.2, 5.6, 2.2, 0, 8.4, 0, SL), box(1.4, .3, 2.5, 0, 11.2, 0, ST), ...person(2.7, '#b7ab92').map(p => p.translate(0, 11.3, .2))], b, 6.9)); }
  for (let k = 0; k < 4; k++) P.push(...at([box(2.6, 1.1, .25, 0, 10, 0, BR), ...person(2.4, BR).map(p => p.translate(0, 5.7, .8))], k * Math.PI / 2, 6.3));
  // the iron column: a drum with winged Fames and ships' bows, fluted shaft, capital, crown, half a globe
  P.push(drum(3.9, 3.5, 1.2, X, 13.4, Z, IRON, 16), drum(2.6, 2.4, 5, X, 14.6, Z, IRON, 16), drum(2.9, 2.9, .4, X, 19.4, Z, GOLD, 16), drum(1.75, 1.35, 27, X, 19.6, Z, IRON, 20), drum(2, 2, .3, X, 30, Z, GOLD, 20)); for (let k = 0; k < 12; k++) P.push(...at([rod([0, 19.8, 1.72], [0, 46.4, 1.34], .12, '#65716a', .09, 4)], k * Math.PI / 6, 0));
  for (let k = 0; k < 4; k++) P.push(...at([...person(3.2, BR).map(p => p.translate(0, 15, .4)), box(2.5, 1.5, .12, 0, 17, 0, BR).rotateZ(0), rod([.3, 17.2, .5], [1.2, 18.6, .9], .09, GOLD, .14, 5)], k * Math.PI / 2, 2.8), ...at([tint(new THREE.CylinderGeometry(.1, .7, 1.8, 6).rotateX(Math.PI / 2).translate(0, 14.6, .8), BR)], k * Math.PI / 2 + Math.PI / 4, 2.8));
  P.push(drum(1.4, 2.4, 2, X, 46.5, Z, IRON, 12), box(4.6, .4, 4.6, X, 48.7, Z, IRON)); for (let k = 0; k < 8; k++) P.push(...at([ball(.42, 0, 48, 1.9, GOLD, 1, 1, 1, 7), rod([0, 48.9, 1.9], [0, 50.1, 2.1], .1, GOLD, .05, 4)], k * Math.PI / 4, 0)); P.push(drum(2, 2.2, .5, X, 48.9, Z, GOLD, 16), ball(1.75, X, 50.7, Z, '#6f7b5f', 1, 1, 1, 14), tint(new THREE.TorusGeometry(1.8, .1, 5, 24).rotateX(Math.PI / 2).translate(X, 50.7, Z), GOLD));
  // Columbus himself, his right arm raised toward the sea, a chart in the left hand
  const y = 52.2, a = Math.atan2(.9, .55), Q = [rod([-.32, 0, 0], [-.3, 2.9, 0], .34, BR, .42, 7), rod([.32, 0, .15], [.3, 2.9, 0], .34, BR, .42, 7), drum(1.15, .72, 3.6, 0, 1.3, -.12, BR, 9), ball(.95, 0, 4.7, 0, BR, 1.05, 1, .7, 9), ball(.45, 0, 6.15, .08, BR, .95, 1.15, 1, 8), ball(.56, 0, 6.35, -.1, BR, 1, .6, 1, 8), rod([.75, 5.2, .1], [1, 5.5, 1.5], .3, BR, .24, 6), rod([1, 5.5, 1.5], [.95, 5.9, 2.9], .23, BR, .14, 6), rod([-.8, 5.2, 0], [-1, 3.9, .5], .28, BR, .2, 6), rod([-1.2, 3.6, .7], [-.6, 4, .8], .14, '#6f7b5f', .14, 6)]; w.add(...P, ...Q.map(p => p.rotateY(a).translate(X, y, Z)));
  P.length = 0;
}
