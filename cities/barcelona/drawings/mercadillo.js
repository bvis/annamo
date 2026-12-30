import { Work, box, ball, tint, hash } from '../../../src/landmarks/kit.js';
import { SHELTER, STALLS } from './mercadilloPlan.js';
/* The street market of Avinguda de la Platja in Sant Adrià: two rows of stalls under the planes, clothes on rails and in heaps, and what they
   came in stacked behind. The place is read off photographs, the stalls themselves are made up. In life it is there on Tuesday mornings. */
const pick = (list, ...k) => list[Math.floor(hash(...k) * list.length)];
const CLOTH = ['#e9e6df', '#8fa79c', '#6f2f33', '#3a4a66', '#c9b48f', '#4c5b50'], WEAR = ['#f0efeb', '#1f2329', '#20242b', '#2f3d5c', '#a83238', '#c98f9d', '#6e7f8e', '#d8d2c4', '#7b5a48', '#e2b13c', '#5b7f86', '#54382f'];
const ROOF = ['#f1f0ec', '#f1f0ec', '#2c2f33', '#31425e', '#d9d3c5', null], CRATE = ['#9e2a33', '#27549b', '#d7ad2c', '#2f6b48'], CARD = ['#b08a5f', '#a57f55', '#bb9669'], POLE = '#a9adac', L = 4.4;

/** One stall, x along the row and z towards the buyers. */
function stall(n) {
  const P = [], add = (w, h, d, x, y, z, c) => P.push(box(w, h, d, x, y + h / 2, z, c)), roof = pick(ROOF, n, 1), rails = hash(n, 2) < .55;
  for (const x of [-L / 2, L / 2]) { add(.05, 2.5, .05, x, 0, -1.1, POLE); add(.05, 2.25, .05, x, 0, .95, POLE); add(.04, .04, 2.05, x, 2.24, -.07, POLE); }
  for (const z of [-1.1, .95]) add(L, .04, .04, 0, 2.24, z, POLE);
  if (roof) P.push(box(L + .3, .03, 2.7, 0, 0, 0, roof).rotateX(.1).translate(0, 2.42, .05));
  const cloth = pick(CLOTH, n, 3); add(L - .3, .05, 1.1, 0, .78, .3, cloth); add(L - .3, .42 + hash(n, 4) * .3, .03, 0, .2, .86, cloth); for (const x of [-1.9, 1.9]) add(.05, .78, .05, x, 0, -.15, POLE);
  // heaps on the table: folded, rolled up or thrown together
  for (let i = 0; i < 9; i++) { const x = -1.8 + i * .45, c = pick(WEAR, n, i, 5), k = hash(n, i, 6); if (k < .3) P.push(tint(ball(.21, x, .92, .3, c).translate(-x, -.92, -.3).scale(1, .62, 1.7).translate(x, .92, .3), c)); else for (let j = 0; j < 1 + Math.floor(k * 4); j++) add(.36, .06, .5 + hash(n, i, j) * .3, x + (hash(j, i, n) - .5) * .06, .83 + j * .065, .3, pick(WEAR, n, i, j, 7)); }
  if (rails) { add(L - .3, .03, .03, 0, 1.92, -.75, POLE); for (let i = 0; i < 34; i++) { const h = .7 + hash(n, Math.floor(i / 6)) * .35; add(.06, h, .42, -1.95 + i * .118, 1.88 - h, -.75, pick(WEAR, n, Math.floor(i / 5), 8)); } }
  for (let i = 0; i < 4; i++) if (hash(n, i, 9) < .6) add(.48, .75, .04, -1.6 + i * 1.05, 1.42, .93, pick(WEAR, n, i, 10)); // on hangers from the front bar
  for (let i = 0; i < 3; i++) { const x = -1.6 + i * 1.5, k = hash(n, i, 11); if (k < .45) { let y = 0; for (let j = 0; j < 1 + k * 6; j++) { const s = .4 + hash(n, i, j) * .14; add(.62, s, .5, x + (hash(j, n, i) - .5) * .12, y, -1.5, pick(CARD, n, i, j)); y += s; } } else if (k < .75) for (let j = 0; j < 3 + k * 4; j++) add(.58, .27, .4, x, j * .29, -1.5, pick(CRATE, n, i, j)); }
  return P;
}
/** `ground(x, z)` is the height of the pavement there. */
export function mercadillo(g, ground, solid) {
  const w = new Work([], 0); STALLS.forEach(([x, z, yaw], n) => { const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    if (Math.hypot(x - SHELTER[0], z - SHELTER[1]) < 4.5) return; w.put({ x, z, yaw }, stall(n), ground(x, z)); const q = [at(-2.1, -1), at(2.1, -1), at(2.1, .8), at(-2.1, .8)]; q.forEach((p, i) => solid.push(Object.assign([...p, ...q[(i + 1) % 4]], { low: true }))); });
  w.done(g);
}
/** Where it goes: see src/landmarks/pieces.js. */
export const PIECE = { tiles: new Set(['14_-13']), street: (g, t, at) => mercadillo(g, at.height, t.solid) };
