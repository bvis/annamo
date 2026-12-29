import { THREE, Sheet, GLASS, box, ball, drum, rod, tint, front } from '../../../src/landmarks/kit.js';
import { once, sides, surround, walls } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
/* Carrer del Temple 15-19 in Badalona, by Joan Amigó i Barriga (1901-1903): first meant for the Joventut Catòlica, then the Marists' Col·legi
   del Sagrat Cor. Drawn by eye: white and pink stucco, flowers over the openings, round windows in the attic and one end rising like a tower.
   Outline from the map, heights from the ICGC's LiDAR. */
const A = [7230, -7708.9], B = [7243.5, -7695], F = front(...A, ...B), W = F.w, BAY = W / 5, EAVE = 16.2;
const PINK = '#c8766a', RED = '#b9645a', CREAM = '#ded3b8', SHADE = '#c5b797', STONE = '#d3c8ac', SAGE = '#8ea28a', IRON = '#27292a', TILE = '#a5563f';
// bays from the south-east end: the garage, two windows (the second under the round one), the door, and the end under the tower
const X = [0, 1, 2, 3, 4].map(i => (i + .5) * BAY), GABLE = X[2], TOWER = X[4];
const top = [[0, 0], [W, 0], [W, 18.6], [W - .45, 19.2], [TOWER + .8, 19.3], [TOWER, 20], [TOWER - .8, 19.3], [W - BAY + .45, 19.2], [W - BAY, 17], [GABLE + 2.1, 16.7], [GABLE + 1.2, 18.1], [GABLE, 18.5], [GABLE - 1.2, 18.1], [GABLE - 2.1, 16.7], [0, 16.6]];
/** A window of small panes in sage green, three lights wide with a taller row above, under a low arch. */
const grid = (s, x, y, w, h, arch = 'low') => { s.fill(x - w / 2 - .12, y - .06, w + .24, h + .18, arch, SAGE).fill(x - w / 2, y, w, h, arch, GLASS); const t = y + h * .7; s.r(x - w / 2, t, w, .1, SAGE); for (let i = 1; i < 3; i++) s.r(x - w / 2 + i * w / 3 - .06, y, .12, h, SAGE); for (let i = 0; i < 12; i++) s.r(x - w / 2 + (i + .5) * w / 12 - .018, y, .036, t - y, i % 4 === 3 ? 'rgba(0,0,0,0)' : SAGE); for (let j = 1; j < 5; j++) s.r(x - w / 2, y + j * (t - y) / 5 - .018, w, .036, SAGE); return s; };
const vents = (s, x) => { for (const d of [-.85, 0, .85]) { s.fill(x + d - .36, .55, .72, 1.75, 'round', SHADE).fill(x + d - .29, .6, .58, 1.62, 'round', '#8d8675'); for (let y = .68; y < 1.95; y += .11) s.r(x + d - .28, y, .56, .035, '#c9bfa5'); } return s; };
const painted = once(() => {
  const s = new Sheet(W, 20, 80).r(0, 0, W, 20, PINK).stains(30, .05);
  for (let y = 3.5; y < 4.8; y += .22) s.r(0, y, W, .03, 'rgba(90,30,25,.3)');
  s.r(3 * BAY, 0, BAY, 9, RED);
  s.r(0, 0, W, 3.25, STONE).stains(14, .05); for (let i = 0; i < 900; i++) s.r(i * 7.31 % W, i * 1.93 % 3.2, .05, .04, i % 2 ? '#bdb296' : '#e4dbc2');
  for (let i = 0; i < 5; i++) { const x = i * BAY; for (let u = 0; u < BAY; u += .1) s.r(x + u, 3.2, .11, .16 + .14 * Math.sin(u / BAY * Math.PI * 3) ** 2, STONE); }
  // the storey under the balconies turns cream above the big windows, the attic keeps a cream brow
  for (const x of [X[1], X[2], X[3], X[4]]) s.fill(x - 1.6, 8.3, 3.2, 1.9, 'low', CREAM);
  s.r(0, 9.35, W, .95, CREAM).r(0, 15.55, W, .65, CREAM);
  // the garage, under a waving lintel
  s.fill(X[0] - 1.45, 0, 2.9, 3.05, 'low', SHADE).fill(X[0] - 1.25, 0, 2.5, 2.8, 'low', '#aaa392'); for (let y = .1; y < 2.6; y += .14) s.r(X[0] - 1.25, y, 2.5, .03, '#7d776a');
  for (const x of [X[1], X[2], X[4]]) vents(s, x);
  for (const x of [X[0], X[1], X[2], X[4]]) grid(s, x, 4.85, 2.7, 3.75);
  // the door, its louvred leaf drawn half open, and the tall window over it
  s.r(X[3] - 1.45, 0, 2.9, 4.95, SHADE).r(X[3] - 1.3, 0, 2.6, 4.75, '#24282a').r(X[3] - 1.3, 0, 1.15, 4.6, '#c9c1ab'); for (let y = .15; y < 4.5; y += .12) s.r(X[3] - 1.22, y, .99, .035, '#8e8774');
  s.r(X[3] - .1, 2.55, 1.35, .42, '#cfd3d1').text('Carrer Temple 15', X[3] + .57, 2.76, .2, '#33383a', '600 1px Helvetica, sans-serif', 1.25);
  grid(s, X[3], 5.15, 2.85, 4, 'flat');
  // attic floor: arched french doors onto the balconies, plain tall windows elsewhere
  for (const x of [X[2], X[3]]) grid(s, x, 10.35, 2.05, 3.85, 'round');
  for (const x of [X[0], X[1], X[4]]) grid(s, x, 10.9, 1.7, 3.1, 'round');
  // the round windows
  for (const [x, y, r] of [[GABLE, 16.55, .62], [TOWER, 17.4, .55]]) s.fill(x - r - .55, y - r - .55, 2 * r + 1.1, 2 * r + 1.1, 'round', CREAM).disc(x, y, r + .24, SHADE).disc(x, y, r, GLASS).r(x - r, y - .025, 2 * r, .05, SAGE).r(x - .025, y - r, .05, 2 * r, SAGE);
  // the marble plaque by the door and the house number
  s.r(3 * BAY + BAY - .72, 3.55, .62, .5, '#2c2d30'); for (let j = 0; j < 4; j++) s.r(X[3] + BAY / 2 - .66, 3.93 - j * .1, .5 - (j % 2) * .1, .025, '#b9b4a6');
  return s.r(3 * BAY + .28, 4.15, .34, .4, '#f2efe6').text('15-19', 3 * BAY + .45, 4.4, .13, '#222', '600 1px Helvetica, sans-serif', .3);
});
const plaster = once(() => new Sheet(6, 6, 40).r(0, 0, 6, 6, '#c48577').stains(10, .06));
/** Carving: two curling stems with pointed leaves on both sides, and a flower in the middle. `h` is how far the stems rise and fall. */
const leaf = (x, y, z, turn, l, c) => tint(new THREE.SphereGeometry(1, 7, 4).scale(l, l * .34, .045).rotateZ(turn).translate(x, y, z), c);
const spray = (x, y, w, h, z = .08) => {
  const P = [], up = h > w, L = up ? h : w, D = up ? w : h, n = Math.max(3, Math.round(L / .3)), at = (u, v) => up ? [x + v, y + u] : [x + u, y + v];
  for (const e of [-1, 1]) { let last = at(0, 0);
    for (let i = 1; i <= n; i++) { const t = i / n, u = e * t * L / 2, v = Math.sin(t * Math.PI * 1.6) * D * .22, q = at(u, v), dir = Math.atan2(q[1] - last[1], q[0] - last[0]); P.push(rod([...last, z], [...q, z], .025, SHADE, .018, 4));
      for (const k of [-1, 1]) { const r = dir + k * .85, l = Math.min(.17, D * .3) * (1.15 - t * .55); P.push(leaf(q[0] + Math.cos(r) * l * .8, q[1] + Math.sin(r) * l * .8, z, r, l, k < 0 ? CREAM : '#e6dcc3')); } last = q; }
    P.push(tint(new THREE.TorusGeometry(.07, .022, 5, 10).translate(...last, z), CREAM)); }
  const r = Math.min(.13, Math.min(w, h) * .24); for (let i = 0; i < 6; i++) P.push(leaf(x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r, z + .04, i * 1.047, r, '#e9e0c9')); P.push(ball(r * .55, x, y, z + .06, SHADE, 1, 1, .7, 8));
  return P;
};
const hoop = (r, t, x, y, z) => tint(new THREE.TorusGeometry(r, t, 8, 28).translate(x, y, z), CREAM);
/** A balcony of black iron on a cream slab, its rail bellying forward in the middle. */
const balcony = (x, w, y, out) => { const P = [box(w, .22, out, x, y, out / 2, CREAM), box(w - .25, .2, out - .12, x, y - .2, (out - .12) / 2, SHADE)], at = u => out - .05 + .22 * Math.max(0, 1 - (2 * u / w) ** 2), n = Math.round(w / .16); let last = null;
  for (let i = 0; i <= n; i++) { const u = -w / 2 + .03 + i * (w - .06) / n, z = at(u), p = [x + u, y + 1.15, z]; P.push(box(.03, 1.05, .03, x + u, y + .62, z, IRON)); if (last) P.push(rod(last, p, .035, IRON, .035, 5), rod([last[0], y + .25, last[2]], [p[0], y + .25, p[2]], .025, IRON, .025, 4), rod([last[0], y + .45 + .16 * Math.sin(i * .5), last[2]], [p[0], y + .45 + .16 * Math.sin((i + 1) * .5), p[2]], .018, IRON, .018, 4)); last = p; }
  for (const e of [-1, 1]) P.push(box(.04, .04, out, x + e * (w / 2 - .03), y + 1.15, out / 2, IRON), box(.03, 1.05, .03, x + e * (w / 2 - .03), y + .62, out / 2, IRON), box(.3, .7, .45, x + e * (w / 2 - .45), y - .55, .2, CREAM)); return P; };
