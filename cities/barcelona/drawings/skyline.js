import { Work, Sheet, GLASS, solidMat, THREE, box, ball, rod, tint, hash, drum, cap, spire, flat } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { palauNacional } from './palace.js';
import { COLUMN, columbus } from './colom.js';
import { temple } from './tibidabo.js';
import { sebastia, jaume, line } from './teleferic.js';
import { tower as glories, foot } from './glories.js';
import { chimney, turbines } from './xemeneies.js';
import { petroli } from './petroli.js';
import { boats, marina } from './marina.js';
import { XEMENEIES, GLORIES, ARTS, MAPFRE, FISH, VELA, JORDI, HALL, NEEDLE, SEBASTIA, JAUME } from './skylinePlan.js';
import { TOWERS } from './hospitalet.js';
import { shapeFrom } from '../../../src/shared/propGeometry.js';
import { mix } from '../../../src/shared/line.js';
/* What is seen from half the city: it stands for good, whatever squares are up. Outlines from the city's map, the rest by eye. */
const WHITE = '#e8ebec', at = (x, z, yaw = 0) => ({ x, z, yaw });
const stand = (scene, x, z, draw) => { const g = new THREE.Group(), w = new Work([], 0); g.position.y = H(x, z); draw(w); g.userData.hollow = w.hollow; w.done(g); scene.add(g); g.updateMatrixWorld(true); };
const tower = (W, h, dress) => { const s = new Sheet(W, h, 48); s.tall = true; dress(s); return s; };
const SIDES = [0, 1, 2, 3].map(k => Math.PI / 4 + k * Math.PI / 2);
const face = ([x, z], yaw, out) => at(x + Math.sin(yaw) * out, z + Math.cos(yaw) * out, yaw);
const beam = (a, b, t, c) => rod(a, b, t, c, t, 4);

