import { Sheet, GLASS, THREE, box, ball, rod, tint, drum, cap, spire, flat } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { FLIGHTS, PALACE, frame, profile } from './steps.js';
import { once } from '../../../src/landmarks/once.js';
/* The Palau Nacional of 1929, home of the MNAC. Plan from the city's map, in metres from under the great dome: `a` to the right as one
   faces the front, `d` towards Plaça d'Espanya. Heights and dress by eye. */
const S = '#cfbd98', T = '#dccdaa', R = '#b9a582', LEAD = '#8b8779', TILE = '#a8785c', DARK = '#3b3630', BAY = 7.2;
/** One bay of the long walls: rough stone below, a tall window under a pediment, a relief, and the great cornice. */
const bay = once(() => {
  const s = new Sheet(BAY, 19, 60); s.tall = true; s.stone(S, 1.2, .5, 'rgba(80,60,30,.22)', 0, 0, BAY, 19, .06).stone('#c0ad87', 1.5, .74, 'rgba(60,42,20,.5)', 0, 0, BAY, 5.2, .1);
  s.win(2.5, 1.4, 2.2, 2.3, { edge: '#d8c8a4', rim: .3, cols: 3, rows: 2 }).band(5.1, .45, T);
  s.r(1.9, 6.2, 3.4, .4, T).win(2.4, 6.6, 2.4, 5.1, { top: 'round', edge: T, rim: .42, cols: 2, rows: 4 }).r(1.6, 12.3, 4, .35, T).shape([[1.5, 12.65], [3.6, 13.8], [5.7, 12.65]], T).shape([[2.2, 12.75], [3.6, 13.5], [5, 12.75]], R);
  s.r(2.2, 14.3, 2.8, 1, R).r(2.35, 14.42, 2.5, .76, T); for (let i = 0; i < 5; i++) s.disc(2.65 + i * .48, 14.8, .18, R);
  return s.band(15.9, .4, T).band(17.6, .5, T, .6).band(18.5, .5, T);
});
/** The same wall where nothing opens: a niche with its figure. */
const niche = once(() => {
  const s = new Sheet(BAY, 19, 50); s.stone(S, 1.2, .5, 'rgba(80,60,30,.22)', 0, 0, BAY, 19, .06).stone('#c0ad87', 1.5, .74, 'rgba(60,42,20,.5)', 0, 0, BAY, 5.2, .1).band(5.1, .45, T);
  s.fill(2.2, 6.4, 2.8, 6, 'round', T).fill(2.55, 6.8, 2.1, 5.2, 'round', '#94815f').shape([[3.1, 7], [3.25, 9.8], [3.35, 10.6], [3.85, 10.6], [3.95, 9.8], [4.1, 7]], T).disc(3.6, 11, .34, T);
  return s.band(15.9, .4, T).band(17.6, .5, T, .6).band(18.5, .5, T);
});
const rail = once(() => { const s = new Sheet(3, 1.3, 60); s.r(0, 0, 3, 1.3, '#8d7b5b').r(0, 0, 3, .22, T).r(0, 1.05, 3, .25, T).r(0, 0, .36, 1.3, T); for (let i = 0; i < 6; i++) { const x = .62 + i * .42; s.r(x - .06, .2, .12, .9, T).disc(x, .48, .12, T); } return s; });
const arcade = once(() => { const s = new Sheet(6, 8, 50); s.r(0, 0, 6, 8, S).r(0, 0, .5, 8, T).r(5.5, 0, .5, 8, T); s.win(1.6, 1.4, 2.8, 5, { top: 'round', edge: T, rim: .35, cols: 3, rows: 4 }); return s.band(7.4, .5, T, .5); });
const portal = once(() => {
  const s = new Sheet(22, 23, 48); s.stone(S, 1.3, .55, 'rgba(80,60,30,.24)', 0, 0, 22, 23, .06).stone('#c0ad87', 1.6, .8, 'rgba(60,42,20,.5)', 0, 0, 22, 6.2, .1);
  for (const x of [2.1, 9.1, 16.1]) s.fill(x - .5, 0, 4.8, 5.5, 'round', T).fill(x, 0, 3.8, 5, 'round', '#2b231b').win(x + .3, 0, 3.2, 4.6, { top: 'round', edge: null, cols: 2, rows: 4, bar: '#5d4026' });
  s.band(6.1, .6, T, .8).win(8, 7.6, 6, 9.4, { top: 'round', edge: T, rim: .6, cols: 4, rows: 6 }); for (const x of [2.6, 16.8]) s.win(x, 8, 2.6, 5, { edge: T, rim: .35, cols: 2, rows: 4 }).shape([[x - .7, 13.6], [x + 1.3, 15], [x + 3.3, 13.6]], T);
  return s.band(19.4, .7, T, .7).band(21.6, .5, T);
});
/** A stretch of wall: its bays, the paired pilasters between them, cornice and balustrade. */
function wall(w, a, d, turn, L, { h = 19, sheet = bay(), top = true, y = 0 } = {}) {
  const F = frame(PALACE, a, d, turn), n = Math.max(1, Math.round(L / BAY)), B = L / n, k = h / 19, P = [];
  w.hang(F, sheet, -L / 2, L / 2, y, y + h, .03, [0, 0, n, 1]).hang(F, sheet, -L / 2, L / 2, y - 9, y, .03, [0, 0, .02, .02]);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = -L / 2 + i * B + s * .68; if (Math.abs(x) > L / 2 - .3) continue; P.push(box(.86, 10.2 * k, .4, x, y + 10.5 * k, .2, T), box(1.1, .5, .55, x, y + 5.7 * k, .25, R), box(1.12, .7, .55, x, y + 15.4 * k, .25, '#e4d7b6')); }
  P.push(box(L + .7, .55, .9, 0, y + 16.2 * k, .25, T), box(L + 1.5, .6, 1.5, 0, y + h - .3, .3, T)); w.put(F, P); if (top) parapet(w, F, L, y + h);
}
function parapet(w, F, L, y, z = .2) {
  const n = Math.max(1, Math.round(L / 3)), P = [box(L, 1.3, .3, 0, y + .65, z - .2, R), box(L + .2, .18, .55, 0, y + 1.38, z - .15, T)]; w.hang(F, rail(), -L / 2, L / 2, y, y + 1.3, z, [0, 0, n, 1]);
  for (let i = 0; i <= n; i += 3) { const x = Math.min(L / 2, -L / 2 + i * L / n); P.push(drum(.18, .42, .7, x, y + 1.45, z - .15, T, 8), drum(.42, .1, .5, x, y + 2.15, z - .15, T, 8)); } w.put(F, P);
}
const column = (x, y, z, h, r) => [drum(r * 1.5, r * 1.35, h * .06, x, y, z, R, 12), drum(r, r * .86, h * .84, x, y + h * .06, z, T, 14), drum(r * .9, r * 1.6, h * .1, x, y + h * .9, z, '#e4d7b6', 10)];
const figure = (x, y, z, k = 1) => [drum(.62 * k, .3 * k, 2.1 * k, x, y, z, '#d9cca8', 7), ball(.3 * k, x, y + 2.35 * k, z, '#d9cca8')];
/** A dome on its ring, with ribs that meet under a lantern. */
function dome(P, r, h, x, y, z, ribs, lantern) {
  P.push(cap(r, h, x, y, z, LEAD, 40)); const at = (a, t) => [x + Math.sin(a) * r * 1.012 * Math.cos(t), y + h * 1.012 * Math.sin(t), z + Math.cos(a) * r * 1.012 * Math.cos(t)];
  for (let i = 0; i < ribs; i++) { const a = i / ribs * Math.PI * 2; for (let k = 0; k < 7; k++) P.push(rod(at(a, k / 7 * 1.42), at(a, (k + 1) / 7 * 1.42), r * .032, '#a39d8c', r * .032, 5)); }
  const q = lantern, Y = y + h * .97; P.push(drum(q * 1.5, q * 1.4, q * .3, x, Y, z, T, 16), drum(q, q * .95, q * 1.7, x, Y + q * .3, z, DARK, 12)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.push(drum(q * .16, q * .14, q * 1.7, x + Math.sin(a) * q * 1.1, Y + q * .3, z + Math.cos(a) * q * 1.1, T, 6)); }
  P.push(drum(q * 1.35, q * 1.3, q * .25, x, Y + q * 2, z, T, 16), cap(q * 1.15, q * 1.05, x, Y + q * 2.25, z, LEAD, 14), spire(q * .16, q * 1.5, x, Y + q * 3.2, z, '#8a7a4c'), ball(q * .2, x, Y + q * 3.6, z, '#a3905a'));
}
/** One of the four towers round the great hall, after the towers of Santiago: a plain shaft, an open belfry, an eight-sided top. */
function tower(P, a, d) {
  const z = d; P.push(box(11.8, 40, 11.8, a, 11, z, S), box(12.8, .8, 12.8, a, 30.9, z, T), box(12.2, .5, 12.2, a, 21, z, T));
  for (const k of [0, 1, 2, 3]) { const c = Math.round(Math.cos(k * Math.PI / 2)), s = Math.round(Math.sin(k * Math.PI / 2)), Q = (u, y, v, W, h, D, C) => P.push(box(c ? W : D, h, c ? D : W, a + u * c + v * s, y, z - u * s + v * c, C));
    for (const u of [-5.1, -2.2, 2.2, 5.1]) Q(u, 26, 5.95, .9, 9.2, .4, T); Q(0, 26, 5.92, 1.6, 4.4, .16, DARK); Q(0, 28.6, 5.98, 2.4, .4, .4, T); for (const u of [-3.7, 3.7]) Q(u, 26, 5.92, 1.1, 5, .12, R);
    for (const u of [-2.8, 0, 2.8]) Q(u, 34.6, 4.35, 1.6, 4.6, .3, DARK); for (const u of [-4.2, -1.4, 1.4, 4.2]) Q(u, 34.4, 4.55, .75, 6.2, .75, T); }
  for (const i of [-1, 1]) for (const j of [-1, 1]) P.push(drum(.7, .5, 2.2, a + i * 5.2, 31.3, z + j * 5.2, T, 8), spire(.7, 2.4, a + i * 5.2, 33.5, z + j * 5.2, T));
  P.push(box(8.6, 6.8, 8.6, a, 34.6, z, S), box(10, .7, 10, a, 38, z, T)); for (const i of [-1, 1]) for (const j of [-1, 1]) P.push(ball(.55, a + i * 4.4, 39, z + j * 4.4, T, 1, 1.5, 1));
  P.push(drum(3.9, 3.8, 3.6, a, 38.3, z, S, 8, Math.PI / 8), drum(4.4, 4.4, .5, a, 41.9, z, T, 8, Math.PI / 8)); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; P.push(tint(new THREE.BoxGeometry(1, 2.4, .2).rotateY(t).translate(a + Math.sin(t) * 3.62, 40, z + Math.cos(t) * 3.62), DARK)); }
  dome(P, 3.9, 3.9, a, 42.3, z, 8, .95);
}
/** The great hall is an oval: arched windows all round, then a shallow shell. */
function hall(w) {
  const N = 72, at = (i, k, y) => { const t = i / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), p = frame(PALACE, .5 + 41.4 * k * Math.sign(c) * Math.abs(c) ** .72, -52 + 27.6 * k * Math.sign(s) * Math.abs(s) ** .72); return [p.x, y, p.z]; };
  const n = (p, q, r) => new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).cross(new THREE.Vector3(...r).sub(new THREE.Vector3(...p))).normalize().toArray();
  const rows = [[1, 18], [1, 25.6], [1.018, 25.6], [1.018, 26.6], [.985, 26.6]]; for (let k = 1; k <= 7; k++) rows.push([.985 * Math.cos(k / 7 * Math.PI / 2), 26.6 + 6.4 * Math.sin(k / 7 * Math.PI / 2)]);
  let u = 0; for (let i = 0; i < N; i++) for (let k = 0, len = 0; k < rows.length - 1; k++) {
    const q = [at(i, ...rows[k]), at(i + 1, ...rows[k]), at(i + 1, ...rows[k + 1]), at(i, ...rows[k + 1])]; let m = n(q[0], q[1], q[3]); if (Math.hypot(...m) < .5) m = n(q[0], q[1], q[2]);
    if (k === rows.length - 2) q.splice(3, 1); if (m[1] < 0 || (k === 0 && (m[0] * (q[0][0] - PALACE.x + 23) + m[2] * (q[0][2] - PALACE.z - 47)) < 0)) { m = m.map(v => -v); q.reverse(); }
    if (!k) { len = Math.hypot(q[1][0] - q[0][0], q[1][2] - q[0][2]) / 6; const f = q[0][1] < q[1][1]; void f; const lo = [at(i, 1, 18), at(i + 1, 1, 18), at(i + 1, 1, 25.6), at(i, 1, 25.6)]; w.tri(arcade(), lo, [[u, 0], [u + len, 0], [u + len, 1], [u, 1]], m); u += len; } else w.add(flat(q, m, k < 4 ? T : i % 6 ? LEAD : '#9d988a'));
  }
}
/** Two flights of steps go down the hill beside the falling water, between low walls. */
function stairs(w) {
  for (const f of FLIGHTS.slice(0, 2)) {
    const y = profile(f), P = []; let d0 = 0, level = y[0];
    for (let i = 1; i < y.length; i++) if (level - y[i] > .16 || i === y.length - 1) { const d = i * .5; P.push(box(f.w, .9, d - d0, 0, level - .47, (d + d0) / 2, Math.round(d0) % 2 ? '#cfc2a4' : '#c8ba9a')); d0 = d; level = y[i]; }
    for (const s of [-1, 1]) for (let i = 0; i + 8 < y.length; i += 8) { const x = s * (f.w / 2 + .3), a = y[i], b = y[i + 8], g = box(.55, 1.5, 4.02, 0, 0, 0, T), q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, q.getY(k) + (q.getZ(k) < 0 ? a : b)); g.computeVertexNormals(); P.push(g.translate(x, 0, i * .5 + 2)); if (i % 24 === 0) P.push(box(1, 2.3, 1, x, a + .1, i * .5, T), drum(.25, .55, .8, x, a + 1.2, i * .5, T, 8)); }
    w.put({ ...f }, P);
  }
}
/** Pale paving over the terrace before the front, laid on the slope of the ground, and its balustrade above the gardens. */
const paving = once(() => { const s = new Sheet(6, 6, 50); s.tall = true; return s.stone('#cbbfa5', 1.5, 1.5, 'rgba(80,60,40,.25)', 0, 0, 6, 6, .05); });
function terrace(w) {
  const y = (a, d) => { const p = frame(PALACE, a, d); return [p.x, H(p.x, p.z) + .18, p.z]; };
  for (let a = -78; a < 78; a += 4) for (let d = 22; d < 47; d += 5) { const q = [y(a, d), y(a + 4, d), y(a + 4, d + 5), y(a, d + 5)], uv = [[a, d], [a + 4, d], [a + 4, d + 5], [a, d + 5]].map(v => v.map(t => t / 6)); w.tri(paving(), [q[0], q[3], q[1]], [uv[0], uv[3], uv[1]], [0, 1, 0]).tri(paving(), [q[1], q[3], q[2]], [uv[1], uv[3], uv[2]], [0, 1, 0]); }
  for (const [a0, a1] of [[-78, -26.6], [-15.4, 15.4], [26.6, 78]]) for (let a = a0; a < a1 - 1;) { const b = Math.min(a1, a + 6.4), m = y((a + b) / 2, 47); parapet(w, frame(PALACE, (a + b) / 2, 47), b - a, Math.max(y(a, 47)[1], y(b, 47)[1], m[1]) - .15, .2); a = b; }
}
export function palauNacional(w) {
  const y0 = H(PALACE.x, PALACE.z) - 1, P = [], solid = (L, h, D, a, d, c = S, y = -9) => P.push(box(L, h - y, D, a, (h + y) / 2, d, c)), Q = Math.PI / 2;
  // `lifted` holds what is measured from the floor of the palace; steps and terrace follow the ground
  const lifted = { hang: (F, s, a, b, c, d, ...r) => (w.hang(F, s, a, b, c + y0, d + y0, ...r), lifted), put: (F, p, y = 0) => (w.put(F, p, y + y0), lifted), tri: (s, p, ...r) => (w.tri(s, p.map(([x, y, z]) => [x, y + y0, z]), ...r), lifted), add: (...p) => (w.add(...p.map(g => g.translate(0, y0, 0))), lifted) }, W = (...r) => wall(lifted, ...r);
  solid(156.8, 19, 46.6, 0, .2); solid(97, 19, 70, 0, -58); solid(33.8, 19, 12, 0, -98); solid(37.4, 19, 12, 0, -109.1); solid(107, 17, 15.6, 0, -52); solid(167.6, 17.5, 17.6, 0, 0);
  for (const [L, D, a, d] of [[154, 44, 0, .2], [95, 68, 0, -58], [35, 20, 0, -104]]) P.push(box(L, .6, D, a, 19.2, d, TILE)); P.push(box(40, 3.6, 26, 0, 20.8, 10, S), box(41, .6, 27, 0, 22.8, 10, T));
  for (const s of [-1, 1]) {
    W(s * 43.3, 23.6, 0, 43.4); solid(14, 21, 60, s * 72, .3); W(s * 72, 30.4, 0, 14, { sheet: niche(), h: 21 }); W(s * 64.9, 27, -s * Q, 6.6, { sheet: niche(), h: 21 }); W(s * 78.7, 19.6, s * Q, 21, { h: 20 }); W(s * 78.7, -19.4, s * Q, 20.4, { h: 20 }); W(s * 72, -29.8, Math.PI, 14, { h: 21 });
    W(s * 84, 0, s * Q, 18, { h: 17.5 }); for (const k of [-1, 1]) W(s * 81.3, k * 9, k > 0 ? 0 : Math.PI, 5, { h: 17.5, sheet: niche() }); W(s * 57.4, -23.3, Math.PI, 15.8);
    W(s * 48.6, -33.6, s * Q, 20.6); W(s * 48.6, -77, s * Q, 32); W(s * 53.6, -52, s * Q, 15.8, { h: 17 }); W(s * 33, -93.1, Math.PI, 31.4); W(s * 17, -98, s * Q, 10, { sheet: niche() }); W(s * 18.8, -109.1, s * Q, 12);
    for (const d of [-17.4, -87.4]) tower(P, s * 42.4, d);
    P.push(drum(5.9, 5.8, 3.4, s * 72, 21, .3, S, 8, Math.PI / 8), drum(6.4, 6.4, .5, s * 72, 24.4, .3, T, 8, Math.PI / 8)); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; P.push(tint(new THREE.BoxGeometry(1.7, 2.2, .2).rotateY(t).translate(s * 72 + Math.sin(t) * 5.42, 22.7, .3 + Math.cos(t) * 5.42), DARK)); } dome(P, 5.6, 5, s * 72, 24.8, .3, 8, 1.1);
    // the wings of the frontispiece: paired columns before a niche
    solid(10.4, 23, 9, s * 16.2, 27); W(s * 16.2, 31.6, 0, 10.4, { sheet: niche(), h: 23 }); W(s * 21.5, 27.6, s * Q, 7.8, { sheet: niche(), h: 23, top: false }); for (const x of [12.2, 14.2, 18.2, 20.2]) P.push(...column(s * x, 6.4, 32.6, 12.8, .62)); P.push(box(10.8, 6.6, 2.4, s * 16.2, 3, 32.6, '#c0ad87'), box(11.2, 1.8, 2.8, s * 16.2, 20.1, 32.4, T)); for (const x of [12.6, 19.8]) P.push(...figure(s * x, 24.3, 32.2, 1.5));
  }
  W(0, -115.2, Math.PI, 37.4);
  // the frontispiece: three doors, the great window behind giant columns, an attic with the arms and its figures
  solid(22, 23, 8, 0, 26); lifted.hang(frame(PALACE, 0, 30.1), portal(), -11, 11, 0, 23, .03); for (const x of [-9.6, -7.6, -4.4, 4.4, 7.6, 9.6]) P.push(...column(x, 6.6, 31.3, 12.8, .66)); P.push(box(22, .7, 2.6, 0, 6.3, 31, T), box(22.6, 2.2, 2.4, 0, 20.4, 31, T), box(23.4, .5, 3.2, 0, 21.7, 31, '#e4d7b6'), box(16, 4.6, 5, 0, 25, 28.4, S), box(17, .6, 5.8, 0, 27.4, 28.4, T), box(8, 2.6, 4, 0, 28.8, 28.4, S), box(9, .5, 4.8, 0, 30.2, 28.4, T), ball(1.3, 0, 25.2, 31, T, 1, 1.3, .4), box(4.4, 2.4, .4, 0, 25, 31, '#e4d7b6'));
  for (const x of [-6.6, -3.2, 3.2, 6.6]) P.push(...figure(x, x * x < 20 ? 30.4 : 27.7, 29.6, 1.5)); P.push(...figure(0, 30.4, 29, 2));
  // the great dome: a square block with cut corners, a drum of paired columns, ribs and lantern
  P.push(box(27, 7.4, 27, 0, 24.6, 0, S), box(28, .8, 28, 0, 28.4, 0, T), drum(13.4, 13.2, 1.6, 0, 28.6, 0, R, 48), drum(10.9, 10.8, 9.4, 0, 30, 0, S, 48), drum(13, 13, 1, 0, 38.4, 0, T, 48), drum(11.6, 11.4, 2.2, 0, 39.4, 0, S, 48), drum(12, 12, .5, 0, 41.5, 0, T, 48));
  for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8; P.push(tint(new THREE.BoxGeometry(2.1, 5.6, .3).rotateY(t).translate(Math.sin(t) * 10.9, 34.4, Math.cos(t) * 10.9), DARK)); for (const e of [-.055, .055]) { const q = t + Math.PI / 16 + e; P.push(...column(Math.sin(q) * 12.2, 30.2, Math.cos(q) * 12.2, 8.2, .42)); } }
  dome(P, 11.2, 12.4, 0, 42, 0, 16, 2);
  for (const i of [-1, 1]) for (const j of [-1, 1]) P.push(drum(1.6, 1.4, 3.6, i * 11.6, 28.6, j * 11.6, S, 8), cap(1.6, 1.8, i * 11.6, 32.2, j * 11.6, LEAD, 10));
  lifted.put(PALACE, P); hall(lifted); terrace(w); stairs(w);
}