function relief() {
  const P = [];
  // cream pilasters between the bays, with their feet, their scrolls and their heads
  for (let i = 0; i <= 5; i++) { const x = Math.min(W - .36, Math.max(.36, i * BAY)), y1 = i >= 4 ? 18.7 : i === 2 || i === 3 ? 16.6 : 16.1; P.push(box(.72, 3.25, .26, x, 1.62, .11, STONE), box(.62, y1 - 3.25, .2, x, (y1 + 3.25) / 2, .08, CREAM), box(.26, 5.2, .06, x, 6.3, .19, SHADE), box(.8, .2, .32, x, 9.45, .14, CREAM), box(.74, .28, .3, x, y1, .13, CREAM), ...spray(x, 10.3, .75, 1.1, .22), ...spray(x, y1 - .65, .6, .7, .2)); }
  for (const i of [1, 2, 4]) P.push(surround(2.94, 3.84, .12, .16, X[i], 4.82, .13, SHADE, 'round'), box(3.1, .14, .24, X[i], 4.78, .1, CREAM));
  P.push(box(3.1, .14, .24, X[0], 4.78, .1, CREAM), box(3.25, .2, .34, X[3], 5.02, .15, SAGE));
  for (const i of [0, 1, 2, 4]) P.push(...spray(X[i], 9, 2.5, .75, .1), ...spray(X[i] - 1.5, 7.9, .35, 1.5, .1), ...spray(X[i] + 1.5, 7.9, .35, 1.5, .1));
  for (const i of [2, 3]) P.push(...spray(X[i], 14.8, 2.1, .5, .1));
  for (const i of [0, 1, 4]) P.push(...spray(X[i], 14.45, 1.6, .35, .1));
  P.push(...balcony(X[2] - .15, 4.7, 10.2, .95), ...balcony(X[3] + .15, 3.2, 10.2, .85));
  for (const [x, y, r] of [[GABLE, 16.55, .62], [TOWER, 17.4, .55]]) { P.push(hoop(r + .16, .12, x, y, .1), hoop(r + .55, .08, x, y, .08), ...spray(x - r - .8, y - .1, 1.1, .8, .12), ...spray(x + r + .8, y - .1, 1.1, .8, .12), ...spray(x, y - r - .55, 1.4, .3, .1)); }
  // the cornice on little blocks, and the waving edge of the parapet
  P.push(box(GABLE - 2.1, .26, .5, (GABLE - 2.1) / 2, 16.25, .2, CREAM), box(W - BAY - GABLE - 2.1, .26, .5, (W - BAY + GABLE + 2.1) / 2, 16.25, .2, CREAM));
  for (let x = .5; x < W - BAY; x += .55) if (Math.abs(x - GABLE) > 2.2) P.push(box(.2, .3, .32, x, 15.98, .16, CREAM));
  for (let x = GABLE - 1.7; x <= GABLE + 1.7; x += .48) P.push(box(.2, .26, .3, x, 17.65 - .1 * (x - GABLE) ** 2, .16, CREAM));
  const edge = top.slice(2); for (let i = 1; i < edge.length; i++) P.push(rod([edge[i - 1][0], edge[i - 1][1], .02], [edge[i][0], edge[i][1], .02], .16, CREAM, .16, 8));
  for (const x of [W - BAY + .2, W - .2, .25]) P.push(box(.34, .5, .34, x, x < 1 ? 16.85 : 19.4, 0, CREAM), drum(.04, .2, .45, x, x < 1 ? 17.1 : 19.65, 0, CREAM, 8));
  return P;
}
/** The house: its front as one painted sheet with the carving before it, plain walls behind, a tiled roof. */
export function temple15(w, units) {
  const out = (x, z) => H(x + Math.sin(F.yaw) * 3, z + Math.cos(F.yaw) * 3), up = out(F.x, F.z) - w.base, c = Math.cos(F.yaw), s = Math.sin(F.yaw);
  const at = ([x, y], o = 0) => [F.x + (x - W / 2) * c + o * s, up + y, F.z - (x - W / 2) * s + o * c], N = [s, 0, c];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(top.map(p => new THREE.Vector2(...p)), [])) { const t = [top[i], top[j], top[k]]; w.tri(painted(), t.map(p => at(p, .06)), t.map(([x, y]) => [x / W, y / 20]), N); w.tri(plaster(), t.toReversed().map(p => at(p, -.3)), t.toReversed().map(([x, y]) => [x / 6, y / 6]), [-s, 0, -c]); }
  w.hang(F, painted(), -W / 2, W / 2, up - 3, up, .06, [0, 0, 1, .02]);
  // how far behind the front a point lies, to leave the front itself to the sheet above
  const depth = (x, z) => -((x - F.x) * s + (z - F.z) * c);
  for (const u of units) {
    const main = u.ring.filter(p => Math.abs(depth(...p)) < .6).length >= 2, h = main ? EAVE + up : u.h + u.base - w.base;
    for (const f of sides(u.ring)) if (Math.abs(depth(f.x, f.z)) > .6) w.hang(f, plaster(), -f.w / 2, f.w / 2, -3, h, 0, [0, 0, Math.max(1, Math.round(f.w / 6)), h / 6]);
    if (!main) w.cap(u.ring, h - .05, '#a8624c', u.holes);
  }
  const corner = (x, d) => [F.x + (x - W / 2) * c - d * s, F.z - (x - W / 2) * s - d * c], body = [corner(0, .35), corner(W, .35), corner(W, 11.4), corner(0, 11.4)];
  w.cap(body, up + EAVE - .1, TILE); w.ridge({ ring: body }, up + EAVE - .1, 2.8, TILE);
  const tower = [corner(W - BAY + .1, .31), corner(W - .02, .31), corner(W - .02, 3.6), corner(W - BAY + .1, 3.6)];
  walls(w, tower, plaster(), up + EAVE, up + 18.5); w.cap(tower, up + 18.5, TILE);
  w.put(F, relief().map(g => g.translate(-W / 2, 0, .06)), up);
}
