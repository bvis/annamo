import { THREE } from '../shared/util.js';
import { pair } from './light.js';
import { COLUMNS, HALL, LINK, UP, liftAt } from './plan.js';
import { booth, column, drinks, faces, hung, machines, post, stand } from './fittings.js';
/* The hall over the end of the platforms: gates, ticket machines, and the stairs to the street. */
const D = [1, -1], H = HALL.wide;
/** `h` is what its parts share: y0 and y1 are its floor and ceiling, x0 and x1 its ends, `mid` is where it is seen from. */
export function drawHall(c, e) {
  const { p: { far, end, top }, spec: { room } } = c, x0 = e * far, x1 = e * end, y1 = top + HALL.high, black = room.roof === 'black', [a, b] = pair(x0, x1);
  const h = { ...c, e, x0, x1, y0: top, y1, room, black, dark: black ? '#3a3b3d' : '#cfd1d0', mid: [(x0 + x1) / 2, top + 1.3, 0],
    lamps: [-5, 0, 5].map(c => ({ along: 'x', a: a + .6, b: b - .6, y: y1 - .12, c, power: black ? .74 : .62 })), posts: c.p.blocks.filter(b => b.gate === e),
    x: v => e * (far + v) }; // v metres into the hall
  c.K.under(h.lamps, black ? .27 : .4); shell(h); pillars(h); gateBeam(h); guideStrips(h);
  stand(c.K, c.M, h.x(8), top, 0, c.S.at.net, e);
  towardsPlatforms(h); wall(h, [x1, top, -H], [0, 0, 2 * H]); maps(h);
  for (const d of D) side(h, d);
  furnish(h, c.p.exits.find(k => k.e === e && k.kind === 'lift'));
}
/** Floor, ceiling, tubes and vents. */
function shell({ K, M, e, p: { far }, x0, x1, y0, y1, mid, lamps }) {
  const long = x1 - x0, uv = [0, 0, Math.abs(long), 2 * H]; K.sheet(M.hall, [x0, y0, -H], [long, 0, 0], [0, 0, 2 * H], { to: mid, uv }); K.sheet(M.roof, [x0, y1, -H], [long, 0, 0], [0, 0, 2 * H], { to: mid, uv });
  for (const l of lamps) { K.block(M.plain, l.a - .05, l.y + .03, l.c - .13, l.b + .05, y1, l.c + .13, { color: '#333638', skip: '+y', step: 2 }); for (let x = l.a; x < l.b - .4; x += 1.26) K.block(M.glow, x, l.y, l.c - .09, Math.min(l.b, x + 1.21), l.y + .04, l.c + .09, { glow: .8, step: 9, skip: '+y' }); }
  for (const c of [-6.6, -2.6, 2.6, 6.6]) for (let k = 0; k < 3; k++) { const x = e * (far + 5.6 + k * 3.4); K.sheet(M.faces, [x - .45, y1 - .006, c - .27], [.9, 0, 0], [0, 0, .54], { to: mid, uv: faces().at.vent }); }
}
/** A piece of wall from corner o along u: tiles, a rail over them, and plain up to the ceiling. */
function wall({ K, M, mid, room, dark }, o, u) {
  const y = 2.2, s = Math.hypot(...u), r = [o[0], o[1] + y, o[2]], n = [mid[0] - o[0], 0, mid[2] - o[2]], f = Math.abs(u[0]) > .1 ? [0, 0, Math.sign(n[2]) * .012] : [Math.sign(n[0]) * .012, 0, 0];
  K.sheet(M.tile, o, u, [0, y, 0], { to: mid, uv: [0, 0, s, y], step: 1 }); K.sheet(M.plain, r, u, [0, .1, 0], { to: mid, color: room.trim }); K.sheet(M.plain, [r[0], r[1] + .1, r[2]], u, [0, HALL.high - y - .1, 0], { to: mid, color: dark });
  if (s > .2) K.sheet(M.plain, [o[0] + f[0], o[1], o[2] + f[2]], u, [0, .11, 0], { to: mid, color: '#4d5254' });
}
/** Over an opening that begins at corner o. */
const lintel = ({ K, M, y0, mid, dark }, x, z, u) => K.sheet(M.plain, [x, y0 + 2.4, z], u, [0, HALL.high - 2.4, 0], { to: mid, color: dark });
/** Columns, and a beam from one to the other. */
function pillars({ K, M, x: at, y0, y1, room, dark, black }) {
  for (const [x, z] of COLUMNS) {
    const X = at(x);
    for (const d of D) if (room.pier && x > 10) { K.block(M.steel, X - .25, y0, d * z - .25, X + .25, y1 - .2, d * z + .25, { skip: '-y+y', step: .7 }); K.block(M.plain, X - .26, y0, d * z - .26, X + .26, y0 + .1, d * z + .26, { color: '#2c2f31', skip: '-y' }); } else column(K, M, X, y0, y1 - .2, d * z, .25, room.column);
    K.block(M.plain, X - .22, y1 - .2, -H, X + .22, y1, H, { color: dark, skip: '+y', step: 1.6 });
    if (black) for (const s of D) for (let q = -H; q < H - .1; q += 2) K.sheet(M.faces, [X + s * .223, y1 - .2, q], [0, 0, 2], [0, .07, 0], { to: [X + s * 9, y0, q], uv: faces().at.hazard });
  }
}
/** The beam over the gates says which lanes lead in. */
function gateBeam({ K, M, e, x, y0, y1, posts }) {
  const G = x(HALL.lane); K.block(M.plain, G - .1, y0 + 2.28, -H, G + .1, y1, H, { color: '#1b1d1e', skip: '+y', step: 2 });
  for (const s of D) {
    const [a, b] = pair(G + s * .1, G + s * .13); K.block(M.glow, a, y0 + 2.6, -H + .1, b, y0 + 2.63, H - .1, { glow: .7, step: 9 });
    posts.slice(0, -1).forEach((b, i) => { const c = (b.z1 + posts[i + 1].z0) / 2, wing = i >= posts.length / 2, way = (s === e) !== wing; K.sheet(M.faces, [G + s * .104, y0 + 2.33, c + s * .1], [0, 0, -s * .2], [0, .2, 0], { to: [G + s * 9, y0, c], uv: faces().at[way ? 'go' : 'no'], glow: 1.1 }); });
  }
}
/** A grooved strip from the stairs through the gates, for whoever finds the way with a stick. */
function guideStrips({ K, M, e, p: { lane, far }, x, y0, mid }) {
  const a = x(.3), b = e * (far + HALL.lane + 2.4), wide = 2 * lane + 1.8;
  for (const d of D) K.sheet(M.guide, [a, y0 + .004, d * (lane + .7) - .2], [b - a, 0, 0], [0, 0, .4], { to: mid, uv: [0, 0, Math.abs(b - a) / .4, 1] });
  K.sheet(M.guide, [b - .2, y0 + .004, -lane - .9], [.4, 0, 0], [0, 0, wide], { to: mid, uv: [0, 0, 1, wide / .4] });
}
/** The wall towards the platforms, with its two openings. */
function towardsPlatforms(h) {
  const { K, M, S, e, p: { lane, shut }, x0, y0 } = h;
  for (const [a, b] of [[-H, -shut], [-lane, lane], [shut, H]]) wall(h, [x0, y0, a], [0, 0, b - a]);
  for (const d of D) { lintel(h, x0, d * lane, [0, 0, d * (shut - lane)]); hung(K, M, S.at['to' + (d > 0 ? 0 : 1)], x0 + e * .1, y0 + 2.4, d * (lane + shut) / 2, 3, .24, -e, { mat: M.signs }); }
}
/** The net and the streets around, between the openings. */
function maps({ K, M, S, e, x0, y0, mid }) {
  const [a, b] = pair(x0, x0 + e * .035);
  for (const [key, z] of [['net', -.95], ['near', .95]]) { K.block(M.plain, a, y0 + .57, z - .85, b, y0 + 1.81, z + .85, { color: '#17191b', step: .8 }); K.sheet(M.signs, [x0 + e * .04, y0 + .62, z + e * .8], [0, 0, -e * 1.6], [0, 1.14, 0], { to: mid, uv: S.at[key] }); }
}
/** The wall on side d, with the way to another line and the stairs to the street where there are any. */
function side(h, d) {
  const { K, M, S, e, p, x0, x1, x, y0, mid } = h, z = d * H, link = p.links.findIndex(l => l.e === e && l.d === d), exit = p.exits.findIndex(k => k.e === e && k.d === d && k.kind === 'stairs');
  const s = link < 0 ? x0 : x(LINK.b), a = x(UP.a), b = x(UP.b); // s: where the wall begins
  if (link >= 0) passageTo(h, d, link);
  if (exit < 0) { wall(h, [s, y0, z], [x1 - s, 0, 0]); return; }
  wall(h, [s, y0, z], [a - s, 0, 0]); wall(h, [b, y0, z], [x1 - b, 0, 0]); lintel(h, a, z, [b - a, 0, 0]);
  K.sheet(M.signs, [(a + b) / 2 + d * 1.6, y0 + 2.42, z - d * .05], [-d * 3.2, 0, 0], [0, .16, 0], { to: mid, uv: S.at['exit' + exit], glow: 1.1 });
  toStreet(h, d);
}
/** The passage to another line. */
function passageTo(h, d, l) {
  const { K, M, S, p, x0, x, y0, mid, lid, lamps } = h, z = d * H, z2 = d * (H + LINK.run + 1), a = x(LINK.a), b = x(LINK.b), C = (a + b) / 2, to = [C, y0 + 1, z], [lo, hi] = pair(a, b);
  lintel(h, x0, z, [b - x0, 0, 0]); K.sheet(M.signs, [C + d * 1.1, y0 + 2.12, z - d * .05], [-d * 2.2, 0, 0], [0, .27, 0], { to: mid, uv: S.at['link' + l], glow: 1.1 });
  K.under([{ along: 'x', a: lo, b: hi, c: z + d * 2, y: y0 + 2.35, power: .7 }], .4);
  K.sheet(M.hall, [a, y0, z], [b - a, 0, 0], [0, 0, z2 - z], { to: [C, 99, z], uv: [0, 0, 2.3, 6] }); K.sheet(M.plain, [a, y0 + 2.4, z], [b - a, 0, 0], [0, 0, z2 - z], { to: [C, y0, z], color: lid });
  for (const x of [a, b]) { K.sheet(M.tile, [x, y0, z], [0, 0, z2 - z], [0, 2.4, 0], { to, uv: [0, 0, 6, 2.4] }); K.sheet(M.plain, [x + (C > x ? .01 : -.01), y0 + 1.2, z], [0, 0, z2 - z], [0, .3, 0], { to, color: p.links[l].line.color }); }
  K.sheet(M.tile, [a, y0, z2], [b - a, 0, 0], [0, 2.4, 0], { to, uv: [0, 0, 2.3, 2.4] }); K.under(lamps, .4);
}
/** The stairs to the street, with a piece of sky at their end. */
function toStreet({ K, M, x, y0, lid, group, lamps }, d) {
  const z = d * H, z2 = d * (H + UP.run), a = x(UP.a), b = x(UP.b), C = (a + b) / 2, [lo, hi] = pair(a, b), up = q => y0 + (Math.abs(q) - H) / UP.run * UP.rise, line = (x, y) => Array.from({ length: 9 }, (_, i) => { const q = z + (z2 - z) * i / 8; return [x, up(q) + y, q]; });
  K.under([0, 1, 2].map(i => { const c = z + (z2 - z) * (i + .5) / 3; return { along: 'x', a: lo, b: hi, c, y: up(c) + 2.35, power: .5 }; }), .45);
  for (const x of [a, b]) K.web(M.tile, line(x, -.2), line(x, 2.4), 3, { to: [C, y0 + 1, z], uv: (i, j, q) => [q[2], q[1]] });
  K.web(M.plain, line(a, 2.4), line(b, 2.4), 2, { to: [C, y0, z], color: lid });
  const n = 20, rise = UP.rise / n, w = (z2 - z) / n, u = [b - a, 0, 0];
  for (let i = 0; i < n; i++) { const q = z + (z2 - z) * i / n, y = y0 + rise * (i + 1); K.sheet(M.hall, [a, y0 + rise * i, q], u, [0, rise, 0], { to: [C, y0 + 1, 0], color: '#a9a69c' }); K.sheet(M.hall, [a, y, q], u, [0, 0, w], { to: [C, 99, q], uv: [0, 0, 3, .3] }); K.sheet(M.plain, [a, y + .003, q], u, [0, 0, w * .16], { to: [C, 99, q], color: '#2b2c2e' }); }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(UP.b - UP.a, 2.6), group.userData.sky ??= new THREE.MeshBasicMaterial({ color: '#cfe0ee' })); sky.position.set(C, y0 + UP.rise + 1.1, z2); if (d > 0) sky.rotation.y = Math.PI; group.add(sky); K.under(lamps, .4);
}
/** The lift's doors, ticket machines, the booth, drinks, the posts of the gates. */
function furnish({ K, M, S, e, p, x, x1, y0, mid, posts }, lift) {
  const at = lift && liftAt(p, lift);
  if (lift) {
    const [a, b] = pair(x1, x1 - e * .07), color = '#a4aaad'; K.sheet(M.signs, [x1 - e * .03, y0, at - e * .95], [0, 0, e * 1.9], [0, 2.2, 0], { to: mid, uv: S.at.doors });
    for (const s of D) K.block(M.plain, a, y0, at + s * 1.02 - .07, b, y0 + 2.33, at + s * 1.02 + .07, { color, skip: '-y' }); K.block(M.plain, a, y0 + 2.2, at - .95, b, y0 + 2.33, at + .95, { color });
  }
  machines(K, M, x1, y0, e); booth(K, M, x1, y0, -(lift ? Math.sign(at) : 1) * 4.6, e); drinks(K, M, x(12.92), y0, H, 1);
  posts.forEach((b, i) => post(K, M, b, i >= posts.length / 2, y0, e));
}
