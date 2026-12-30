import { Sheet, Work, THREE, box, ball, rod, tint, drum, cap, spire } from '../../../src/landmarks/kit.js';
import { once, walls, sides, surround, portal, balusters } from '../../../src/landmarks/shapes.js';
import { frame } from './steps.js';
import { H } from '../../../src/shared/land.js';
import { TEMPLE, FACING, PLAZA, TALAIA, AVIO, WHEEL, TRACKS, GROUND } from './ridgePlan.js';
/* Tibidabo. The Temple Expiatori del Sagrat Cor stands for good, as part of the skyline: the dark stone crypt with its three portals,
   the stairs, and over them the pale church with four towers, the octagon and the figure with open arms, 70 m over the square. The rides
   of the park stand with their squares. Heights of the parts, the stonework and the rides are estimates after photographs used as
   reference only. */
const WARM = '#a88c6c', LIGHT = '#c4ac88', DEEP = '#99826a', PALE = '#cfc6b2', SHADE = '#b9b09e', SLATE = '#6e6a64', BRONZE = '#8d7a48';
const crypt = once(() => { const s = new Sheet(6, 8, 70); s.tall = true; s.stone(WARM, .8, .4, 'rgba(50,30,14,.34)', 0, 0, 6, 8, .2).stains(14, .09); s.win(2.45, 3, 1.1, 2.3, { top: 'round', edge: LIGHT, rim: .25, cols: 2, rows: 3 }); return s.band(6.9, .3, LIGHT, .6); });
const nave = once(() => { const s = new Sheet(5.2, 17, 56); s.stone(PALE, .85, .42, 'rgba(70,56,36,.24)', 0, 0, 5.2, 17, .1).stains(12, .06); s.win(1.75, 2.2, 1.7, 8.4, { top: 'ogive', edge: '#e0d8c4', rim: .32, cols: 3, rows: 6, bar: '#8c8270' }); s.rose(2.6, 13.3, .95, '#ddd4c0', 8); return s.band(.4, .5, SHADE).band(11.6, .25, '#ddd4c0').band(15.6, .5, '#e0d8c4', .65); });
const plain = once(() => { const s = new Sheet(4.8, 8, 56); s.tall = true; s.stone(PALE, .85, .42, 'rgba(70,56,36,.24)', 0, 0, 4.8, 8, .1).stains(10, .06); return s; });
const lantern = once(() => { const s = new Sheet(5.4, 12, 60); s.stone(PALE, .7, .36, 'rgba(70,56,36,.22)', 0, 0, 5.4, 12, .09); for (const x of [.8, 2.95]) s.win(x, 1.6, 1.65, 8, { top: 'ogive', edge: '#e0d8c4', rim: .22, cols: 2, rows: 5, bar: '#8c8270' }); return s.band(.7, .35, '#e0d8c4').band(10.6, .45, '#e0d8c4', .55); });
const mosaic = once(() => { const s = new Sheet(8, 4, 90); s.r(0, 0, 8, 4, '#b8934a'); for (let i = 0; i < 700; i++) s.r((i * 137 % 797) / 100, (i * 89 % 397) / 100, .08, .08, i % 3 ? '#caa656' : '#93702f'); s.disc(4, 2, .95, '#e8d9a8').shape([[3.4, 0], [4.6, 0], [4.35, 2.1], [3.65, 2.1]], '#8d2f2a').disc(4, 2.55, .34, '#d9b899'); for (const [x, c] of [[1.6, '#2e5578'], [2.55, '#4b6b46'], [5.45, '#4b6b46'], [6.4, '#2e5578']]) s.shape([[x - .42, 0], [x + .42, 0], [x + .2, 1.5], [x - .2, 1.5]], c).disc(x, 1.75, .22, '#d9b899'); return s; });
/** A Gothic pinnacle. */
const pin = (x, y, z, h, w = h * .14) => [box(w, h * .5, w, x, y + h * .25, z, PALE), box(w * 1.35, h * .05, w * 1.35, x, y + h * .52, z, '#ddd4c0'), spire(w * .72, h * .46, x, y + h * .54, z, SHADE, 4, Math.PI / 4)];
/** A robed figure with its arms stretched out, `h` tall. */
const figure = (h, x, y, z, c) => [drum(h * .15, h * .085, h * .62, x, y, z, c, 10), drum(h * .09, h * .11, h * .2, x, y + h * .6, z, c, 10), ball(h * .075, x, y + h * .88, z, c), rod([x, y + h * .76, z], [x - h * .36, y + h * .68, z + h * .05], h * .045, c, h * .025, 6), rod([x, y + h * .76, z], [x + h * .36, y + h * .68, z + h * .05], h * .045, c, h * .025, 6)];
export function temple(w) {
  const F = { x: TEMPLE[0], z: TEMPLE[1], yaw: FACING }, at = (a, d) => { const p = frame(F, a, d); return [p.x, p.z]; };
  // the square before it, the terrace on the crypt and the top of the figure, 70 m over the square
  const P = H(...PLAZA), T = Math.max(P + 14, H(...TEMPLE) + 1), top = Math.max(P + 70, T + 54);
  const low = Math.min(...GROUND.map(p => H(...p)), P) - 4, sheet = crypt();
  // the crypt, and the lower house behind it on the west
  const ring = [[-19, -19], [-2, -23], [16, -15], [22, -9], [22, 4], [13, 30], [6, 34], [-12, 34], [-22, 24], [-22, -10]].map(([a, d]) => at(a, d));
  walls(w, ring, sheet, low, T); w.cap(ring, T, '#b7ab93');
  for (const S of sides(ring)) w.put(S, [box(S.w + .4, .5, .8, 0, T, .1, LIGHT), ...balusters(-S.w / 2, S.w / 2, T + .25, -.1, PALE, 1.15, .7)]);
  for (const p of ring) w.add(drum(1.5, 1.3, T + 2 - low, p[0], low, p[1], DEEP, 8), ...pin(p[0], T + 2, p[1], 4.5));
  const west = [[-22, -19], [-37, -24], [-40, -9], [-33, 1], [-22, 1]].map(([a, d]) => at(a, d)); walls(w, west, sheet, low, T - 4); w.cap(west, T - 4, '#9b8a72');
  // the front of the crypt: three deep portals under a gable
  { const G = { ...frame(F, -3, 34), yaw: FACING }, c = [LIGHT, DEEP, '#bca484'];
    for (const [a, W, h] of [[0, 4.6, 7.4], [-6.2, 2.7, 5], [6.2, 2.7, 5]]) w.put(G, [...portal(W, h, 4, .34, .3, a, P, 1.25, c), tint(new THREE.PlaneGeometry(W, h - W / 2).translate(a, P + (h - W / 2) / 2, .06), '#33261b'), ...[-1, 1].flatMap(e => [drum(.2, .18, h - W / 2, a + e * (W / 2 + .35), P, 1.35, '#8a6f5c', 8), box(.6, .35, .6, a + e * (W / 2 + .35), P + h - W / 2, 1.35, LIGHT)])]);
    const m = mosaic(), t = new THREE.CircleGeometry(2.3, 24, 0, Math.PI); { const p = t.attributes.position, i = t.index.array; const q = k => [p.getX(k), p.getY(k)], c2 = Math.cos(FACING), s2 = Math.sin(FACING); for (let k = 0; k < i.length; k += 3) { const v = [i[k], i[k + 1], i[k + 2]].map(q); w.tri(m, v.map(([x, y]) => [G.x + x * c2 + .09 * s2, P + 5.1 + y, G.z - x * s2 + .09 * c2]), v.map(([x, y]) => [.5 + x / 4.6, y / 2.3]), [s2, 0, c2]); } }
    const gable = new THREE.Shape([[-9.6, 0], [9.6, 0], [0, 5]].map(p => new THREE.Vector2(...p)));
    w.put(G, [tint(new THREE.ExtrudeGeometry(gable, { depth: .7, bevelEnabled: false }).translate(0, P + 9.6, -.2), WARM), rod([-9.8, P + 9.7, .6], [0, P + 14.8, .6], .3, LIGHT, .3, 6), rod([0, P + 14.8, .6], [9.8, P + 9.7, .6], .3, LIGHT, .3, 6), box(19.4, .5, 1.6, 0, P + 9.4, .4, LIGHT), ...figure(3, 0, P + 14.8, .4, '#d5cbb4'), ...[-9.6, 9.6].flatMap(a => [box(1.6, P + 11 - low, 1.8, a, (P + 11 + low) / 2, .5, DEEP), ...pin(a, P + 11, .5, 5)])]);
    // two flights up to the terrace, out from the portals
    const n = 34; for (const e of [-1, 1]) { for (let i = 0; i < n; i++) { const a = e * (10.6 + i * .42), y = P + (T - P) * (i + 1) / n; w.put(G, [box(.44, y - low, 3, a, (y + low) / 2, 2.2, i % 2 ? '#e0d2b6' : '#cfc0a2')]); if (i % 3 === 0) w.put(G, [drum(.12, .09, 1, a, y, 3.6, PALE, 6)]); } { const q = [[10.38, low], [10.38 + n * .42, low], [10.38 + n * .42, T], [10.38, P + .2]], c2 = Math.cos(FACING), s2 = Math.sin(FACING), v = q.map(([a, y]) => [G.x + e * a * c2 + 3.73 * s2, y, G.z - e * a * s2 + 3.73 * c2]), uv = q.map(([a, y]) => [a / 6, y / 8]); if (e < 0) { v.reverse(); uv.reverse(); } w.tri(sheet, v, uv, [s2, 0, c2]); } // the flight's face in the same stone as the crypt
      w.put(G, [rod([e * 10.6, P + 1.1, 3.6], [e * (10.6 + n * .42), T + 1.1, 3.6], .14, PALE, .14, 6), box(3, T - low, 3.4, e * (12.1 + n * .42), (T + low) / 2, 2.2, LIGHT), box(3.4, .3, 3.8, e * (12.1 + n * .42), T + .1, 2.2, LIGHT)]); } }
  // the upper church: a square of Gothic walls with buttresses and pinnacles, apses to three sides
  const eave = T + 17, body = [[-13, -14], [13, -14], [13, 14], [-13, 14]].map(([a, d]) => at(a, d)), stone = nave();
  walls(w, body, stone, T, eave); w.cap(body, eave, SHADE);
  const apse = (a, d, turn) => { const A = frame(F, a, d, turn), r = [[-6.5, 0], [-4.6, 3.6], [0, 5.2], [4.6, 3.6], [6.5, 0]].map(([x, z]) => { const p = frame(A, x, z); return [p.x, p.z]; }); walls(w, r, stone, T, eave - 2); w.cap(r, eave - 2, SLATE); for (const p of r.slice(1, -1)) w.add(box(1, eave - 1 - T, 1, p[0], (eave - 1 + T) / 2, p[1], SHADE), ...pin(p[0], eave - 1, p[1], 4)); };
  apse(0, -14, Math.PI); apse(-13, 0, -Math.PI / 2); apse(13, 0, Math.PI / 2);
  for (const S of sides(body)) for (let i = 0; i <= 5; i++) { const x = -S.w / 2 + i * S.w / 5; w.put(S, [box(.8, eave - T, 1.4, x, (eave + T) / 2, .4, SHADE), ...pin(x, eave, .5, i % 5 ? 3.4 : 5)]); }
  // the west front: a great doorway, a rose over it, Saint Michael, and the pediment
  { const G = { ...frame(F, 0, 14), yaw: FACING }, rose = new Sheet(12, 9, 70); rose.stone(PALE, .85, .42, 'rgba(70,56,36,.22)', 0, 0, 12, 9, .09); rose.rose(6, 4.6, 3, '#ddd4c0', 14); for (const x of [1, 10]) rose.win(x, 1.5, 1, 6, { top: 'ogive', edge: '#e0d8c4', cols: 1, rows: 5 });
    w.put(G, [box(12, 17, 1.6, 0, T + 8.5, .1, PALE), ...portal(4, 7.6, 4, .4, .35, 0, T, 2.4, ['#e0d8c4', SHADE]), tint(new THREE.PlaneGeometry(4, 6).translate(0, T + 3, 1), '#3b2f22'), ...[-9, 9].flatMap(a => portal(2.4, 5.2, 2, .3, .3, a, T, .7, ['#e0d8c4', SHADE])), ...[-9, 9].map(a => tint(new THREE.PlaneGeometry(2.4, 4).translate(a, T + 2, .12), '#3b2f22'))]);
    w.hang(G, rose, -6, 6, T + 9.4, T + 18.4, .95).hang(G, plain(), -6, 6, T, T + 9.4, .93, [0, 0, 2.5, 1.175]);
    const g = new THREE.Shape([[-6.6, 0], [6.6, 0], [0, 5.6]].map(p => new THREE.Vector2(...p)));
    w.put(G, [tint(new THREE.ExtrudeGeometry(g, { depth: 1.8, bevelEnabled: false }).translate(0, T + 18.4, -.8), PALE), rod([-6.8, T + 18.5, 1.1], [0, T + 24.2, 1.1], .28, '#e0d8c4', .28, 6), rod([0, T + 24.2, 1.1], [6.8, T + 18.5, 1.1], .28, '#e0d8c4', .28, 6), ...figure(2.6, 0, T + 19, 1.5, '#e4dccb'), ...figure(2.8, 0, T + 9, 2.6, '#e4dccb'), ...pin(0, T + 24.2, .2, 4), ...[-6.6, 6.6].flatMap(a => [box(1.5, 22, 2, a, T + 11, .4, SHADE), ...pin(a, T + 22, .4, 8)])]); }
  // the four corner towers
  for (const [a, d] of [[-13.5, -14.5], [13.5, -14.5], [-13.5, 14.5], [13.5, 14.5]]) { const [x, z] = at(a, d);
    walls(w, Array.from({ length: 8 }, (_, k) => { const t = FACING + Math.PI / 8 + k * Math.PI / 4; return [x + Math.sin(t) * 3.05, z + Math.cos(t) * 3.05]; }), plain(), T, T + 22);
    w.add(drum(3.5, 3.5, .5, x, T + 17, z, '#ddd4c0', 8, FACING), drum(3.4, 3.4, .5, x, T + 22, z, '#ddd4c0', 8, FACING), drum(2.6, 2.5, 6, x, T + 22.5, z, PALE, 8, FACING), drum(3, 3, .4, x, T + 28.5, z, '#ddd4c0', 8, FACING), spire(2.7, 10, x, T + 28.9, z, SHADE, 8, FACING), ...figure(1.6, x, T + 38.4, z, BRONZE));
    for (let k = 0; k < 8; k++) { const t = FACING + Math.PI / 8 + k * Math.PI / 4, s = Math.sin(t), c = Math.cos(t), G = { x, z, yaw: t }; w.put(G, [surround(.9, 4.2, .18, .16, 0, T + 23, 2.45, '#e0d8c4', 'ogive'), tint(new THREE.PlaneGeometry(.9, 3.6).translate(0, T + 24.8, 2.4), '#2f2a24')]); w.add(...pin(x + s * 3, T + 22.5, z + c * 3, 3.6)); } }
  // the central tower: an octagon with tall windows, a smaller one over it, the dome, and the figure
  { const [x, z] = TEMPLE, oct = (r, y0, y1, s) => walls(w, Array.from({ length: 8 }, (_, k) => { const t = FACING + Math.PI / 8 + k * Math.PI / 4; return [x + Math.sin(t) * r, z + Math.cos(t) * r]; }), s, y0, y1);
    const l = lantern(), h = top - 7.5, y1 = T + 17 + (h - T - 17) * .55, y2 = T + 17 + (h - T - 17) * .76; oct(7, eave, y1, l); w.add(drum(7.7, 7.7, .6, x, y1, z, '#ddd4c0', 8, FACING + Math.PI / 8));
    oct(4.6, y1, y2, l); w.add(drum(5.2, 5.2, .5, x, y2, z, '#ddd4c0', 8, FACING + Math.PI / 8), cap(4.4, (h - y2) * .72, x, y2 + .5, z, SLATE, 8), drum(1.7, 1.3, (h - y2) * .28, x, y2 + (h - y2) * .72, z, PALE, 8), drum(1.5, 1.5, .4, x, h - .4, z, '#ddd4c0', 8), ...figure(7.5, x, h, z, BRONZE).map(g => g.translate(-x, 0, -z).rotateY(FACING).translate(x, 0, z)));
    for (let k = 0; k < 8; k++) { const t = FACING + Math.PI / 8 + k * Math.PI / 4, s = Math.sin(t), c = Math.cos(t); w.add(...pin(x + s * 7.4, y1, z + c * 7.4, 7), ...pin(x + s * 4.9, y2, z + c * 4.9, 4.6), rod([x + s * 7.2, y1 + 2.5, z + c * 7.2], [x + s * 4.5, y1 + 6, z + c * 4.5], .25, SHADE, .25, 5)); } }
}
/* The rides: each is drawn with its square, at heights over the sea, `up` giving them from the ground under it. */
const ride = (g, [x, z], draw) => { const w = new Work([], 0), inner = new THREE.Group(); draw(w, x, z, H(x, z)); w.done(inner); inner.position.y = -H(x, z); g.add(inner); };
/** A square lattice beam from a to b, `r` half as wide. */
const lattice = (a, b, r, r1, c, t = .12) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), u = new THREE.Vector3(0, 0, 1).cross(d).lengthSq() < 1e-6 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1).cross(d).normalize(), v = d.clone().cross(u).normalize(), n = Math.max(3, Math.round(d.length() / Math.max(1.6, r * 2))), P = [];
  const at = (k, i) => { const s = r + (r1 - r) * i / n, q = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k % 4]; return A.clone().addScaledVector(d, i / n).addScaledVector(u, q[0] * s).addScaledVector(v, q[1] * s).toArray(); };
  for (let k = 0; k < 4; k++) { P.push(rod(at(k, 0), at(k, n), t, c, t, 4)); for (let i = 0; i < n; i++) P.push(rod(at(k, i), at(k + 1, i + 1), t * .5, c, t * .5, 3), rod(at(k, i), at(k + 1, i), t * .5, c, t * .5, 3)); }
  return P; };