/** The sail: two flat walls of mirror glass that close to an edge, under one long curve from the top to the sea. */
function vela(w) {
  const { north: [a, b], south: [c, d], high, podium } = VELA, N = 28, top = t => high * Math.max(0, 1 - t ** 2.5) ** .62;
  const glass = tower(12, 13.6, s => { s.r(0, 0, 12, 13.6, '#7f8f9b'); for (let f = 0; f < 4; f++) { s.r(0, f * 3.4 + .5, 12, 2.75, GLASS); for (let i = 0; i < 8; i++) s.r(i * 1.5, f * 3.4 + .5, .05, 2.75, '#5d6f7c'); } });
  const steps = Array.from({ length: N + 1 }, (_, i) => Math.sin(i / N * Math.PI / 2)); // closer together where the curve is steep
  for (const [p, q, s] of [[a, b, -1], [c, d, 1]]) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L * s, 0, (q[0] - p[0]) / L * s];
    for (let i = 0; i < N; i++) { const [t, u] = [steps[i], steps[i + 1]], P = mix(p, q, t), Q = mix(p, q, u), v = [[P[0], -6, P[1]], [Q[0], -6, Q[1]], [Q[0], top(u), Q[1]], [P[0], top(t), P[1]]], m = [[t * L / 12, 0], [u * L / 12, 0], [u * L / 12, top(u) / 13.6], [t * L / 12, top(t) / 13.6]]; if (s < 0) { v.reverse(); m.reverse(); } w.tri(glass, v, m, n); }
  }
  for (let i = 0; i < N; i++) { const [t, u] = [steps[i], steps[i + 1]], v = [[...mix(c, d, t)], [...mix(c, d, u)], [...mix(a, b, u)], [...mix(a, b, t)]].map(([x, z], k) => [x, top(k === 0 || k === 3 ? t : u) + .3, z]), l = Math.hypot(u - t, (top(t) - top(u)) / 80); w.add(flat(v, [(top(t) - top(u)) / 80 / l, (u - t) / l, 0], '#cdd5da')); }
  const L = Math.hypot(a[0] - c[0], a[1] - c[1]); w.tri(glass, [[a[0], -6, a[1]], [c[0], -6, c[1]], [c[0], high, c[1]], [a[0], high, a[1]]], [[0, 0], [L / 12, 0], [L / 12, high / 13.6], [0, high / 13.6]], [-.99, 0, -.13]);
  w.block(podium, -6, 9, '#d9d5cb', tower(8, 9, s => { s.r(0, 0, 8, 9, '#d9d5cb').r(0, .4, 8, 3.4, GLASS).r(0, 5.2, 8, 2.6, GLASS); for (let x = 0; x < 8; x += 2) s.r(x, 0, .18, 9, '#c4c0b6'); }), '#cfc3ae');
  const F = at((a[0] * .86 + b[0] * .14), (a[1] * .86 + b[1] * .14) - .7, Math.PI + Math.atan2(a[1] - b[1], b[0] - a[0])), W = [[-3.4, 5], [-1.7, 0], [0, 3.4], [1.7, 0], [3.4, 5]]; w.put(F, W.slice(1).map((q, i) => rod([W[i][0], 84 + W[i][1], 0], [q[0], 84 + q[1], 0], .35, '#ffffff', .35, 5)));
}
/** Hotel Arts: dark glass inside a cage of white steel, braced corner to corner. */
function arts(w) {
  const R = 16.6, O = 18.4, TOP = 154, level = TOP / 12, glass = tower(9.6, 12.8, s => { s.r(0, 0, 9.6, 12.8, '#4b5a60'); for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) s.r(i * 1.6 + .06, f * 3.2 + .7, 1.48, 2.45, GLASS); });
  for (const yaw of SIDES) {
    const F = face(ARTS, yaw, R), E = face(ARTS, yaw, O), P = []; w.hang(F, glass, -R, R, -4, 142, 0, [0, 0, R * 2 / 9.6, 146 / 12.8]);
    for (const x of [-O, -O / 3, O / 3, O]) P.push(box(.75, TOP + 4, .75, x, TOP / 2 - 2, 0, WHITE), ...[4, 8].map(k => box(.4, .4, O - R, x, k * level, (R - O) / 2, WHITE)));
    for (let k = 1; k <= 12; k++) P.push(box(O * 2, .55, .55, 0, k * level, 0, WHITE));
    for (let k = 0; k < 12; k += 2) for (const [x, X] of [[-O, -O / 3], [O / 3, O]]) P.push(beam([x, k * level, 0], [X, (k + 2) * level, 0], .24, WHITE), beam([X, k * level, 0], [x, (k + 2) * level, 0], .24, WHITE));
    w.put(E, P);
  }
  w.put(at(...ARTS, Math.PI / 4), [box(R * 2, .6, R * 2, 0, 142, 0, '#8b9396'), box(14, 7, 14, 0, 145, 0, '#a5adaf')]);
}
/** Torre Mapfre: the same height, in bands of pale metal and leaning panes. */
function mapfre(w) {
  const R = 16.6, TOP = 154, F = 3.75, s = tower(6, F, s => { s.r(0, 0, 6, F, '#d3d8da').r(0, 1.45, 6, 2.1, GLASS).r(0, 3.5, 6, .25, '#7f898e'); for (let i = 0; i < 4; i++) s.r(i * 1.5, 1.45, .07, 2.1, '#98a2a6'); });
  for (const yaw of SIDES) w.hang(face(MAPFRE, yaw, R), s, -R, R, -F, TOP - 4, 0, [0, -1, R * 2 / 6, (TOP - 4) / F]);
  const P = []; for (let y = F; y < TOP - 4; y += F) P.push(box(R * 2 + .9, .5, R * 2 + .9, 0, y + 1.2, 0, '#dfe3e4')); P.push(box(R * 2 + .4, 4, R * 2 + .4, 0, TOP - 2, 0, '#cdd3d5')); w.put(at(...MAPFRE, Math.PI / 4), P).add(drum(4.2, 4.2, 126, 3018, 0, -630, '#c3cacd', 20));
}
/** The golden fish on the seafront: a hollow skin of woven bronze, drawn as a net over a darker body. */
function fish(scene) {
  const N = 22, M = 14, spine = t => [(t - .5) * 52, 15 + 7 * Math.sin(t * Math.PI * .92) + 9 * Math.max(0, t - .72) ** 1.2 * 3.4, 0], size = t => t < .8 ? 9.5 * Math.sin(Math.min(1, .16 + t * 1.05) * Math.PI) ** .75 + .5 : 1.5 + (t - .8) * 48, thick = t => t < .8 ? .62 : .62 - (t - .8) * 2.6;
  const pt = (i, j, k = 1) => { const t = i / N, a = j / M * Math.PI * 2, [x, y] = spine(t), r = size(t) * k; return [x, y + Math.cos(a) * r, Math.sin(a) * r * Math.max(.06, thick(t))]; }, P = [], col = [], C = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; for (const k of [0, 1, 2, 0, 2, 3]) P.push(...q[k]); C.set('#a8662a').lerp(new THREE.Color('#d99a4a'), hash(i, j, 8)); for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b); }
  const g = shapeFrom(P, { colors: col });
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .38, side: THREE.DoubleSide }), net = []; for (let i = 0; i <= N; i += 2) for (let j = 0; j < M; j++) net.push(...pt(i, j, 1.02), ...pt(i, j + 1, 1.02)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) net.push(...pt(i, j, 1.02), ...pt(i + 1, j + 1, 1.02));
  const o = new THREE.Group(), body = new THREE.Mesh(g, skin), lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(net, 3)); body.castShadow = true; o.add(body, new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: '#6d3f18' })));
  o.position.set(FISH[0], H(...FISH), FISH[1]); o.rotation.y = Math.PI / 4; scene.add(o); o.updateMatrixWorld(true);
  stand(scene, ...FISH, w => { const F = at(...FISH, Math.PI / 4), S = []; for (const x of [-17, -6, 5, 15]) for (const z of [-4, 4]) S.push(rod([x, -4, z * 1.3], [x, 12, z * .5], .35, '#b9bfc0', .3, 6)); w.put(F, S); });
}
/** Palau Sant Jordi: dark curved slopes rise from the eaves to a pale raised vault, with white seams at the four corners. */
function jordi(w) {
  const [cx, cz] = JORDI, N = 96, ray = a => { const dx = Math.sin(a), dz = Math.cos(a); let best = 0; HALL.forEach((p, i) => { const q = HALL[(i + 1) % HALL.length], ax = p[0] - cx, az = p[1] - cz, bx = q[0] - p[0], bz = q[1] - p[1], D = dx * bz - dz * bx; if (Math.abs(D) < 1e-9) return; const t = (ax * bz - az * bx) / D, s = (ax * dz - az * dx) / D; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t); }); return best; };
  const A = Array.from({ length: N }, (_, i) => i / N * Math.PI * 2), out = A.map(ray), core = A.map(a => 1 / ((Math.abs(Math.sin(a)) / 30) ** 5 + (Math.abs(Math.cos(a)) / 44) ** 5) ** .2), corner = Math.atan2(30, 44);
  const seam = A.map(a => Math.min(...[corner, Math.PI - corner, Math.PI + corner, Math.PI * 2 - corner].map(c => Math.abs(a - c))) < .05);
  const rows = [[r => r, -8], [r => r, 11.5], [r => r + 1.6, 12.2], [r => r + 1.6, 13.4]], K = 7; for (let k = 1; k <= K; k++) rows.push([(r, c) => r + 1.6 + (c - r - 1.6) * k / K, 13.4 + 15.6 * Math.sin(k / K * Math.PI / 2)]); rows.push([(r, c) => c, 32.5]); for (let k = 1; k <= 6; k++) rows.push([(r, c) => c * Math.cos(k / 6 * Math.PI / 2), 32.5 + 12.5 * Math.sin(k / 6 * Math.PI / 2)]);
  const P = (i, k) => { const j = i % N, r = rows[k][0](out[j], core[j]); return [cx + Math.sin(A[j]) * r, rows[k][1], cz + Math.cos(A[j]) * r]; }, e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) {
    const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], n = e1.fromArray(q[1]).sub(e2.fromArray(q[0])).cross(e2.fromArray(q[3]).sub(new THREE.Vector3(...q[0]))).normalize().toArray();
    const c = k < 1 ? i % 4 ? '#c9c3b6' : '#a9a397' : k < 3 ? WHITE : k < 3 + K ? seam[i] ? WHITE : k % 2 ? '#454a54' : '#3d424b' : k === 3 + K ? '#f0f1ee' : (k + i) % 6 ? '#cfd2cf' : '#dfe2df'; w.add(flat(q, n, c));
  }
  const deck = tint(new THREE.BoxGeometry(116, 12, 152).translate(cx, -1.8, cz + 5), '#cbbfae'); w.add(deck);
  for (let i = 0; i < N; i += 4) if (!seam[i]) { const r = out[i] + .1; w.add(box(3.4, 4.2, .3, 0, 0, 0, '#39424a').rotateY(A[i]).translate(cx + Math.sin(A[i]) * r, 7.2, cz + Math.cos(A[i]) * r)); }
}
/** The communications tower of 1992: a white shaft that leans out of its drum, an open ring, and an upright needle. */
function needle(w) {
  const [x, z] = NEEDLE, V = (a, y, b = 0) => new THREE.Vector3(x + a, y, z + b), tube = (pts, r, n = 40, m = 12) => { const path = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(path, n, 1, m), p = g.attributes.position; for (let i = 0; i <= n; i++) { const c = path.getPointAt(i / n), k = r(i / n); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } g.computeVertexNormals(); return tint(g, '#f3f4f2'); };
  w.add(drum(13, 12, 6, x, -2, z, '#ece9e0', 32), drum(12.4, 11, 1.2, x, 4, z, '#d8dcdb', 32));
  w.add(tube([V(9, 2), V(5, 18), V(-1, 40), V(-7, 60), V(-10, 74)], t => 3.4 - 1.5 * t));
  const ring = Array.from({ length: 25 }, (_, i) => { const a = .5 + i / 24 * (Math.PI * 2 - 1), c = Math.cos(a) * 13, s = Math.sin(a) * 13; return V(-c + 3, 82 - c * .32, s); }); w.add(tube(ring, t => .5 + 1.5 * Math.sin(t * Math.PI), 60, 10));
  w.add(tube([V(-10, 74), V(-10.6, 79), V(-10, 86)], () => 1.9, 8)); w.add(tube([V(3, 60), V(3, 98), V(3, 136)], t => .25 + 1.35 * Math.sin(Math.min(1, t * 1.9 + .12) * Math.PI / 2) * (1 - t * .85), 30), rod([x - 8, 70, z], [x + 3, 66, z], 1.1, '#f3f4f2', .9, 8));
}
export function skyline(scene) { { const o = glories(); o.position.set(GLORIES[0], H(...GLORIES), GLORIES[1]); scene.add(o); o.updateMatrixWorld(true); } stand(scene, ...GLORIES, foot); stand(scene, 2430, 1500, vela); stand(scene, ...ARTS, arts); stand(scene, ...MAPFRE, mapfre); fish(scene); stand(scene, ...JORDI, jordi); stand(scene, ...NEEDLE, needle); XEMENEIES.forEach((p, n) => stand(scene, ...p, w => chimney(w, n))); stand(scene, 6218, -4961, turbines); { const w = new Work([], 0), g = new THREE.Group(); petroli(w); marina(w); w.done(g); boats(scene, solidMat()); scene.add(g); g.updateMatrixWorld(true); } for (const [p, draw] of TOWERS) stand(scene, ...p, draw); { const w = new Work([], 0), g = new THREE.Group(); temple(w); w.done(g); scene.add(g); g.updateMatrixWorld(true); } { const w = new Work([], 0), g = new THREE.Group(); palauNacional(w); w.done(g); scene.add(g); g.updateMatrixWorld(true); } stand(scene, ...COLUMN, columbus); stand(scene, ...SEBASTIA, sebastia); stand(scene, ...JAUME, jaume); line(scene, H, draw => { const w = new Work([], 0), g = new THREE.Group(); draw(w); w.done(g); g.userData.loose = true; scene.add(g); g.updateMatrixWorld(true); return g; }); }
export const PIECE = { skyline };
