import { Sheet, THREE, box, ball, rod, tint, drum, cap, hash } from './kit.js';
import { FALLS, FLIGHTS, frame, slope } from './steps.js';
import { H } from '../land.js';
/* The great cascade in the Ciutadella: a triumphal arch with the golden chariot of Aurora, water falling over its rocks into a pool (src/water.js moves it), and
   two arms of steps that climb to the terrace. Plan from the city's map and aerial photograph, the rest by eye. */
const STONE = '#cdbd9c', PALE = '#dfd2b6', ROCK = '#83775f', GOLD = '#d9a83a';
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const ashlar = once(() => { const s = new Sheet(6, 6.8, 60); s.tall = true; s.stone(STONE, 1.1, .56, 'rgba(70,55,35,.4)', 0, 0, 6, 6.8, .1); s.fill(1.5, .4, 3, 4.9, 'round', PALE).fill(1.85, .4, 2.3, 4.5, 'round', '#5d523f'); for (let i = 0; i < 50; i++) { s.g.globalAlpha = .5; s.disc(1.95 + hash(i, 1) * 2.1, .5 + hash(i, 2) * 2 * hash(i, 5), .12 + hash(i, 3) * .2, hash(i, 4) < .5 ? '#55703a' : ROCK); } s.g.globalAlpha = 1; return s.band(6.1, .35, PALE, .4); });
const rail = once(() => { const s = new Sheet(3, 1, 60); s.r(0, 0, 3, 1, '#8b7d62').r(0, 0, 3, .16, PALE).r(0, .82, 3, .18, PALE).r(0, 0, .35, 1, PALE); for (let i = 0; i < 6; i++) s.r(.6 + i * .42, .1, .13, .75, PALE).disc(.665 + i * .42, .36, .12, PALE); return s; });
const balustrade = (w, a, b, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), F = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; w.put(F, [box(L + .3, .16, .5, 0, y + 1.02, 0, PALE), box(L, .95, .2, 0, y + .5, 0, '#8b7d62')]); for (const k of [0, Math.PI]) w.hang({ ...F, yaw: F.yaw + k }, rail(), -L / 2, L / 2, y, y + .95, .12, [0, 0, n, 1]); };
const column = (x, y, z, h, r) => [drum(r * 1.4, r * 1.3, h * .06, x, y, z, PALE, 12), drum(r, r * .85, h * .84, x, y + h * .06, z, PALE, 14), drum(r * .9, r * 1.5, h * .1, x, y + h * .9, z, PALE, 10)];
const horse = (x, y, z, turn) => [ball(.62, 0, 1.75, 0, GOLD, .8, .85, 1.7), rod([0, 1.95, .8], [0, 3, 1.5], .34, GOLD, .22, 7), ball(.3, 0, 3.05, 1.75, GOLD, .75, .8, 1.6), rod([.25, 1.5, .8], [.25, 1.3, 1.6], .13, GOLD, .1, 5), rod([.25, 1.3, 1.6], [.25, .7, 1.5], .1, GOLD, .08, 5), rod([-.25, 1.5, .8], [-.25, 0, .9], .13, GOLD, .08, 5), ...[-1, 1].map(s => rod([s * .28, 1.5, -.8], [s * .28, 0, -1], .15, GOLD, .08, 5)), rod([0, 1.9, -1], [0, 1, -1.7], .13, GOLD, .05, 5)].map(p => p.rotateY(turn).translate(x, y, z));
export function cascada(w) {
  const base = H(FALLS.x, FALLS.z) - w.base, T = base + FALLS.terrace, F = FALLS, P = [], { ring } = FALLS; w.block(ring, base - 3, T, STONE, ashlar(), '#d8c9a6');
  for (const k of [0, 1, 3, 4, 6, 7, 8]) balustrade(w, ring[k], ring[(k + 1) % ring.length], T);
  // steps down both arms, closed by walls that sink with them
  for (const f of FLIGHTS.filter(f => f.fall)) {
    const y = slope(f).map(v => v - w.base), S = []; let d0 = 0, level = y[0]; for (let i = 1; i < y.length; i++) if (level - y[i] > .15 || i === y.length - 1) { const d = i * .5; S.push(box(f.w, level - base + 2, d - d0, 0, (level + base - 2) / 2, (d + d0) / 2, '#d5c7a6')); d0 = d; level = y[i]; } w.put(f, S);
    for (const s of [-1, 1]) for (let i = 0; i + 8 <= y.length - 1; i += 8) { const G = frame(f, s * (f.w / 2 + .5), i * .5 + 2); w.put(G, [box(1, y[i] - base + 4, 4, 0, (y[i] + base - 2) / 2 + .5, 0, STONE), box(1.2, .2, 4.1, 0, y[i] + 1.6, 0, PALE)]); if (i % 16 === 0) w.put(G, [drum(.3, .55, .8, 0, y[i] + 1.7, -1.4, PALE, 10), ball(.4, 0, y[i] + 2.6, -1.4, '#5f7d3f', 1, .7, 1)]); }
    // a small tower where each arm ends in a low wing
    const side = Math.sign(f.x - F.x); w.put({ x: f.x + side * 14.6, z: -838, yaw: 0 }, [box(5.6, 3.4, 10, 0, base + .9, 0, STONE), box(6.1, .3, 10.5, 0, base + 2.7, 0, PALE), drum(.5, .9, 1.2, 0, base + 2.9, 3.4, PALE, 12), ball(.7, 0, base + 4.3, 3.4, '#5f7d3f', 1, .7, 1)]);
  }
  // the arch: two piers with paired columns, a wide opening, a heavy attic
  const top = T + 8.6; for (const s of [-1, 1]) { P.push(box(5.4, top - base + 2, 9, s * 6.1, (top + base - 2) / 2, -5.4, STONE), box(6, 1, 9.6, s * 6.1, T + .3, -5.4, PALE)); for (const x of [4.2, 8]) P.push(...column(s * x, T + .8, -.3, 6.9, .48)); P.push(box(2.1, 4, .3, s * 6.1, T + 3.6, -.85, '#8f8064'), drum(.5, .3, 2.2, s * 6.1, T + 1.8, -.5, PALE, 8), ball(.3, s * 6.1, T + 4.3, -.5, PALE)); }
  { const arch = new THREE.Shape(), R = 3.4; arch.moveTo(-3.5, 0); arch.lineTo(-R, 0); arch.absarc(0, 0, R, Math.PI, 0, true); arch.lineTo(3.5, 0); arch.lineTo(3.5, 4.2); arch.lineTo(-3.5, 4.2); P.push(tint(new THREE.ExtrudeGeometry(arch, { depth: 9, bevelEnabled: false, curveSegments: 16 }).translate(0, T + 4.5, -9.9), STONE)); }
  P.push(box(18.4, .7, 10.6, 0, top + .2, -5.2, PALE), box(17.6, 1.1, 9.8, 0, top + 1, -5.3, STONE), box(18.8, .45, 11, 0, top + 1.75, -5.2, PALE), box(11, 2.6, 7, 0, top + 3.2, -5.3, STONE), box(11.8, .4, 7.8, 0, top + 4.6, -5.3, PALE)); for (const x of [-7.6, 7.6]) for (const z of [-1.4, -9]) P.push(drum(.35, .7, 1, x, top + 2, z, PALE, 10), ball(.45, x, top + 3.2, z, PALE)); P.push(box(7, .9, .15, 0, top + 1, -.35, '#b89a58'));
  // Aurora's chariot
  const y = top + 4.8; for (const [x, t] of [[-3, -.35], [-1.1, -.1], [1.1, .1], [3, .35]]) P.push(...horse(x, y, -3 - Math.abs(x) * .25, t)); P.push(box(2.2, 1.3, 1.8, 0, y + 1.3, -6.6, GOLD), ...[-1.25, 1.25].map(x => tint(new THREE.CylinderGeometry(.9, .9, .15, 18).rotateZ(Math.PI / 2).translate(x, y + .9, -6.6), GOLD)), drum(.6, .35, 2.2, 0, y + 1.9, -6.6, GOLD, 10), ball(.32, 0, y + 4.4, -6.6, GOLD), rod([.3, y + 3.8, -6.6], [1, y + 5.2, -6.2], .11, GOLD), rod([-.3, y + 3.8, -6.6], [-.9, y + 3.2, -5.7], .11, GOLD), ball(.25, 1, y + 5.4, -6.2, '#f2d477'));
  // rocks, and the water that comes down over them
  const drops = [[1.4, 2.6, T - .4], [3.2, 3.6, T - 1.9], [5.2, 4.7, T - 3.6], [7.4, 6, T - 5.2]]; for (const [z, r, Y] of drops) P.push(box(r * 2, Y - base + 2, 2.6, 0, (Y + base - 2) / 2, z, ROCK), box(r * 1.5, .1, 2.7, 0, Y + .05, z, '#6fa3ad'));
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = 1 + hash(i, 1) * 9, x = s * (2.6 + z * .45 + hash(i, 2) * 2), k = .6 + hash(i, 3) * 1.1; P.push(ball(k, x, base + Math.max(.1, (1 - z / 11) * 5.4) + hash(i, 4) * .6, z, hash(i, 5) < .25 ? '#5e7042' : ['#83775f', '#8f8268', '#766a54'][i % 3], 1, .8, 1, 7)); }
  // Venus in her shell under the arch, and gilded griffins that spout
  P.push(cap(1.6, .5, 0, T, .8, PALE, 14), drum(.45, .28, 2, 0, T + .4, .6, '#ece4d0', 10), ball(.3, 0, T + 2.7, .6, '#ece4d0')); for (const s of [-1, 1]) for (const [x, z] of [[8.6, 12], [10.2, 22]]) P.push(ball(.6, s * x, base + 1.2, z, GOLD, .8, .9, 1.5), rod([s * x, base + 1.5, z + .5], [s * x, base + 2.5, z + .9], .28, GOLD, .2, 7), ball(.3, s * x, base + 2.6, z + 1.1, GOLD), box(1.4, .9, 2.2, s * x, base + .3, z, ROCK), ...[-1, 1].map(k => rod([s * x + k * .3, base + 1.5, z], [s * x + k * 1.1, base + 3, z - .8], .3, GOLD, .06, 4)));
  w.put(F, P);
  // a kerb round the pool
  FALLS.pool.forEach((p, i) => { const q = FALLS.pool[(i + 1) % FALLS.pool.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); w.put({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, yaw: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) }, [box(L + .3, 1, .5, 0, H((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) - w.base, 0, PALE)]); });
}
