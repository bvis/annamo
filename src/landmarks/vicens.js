import { Sheet, GLASS, box, ball, rod, drum, cap, spire, hash } from './kit.js';
import { frame } from './steps.js';
/* Casa Vicens, Gaudí's first house: rough ochre stone crossed by bands of marigold tiles, and above it brick stripes set with
   green and white squares, out to little turrets on the corners. Outline from the city's map, the rest by eye. */
const OCHRE = '#b7966a', BRICK = '#96634a', GREEN = '#2f6b52', CREAM = '#ece6d2', LEAF = '#26463a', HOME = { x: -861.6, z: -2386, yaw: .527 };
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const checks = (s, x, y, w, h, t = .15) => { for (let j = 0; j * t < h - .01; j++) for (let i = 0; i * t < w - .01; i++) s.r(x + i * t, y + j * t, Math.min(t, w - i * t), Math.min(t, h - j * t), (i + j) % 2 ? GREEN : CREAM); return s; };
const marigolds = (s, y, h = .3) => { for (let i = 0; i * h < s.W; i++) { const x = i * h; if (i % 2) checks(s, x, y, h, h, h / 2); else { s.r(x, y, h, h, CREAM).disc(x + h / 2, y + h / 2, h * .36, '#e2a92c').disc(x + h / 2, y + h / 2, h * .14, '#b8622a'); } } return s; };
/** One side of the house, W metres long: `door` cuts a tall opening in it. */
const side = (W, door) => {
  const s = new Sheet(W, 13.6, 100), n = Math.round(W / 2.75), B = W / n; s.r(0, 0, W, 13.6, '#8c6e48');
  for (let y = 0, j = 0; y < 7.4; y += .36, j++) for (let x = -hash(j, 3) * .5, i = 0; x < W; i++) { const l = .3 + hash(i, j, 4) * .55; s.g.globalAlpha = .55 + hash(i, j, 6) * .45; s.r(x, y + .02, l - .03, .33, hash(i, j) < .25 ? '#c4a57a' : OCHRE); x += l; } s.g.globalAlpha = 1;
  for (const y of [.7, 1.75, 2.8, 3.85, 4.9, 5.95, 7]) marigolds(s, y);
  s.r(0, 7.4, W, 6.2, BRICK); for (let j = 0; j < 82; j++) s.r(0, 7.4 + j * .075, W, .012, 'rgba(60,30,15,.3)');
  for (let i = 0; i < W / .92; i++) checks(s, i * .92 + .1, 7.5, .45, 4.7);
  for (let i = 0; i < n; i++) { const x = (i + .5) * B; for (const [y, h] of [[1.05, 2.1], [4.6, 2.2]]) { if (door === i && y < 2) { s.r(x - .95, 0, 1.9, 3.1, CREAM).r(x - .8, 0, 1.6, 2.95, '#3a2619'); continue; } s.r(x - .8, y - .12, 1.6, h + .3, '#d8c08e').win(x - .62, y, 1.24, h, { edge: null, cols: 2, rows: 3, bar: LEAF }); for (let k = 0; k < 7; k++) s.r(x - .62, y + h - .1 - k * .1, 1.24, .05, LEAF); }
    s.r(x - .85, 8.1, 1.7, 2.7, CREAM).win(x - .7, 8.2, 1.4, 2.45, { edge: null, cols: 3, rows: 4, bar: LEAF }); s.shape([[x - .85, 10.8], [x, 11.7], [x + .85, 10.8]], BRICK).shape([[x - .5, 10.85], [x, 11.35], [x + .5, 10.85]], CREAM); }
  marigolds(s, 12.2, .32); for (let i = 0; i < W / .5; i++) s.r(i * .5, 12.55, .25, .45, '#7a432b'); return marigolds(s, 13.1, .4);
};
const sheets = [once(() => side(16.6, 5)), once(() => side(17.8, -1)), once(() => side(16.6, 2))], net = once(() => checks(new Sheet(1.5, 1.5, 80), 0, 0, 1.5, 1.5));
/** A turret on brackets: green and white squares under a small scaled cap. */
function turret(w, F, x, z, y, h, r = .85) {
  const P = [drum(.15, r * 1.25, 1.2, x, y - 1.2, z, BRICK, 4, Math.PI / 4), box(r * 2 + .3, .18, r * 2 + .3, x, y + h + .05, z, CREAM), box(r * 1.5, 1.1, r * 1.5, x, y + h + .65, z, BRICK), box(r * 1.9, .14, r * 1.9, x, y + h + 1.2, z, CREAM), cap(r * .85, 1, x, y + h + 1.25, z, '#d9b85a', 12), spire(.13, .8, x, y + h + 2.2, z, LEAF), box(r * 2, h, r * 2, x, y + h / 2, z, CREAM)];
  for (const k of [0, 1, 2, 3]) { const G = frame({ ...frame(F, x, z) }, 0, 0, k * Math.PI / 2), f = frame(G, 0, r); w.hang(f, net(), -r, r, y, y + h, .02, [0, 0, 1, h / (r * 2)]).hang(f, net(), -r * .4, r * .4, y + h * .3, y + h * .8, .03, [.02, .02, .03, .03]); P.push(box(k % 2 ? .08 : r * .8, h * .5, k % 2 ? r * .8 : .08, x + (k === 1 ? r : k === 3 ? -r : 0), y + h * .55, z + (k === 0 ? r : k === 2 ? -r : 0), GLASS)); }
  w.put(F, P);
}
export function casaVicens(w, units) {
  const F = HOME, P = [box(16.5, 13.5, 17.7, -1.3, 6.75, .4, BRICK)], c = [-1.3, .4];
  for (const [k, W, D] of [[0, 16.6, 8.9], [1, 17.8, 8.3], [2, 16.6, 8.9], [3, 17.8, 8.3]]) { const f = frame(frame(F, ...c), 0, 0, k * Math.PI / 2), g = frame(f, 0, D); w.hang(g, sheets[k % 2 ? 1 : k](), -W / 2, W / 2, 0, 13.6, .02).hang(g, sheets[1](), -W / 2, W / 2, -4, 0, .02, [0, .001, 1, .02]); }
  // the gallery on the garden side, stripes that step forward, parapets, chimneys
  for (let i = 0; i < 9; i++) P.push(box(.5, 5, .22, -8.6 + i * 1.84, 9.9, 9.35, i % 2 ? CREAM : BRICK)); P.push(box(17.4, .22, 18.6, -1.3, 7.45, .4, CREAM), box(17.6, .3, 18.8, -1.3, 13.6, .4, BRICK), box(17.2, .2, 18.4, -1.3, 13.85, .4, CREAM), box(15.6, 1, 16.8, -1.3, 14.3, .4, '#a8623f'));
  for (let i = 0; i < 12; i++) for (const z of [9.3, -8.5]) P.push(box(.5, .75, .4, -9 + i * 1.4, 14.2, z, i % 2 ? GREEN : CREAM)); for (let i = 0; i < 12; i++) for (const x of [-9.6, 7]) P.push(box(.4, .75, .5, x, 14.2, -7.7 + i * 1.47, i % 2 ? GREEN : CREAM));
  for (const [x, z, h] of [[-4, 2, 2.6], [2.5, -4, 2.2], [-5.5, -5, 2.4]]) P.push(box(.9, h, .9, x, 14.6 + h / 2, z, BRICK), box(1.2, .25, 1.2, x, 14.7 + h, z, CREAM), box(.7, .6, .7, x, 15.1 + h, z, GREEN));
  // a sitting place behind lattice under the corner, and its slim posts
  P.push(box(6, .3, 1.5, 3.2, 7.4, 9.9, BRICK), box(6, .16, 1.6, 3.2, 10.9, 9.9, BRICK)); for (let i = 0; i < 9; i++) P.push(rod([.3 + i * .72, 7.5, 10.55], [.3 + i * .72, 10.9, 10.55], .045, LEAF)); for (const y of [8, 8.5]) P.push(box(6, .05, .05, 3.2, y, 10.55, LEAF)); for (let i = 0; i < 5; i++) P.push(box(.25, .9, .9, .5 + i * 1.35, 6.8, 9.7, BRICK));
  w.put(F, P); for (const [x, z] of [[6.7, 9], [-9.2, 9], [6.7, -8.2], [-9.2, -8.2]]) turret(w, F, x, z, 11.2, 3.6);
  // the iron fence of palm leaves along the street
  const G = [], leaf = (x, z) => { for (let k = -2; k <= 2; k++) G.push(rod([x, .95, z], [x + k * .2, 1.65 - Math.abs(k) * .13, z], .045, LEAF, .015, 4)); G.push(ball(.07, x, .95, z, LEAF)); }; for (let i = 0; i < 20; i++) { const x = -20.5 + i * .55; leaf(x, 11.4); G.push(rod([x, .5, 11.4], [x, .95, 11.4], .03, LEAF)); } G.push(box(11.4, .55, .35, -15.4, .25, 11.4, OCHRE), box(11.4, .06, .06, -15.4, 1.72, 11.4, LEAF), box(11.4, .06, .06, -15.4, .72, 11.4, LEAF)); w.put(F, G);
}
