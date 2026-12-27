import { Sheet, GLASS, THREE, box, hash } from './kit.js';
import { frame, FORUM } from './steps.js';
/* Two great solids on the Diagonal: the Disseny Hub, a metal shell that juts out over the street at both ends (drawn after a photograph
   by its south-west side), and the Fòrum building, a blue triangle that floats over the square with mirror cut into its walls. */
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const STEEL = '#8c8e91', zinc = once(() => { const s = new Sheet(12, 9, 80); s.tall = true; s.r(0, 0, 12, 9, '#66686b'); for (let j = 0; j < 18; j++) { let x = 0; for (let i = 0; x < 12; i++) { const l = 1.5 + hash(i, j, 3) * 1.2, k = hash(i, j, 7), W = Math.min(l, 12 - x); s.r(x, j * .5 + .02, W - .02, .47, k < .08 ? '#a9abaf' : ['#888a8d', '#8f9194', '#818386', '#96989b'][Math.floor(k * 4)]).r(x, j * .5 + .4, W - .02, .06, 'rgba(210,214,218,.22)'); x += l; } } return s; });
const panes = once(() => { const s = new Sheet(6, 4.5, 70); s.tall = true; s.r(0, 0, 6, 4.5, '#5f6c74'); for (let i = 0; i < 4; i++) s.r(i * 1.5 + .05, .05, 1.4, 4.4, GLASS); return s; });
const green = once(() => { const s = new Sheet(6, 3.2, 50); s.r(0, 0, 6, 3.2, '#7fa287').r(0, 2.5, 6, .7, '#dfe2de'); for (let i = 0; i < 5; i++) s.r(i * 1.2, 0, .05, 2.5, '#5f8069'); return s; });
export function dissenyHub(w, units) {
  const F = { x: 2258.9, z: -2280.6, yaw: -Math.PI / 4 }, D = 10.1, side = [[-36.5, 10], [-38.2, 23.3], [-21, 22.6], [-21, 27], [-38.7, 27], [-38.7, 33.4], [38.7, 33.4], [36.2, 14], [17, 7.6], [17, -8], [-17, -8], [-17, 10]], V = side.map(p => new THREE.Vector2(...p)), tris = THREE.ShapeUtils.triangulateShape(V, []);
  const at = (x, y, z) => { const p = frame(F, x, z); return [p.x, y, p.z]; }, n = (x, y, z) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [x * c + z * s, y, z * c - x * s]; };
  for (const k of [-1, 1]) for (const t of tris) w.tri(zinc(), t.map(i => at(side[i][0], side[i][1], k * D)), t.map(i => [side[i][0] / 12, side[i][1] / 9]), n(0, 0, k));
  let area = 0; side.forEach((p, i) => { const q = side[(i + 1) % side.length]; area += p[0] * q[1] - q[0] * p[1]; }); const s = area > 0 ? 1 : -1;
  side.forEach((p, i) => { const q = side[(i + 1) % side.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), N = n((q[1] - p[1]) / l * s, -(q[0] - p[0]) / l * s, 0), glazed = i === 11 || i === 8 || i === 2; w.tri(glazed ? panes() : zinc(), [at(...p, -D), at(...p, D), at(...q, D), at(...q, -D)], glazed ? [[0, 0], [D / 3, 0], [D / 3, l / 4.5], [0, l / 4.5]] : [[0, 0], [D / 6, 0], [D / 6, l / 9], [0, l / 9]], N); });
  const P = [box(17, 4, D * 2 - 3, -28.5, 25, 0, '#4d565c'), box(24, 5, 1.6, 9, 16.6, D + .8, STEEL), box(10, 4, 1.6, -3, 17.3, -D - .8, STEEL)]; w.put(F, P); // the glass gallery in the notch, and the box window that leans out
  for (const k of [-1, 1]) w.hang(frame(F, -29, k * (D - 1.4), k > 0 ? 0 : Math.PI), panes(), -8, 8, 22.8, 27, .05, [0, 0, 2.7, 1]); w.hang(frame(F, -37.3, 0, -Math.PI / 2), panes(), -D + 1.4, D - 1.4, 23.2, 27, -.3, [0, 0, 3, 1]);
  { const lean = y => -36.5 - (y - 10) * 1.7 / 13.3 - .06, q = [[-8.4, 11.6], [8.4, 11.6], [8.4, 16.2], [-8.4, 16.2]].map(([z, y]) => at(lean(y), y, z)); w.tri(slot(), q, [[0, 0], [1, 0], [1, 1], [0, 1]], n(-1, 0, 0)); }
  const B = frame(F, 9, D + 1.6); w.hang(B, panes(), -11.6, -8.8, 15.2, 18.6, .03, [0, 0, .5, .8]).hang(B, panes(), 1.2, 3.6, 15.2, 18.6, .03, [0, 0, .4, .8]).hang(B, zinc(), -12, 12, 14.1, 19.1, .02, [0, 0, 2, .55]);
  for (const u of units) if (u.h > 30 && u.area < 1000) w.block(u.ring, -6, 3.2, '#cfd2cd', green(), '#c9ccc6'); // the glass edge of the garden deck
}
const slot = once(() => { const s = new Sheet(17, 4.6, 40); s.r(0, 0, 17, 4.6, '#24272a').r(0, 0, 17, .9, '#8fa0aa').r(0, 3.6, 17, 1, '#17191b'); return s; });
const blue = once(() => { const s = new Sheet(16, 12, 60); s.r(0, 0, 16, 12, '#2f5da6'); for (let i = 0; i < 5200; i++) { const x = hash(i, 1, 5) * 16, y = hash(i, 2, 5) * 12, k = hash(i, 3, 5); s.disc(x, y, .03 + hash(i, 4, 5) * .1, k < .4 ? '#264f93' : k < .75 ? '#3b6cb8' : '#1f437f'); } return s; });
const mirror = once(() => { const s = new Sheet(4, 12, 40); s.r(0, 0, 4, 12, GLASS); for (let i = 0; i < 14; i++) s.shape([[hash(i, 1) * 4, hash(i, 2) * 12], [hash(i, 3) * 4, hash(i, 4) * 12], [hash(i, 5) * 4, hash(i, 6) * 12]], i % 2 ? '#24394f' : '#263f5c'); return s; });
const ceiling = once(() => { const s = new Sheet(9, 9, 40); s.tall = true; s.r(0, 0, 9, 9, '#a9b1b6'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = i * 1.5, y = j * 1.5; s.shape([[x, y], [x + 1.5, y], [x, y + 1.5]], ['#c3cace', '#8d979d', '#dfe4e6'][Math.floor(hash(i, j) * 3)]).shape([[x + 1.5, y + 1.5], [x + 1.5, y], [x, y + 1.5]], ['#99a3a9', '#b7bfc3', '#7f8a91'][Math.floor(hash(j, i, 4) * 3)]); } return s; });
export function forum(w) {
  const { ring, low, high, cores } = FORUM, y0 = low - w.base, y1 = high - w.base; let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % 3]; area += p[0] * q[1] - q[0] * p[1]; }); const s = area > 0 ? 1 : -1;
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % 3], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, N = [uz * s, 0, -ux * s], P = (u, y, o = 0) => [p[0] + ux * u + N[0] * o, y, p[1] + uz * u + N[2] * o];
    w.tri(blue(), [P(0, y0), P(L, y0), P(L, y1), P(0, y1)], [[0, 0], [L / 16, 0], [L / 16, 1], [0, 1]], N);
    for (let u = 6 + hash(k, 1) * 5, i = 0; u < L - 10; i++) { const a = 1.2 + hash(k, i, 2) * 2.6, b = 1.2 + hash(k, i, 3) * 2.6, lean = (hash(k, i, 4) - .5) * 5; w.tri(mirror(), [P(u, y0, .06), P(u + a, y0, .06), P(u + lean + b, y1, .06), P(u + lean, y1, .06)], [[0, 0], [a / 4, 0], [b / 4, 1], [0, 1]], N); u += 8 + hash(k, i, 5) * 13; }
  });
  w.cap(ring, y1, '#7f97ab'); { const t = s > 0 ? [0, 1, 2] : [0, 2, 1]; w.tri(ceiling(), t.map(i => [ring[i][0], y0, ring[i][1]]), t.map(i => ring[i].map(v => v / 9)), [0, -1, 0]); }
  for (const [x, z, a, b] of cores) { const F = { x, z, yaw: Math.PI / 4 }, h = y0 + 10; for (const [t, d, l] of [[0, b, a], [Math.PI / 2, a, b], [Math.PI, b, a], [-Math.PI / 2, a, b]]) w.hang(frame(frame(F, 0, 0, t), 0, d / 2), panes(), -l / 2, l / 2, -8, y0, 0, [0, 0, l / 6, h / 4.5]); }
  for (const u of w.units) if (u.area < 45 && u.h > 10) w.block(u.ring, y1 - .5, y1 + .5, '#dfe6ea');
}