/** The Talaia, 1921: a long lattice arm on a steel trestle that lifts a round basket 50 m. Drawn raised. */
export const talaia = { x: TALAIA[0], z: TALAIA[1], build: g => ride(g, TALAIA, (w, x, z, y) => {
  const steel = '#d9dbd8', pivot = [x, y + 13, z], end = [x + 17, y + 47, z + 10], tail = [x - 7, y - 1 + 5, z - 4];
  for (const [a, b] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) w.add(...lattice([x + a, y - 4, z + b], [x + a * .15, y + 13, z + b * .15], .35, .25, '#b33a2c', .12));
  w.add(box(3, 1.2, 3, x, y + 13, z, '#8d2f24'), ...lattice(tail, pivot, .7, 1.1, steel), ...lattice(pivot, end, 1.1, .45, steel, .14), box(3.4, 3, 3.4, tail[0], tail[1], tail[2], '#5c6064'));
  w.add(rod([end[0], end[1], end[2]], [end[0], end[1] + 1.2, end[2]], .25, '#444', .25, 6), drum(2.6, 2.6, .25, end[0], end[1] + .6, end[2], '#d8b64a', 16), drum(2.9, .15, 1.3, end[0], end[1] + 3.6, end[2], '#c0392b', 16));
  for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2, a = end[0] + Math.sin(t) * 2.5, b = end[2] + Math.cos(t) * 2.5; w.add(rod([a, end[1] + .8, b], [a, end[1] + 1.9, b], .05, '#eee', .05, 4), rod([a, end[1] + 1.9, b], [end[0] + Math.sin(t + .39) * 2.5, end[1] + 1.9, end[2] + Math.cos(t + .39) * 2.5], .06, '#eee', .06, 4)); if (k % 4 === 0) w.add(rod([a, end[1] + .8, b], [a, end[1] + 3.6, b], .07, '#eee', .07, 4)); }
}) };
/** The Avió, 1928: a red monoplane with its own propeller, flown round a tower on an arm. */
export const avio = { x: AVIO[0], z: AVIO[1], build: g => ride(g, AVIO, (w, x, z, y) => {
  const RED = '#c22a1e', H1 = y + 14; w.add(drum(3, 2.6, 4, x, y - 3, z, '#9a8f7d', 8), ...lattice([x, y + 1, z], [x, H1, z], 1.5, .8, '#8f959a', .16), drum(1.4, .2, 2, x, H1 + .6, z, '#b3402f', 8));
  const px = x + 15, pz = z, py = y + 10; w.add(...lattice([x, H1, z], [px, H1, pz], .55, .3, '#8f959a', .1), rod([x - 5, H1, z], [x, H1, z], .3, '#8f959a'), box(1.8, 1.8, 1.8, x - 5.5, H1, z, '#5c6064'));
  for (const e of [-1.6, 1.6]) w.add(rod([px, H1, pz], [px, py + 1.3, pz + e], .07, '#333', .07, 4));
  // the plane heads along the circle: nose to -z
  const tube = (r0, r1, l, at, c) => tint(new THREE.CylinderGeometry(r1, r0, l, 12).rotateX(-Math.PI / 2).translate(px, py, pz + at), c);
  w.add(tube(1.15, 1.15, 4.6, 0, RED), tube(.3, 1.15, 4, 4.3, RED), tube(1.15, .7, 1.4, -3, '#b9bcbe'), box(14, .28, 2.3, px, py + 1.3, pz - .6, RED), box(4.6, .18, 1.2, px, py + .2, pz + 6, RED), box(.18, 1.9, 1.3, px, py + 1.1, pz + 5.8, RED), box(.22, 3, .1, px, py, pz - 3.75, '#3a2a1a'), ball(.3, px, py, pz - 3.8, '#d5d5d5'));
  for (let k = 0; k < 5; k++) for (const e of [-1, 1]) w.add(box(.1, .55, .6, px + e * 1.13, py + .25, pz - 2 + k, '#f3e9c9'));
  for (const e of [-1, 1]) w.add(rod([px + e * .7, py - .8, pz - 1], [px + e * 1.6, py - 2, pz - 1], .08, '#444', .08, 4), tint(new THREE.CylinderGeometry(.5, .5, .25, 12).rotateZ(Math.PI / 2).translate(px + e * 1.7, py - 2, pz - 1), '#222'), rod([px + e * 3.5, py + 1.2, pz - .6], [px + e * 1, py - .4, pz - .6], .07, '#ddd', .07, 4));
}) };
/** The big wheel with its coloured cabins (the Giradabo, 2014). */
export const wheel = { x: WHEEL[0], z: WHEEL[1], build: g => ride(g, WHEEL, (w, x, z, y) => {
  const R = 13, C = y + R + 4, c = Math.cos(-.5), s = Math.sin(-.5), at = (a, h, d = 0) => [x + a * c + d * s, h, z - a * s + d * c], W = '#eceeee', colors = ['#d7372f', '#f0a21e', '#f2d21b', '#4a9b4a', '#2f74b5', '#8a4b9c'];
  for (const d of [-2.2, 2.2]) { for (const a of [-8, 8]) w.add(rod(at(a, y - 4, d * 2.2), at(0, C, d), .35, '#3e6fa8', .3, 6)); for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2, u = (k + 1) / 24 * Math.PI * 2; w.add(rod(at(Math.sin(t) * R, C + Math.cos(t) * R, d * .5), at(Math.sin(u) * R, C + Math.cos(u) * R, d * .5), .18, W, .18, 4)); if (!(k % 2)) w.add(rod(at(0, C, d * .5), at(Math.sin(t) * R, C + Math.cos(t) * R, d * .5), .07, W, .07, 4)); } }
  w.add(rod(at(0, C, -2.6), at(0, C, 2.6), .6, '#c8ccce', .6, 8));
  for (let k = 0; k < 18; k++) { const t = k / 18 * Math.PI * 2, [a, h, b] = at(Math.sin(t) * R, C + Math.cos(t) * R); w.add(drum(.95, .95, 1.1, a, h - 2.2, b, colors[k % 6], 8), cap(1.05, .5, a, h - .35, b, colors[k % 6], 8), rod([a, h - 1.1, b], [a, h, b], .06, '#555', .06, 4)); }
  w.add(box(9, .6, 6, x, y + .3, z, '#8b8f91'));
}) };
/** The Muntanya Russa: red rails on white posts, over the mapped line. */
export const coaster = { x: -3420, z: -4540, build: g => ride(g, [-3420, -4540], w => {
  for (const line of TRACKS) { const pts = []; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], [c, d] = line[i + 1], n = Math.ceil(Math.hypot(c - a, d - b) / 6); for (let k = 0; k < n; k++) pts.push([a + (c - a) * k / n, b + (d - b) * k / n]); } pts.push(line.at(-1));
    let Y = pts.map(([x, z], i) => H(x, z) + 3.5 + 2.5 * Math.sin(i * .23)); for (let r = 0; r < 6; r++) Y = Y.map((y, i) => (y * 2 + (Y[i - 1] ?? y) + (Y[i + 1] ?? y)) / 4);
    Y = Y.map((y, i) => Math.max(y, H(...pts[i]) + 1.2));
    for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l * .55, nz = (c - a) / l * .55; for (const e of [-1, 1]) w.add(rod([a + e * nx, Y[i], b + e * nz], [c + e * nx, Y[i + 1], d + e * nz], .11, '#c1281d', .11, 5)); w.add(rod([a - nx, Y[i] - .1, b - nz], [a + nx, Y[i] - .1, b + nz], .08, '#555a5e', .08, 4), rod([a, Y[i] - .15, b], [a, H(a, b) - 1, b], .16, '#dfe1e0', .16, 5)); } }
}) };
export const PIECE = { spots: [talaia, avio, wheel, coaster] };
