import { Sheet, GLASS, Work, THREE, box, rod, tint, drum } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { MAST } from './ridgePlan.js';
/* The Torre de Collserola (Foster, 1992), 288.4 m. A hollow concrete shaft 4.5 m across carries thirteen floors hung between three steel
   trusses from 84 to 152 m, the public one the tenth, and a steel mast that narrows upwards; three thick steel stays and three thinner
   ones of aramid hold it to the ground. Heights and shaft as published (Wikipedia, Structurae, Overture Maps); how wide the floors are,
   where the stays are anchored and what hangs on the mast are estimates. */
const STEEL = '#b9c0c4', DARK = '#6f777c', CONCRETE = '#cfccc4', WHITE = '#e6e8e8';
const LOW = 84, TOP = 152, N = 13, F = (TOP - LOW) / N, R = 22;
/** The plan of a floor: a triangle with bowed sides, `r` to its corners. The corners point to `TURN`, a third of a turn apart. */
const TURN = .9;
const plan = (r, n = 9) => { const out = []; for (let k = 0; k < 3; k++) { const a = TURN + k * Math.PI * 2 / 3, b = a + Math.PI * 2 / 3, A = [Math.sin(a) * r, Math.cos(a) * r], B = [Math.sin(b) * r, Math.cos(b) * r], m = a + Math.PI / 3, C = [Math.sin(m) * r * .86, Math.cos(m) * r * .86];
    for (let i = 0; i < n; i++) { const t = .06 + .88 * i / (n - 1), u = 1 - t; out.push([u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], u * u * A[1] + 2 * u * t * C[1] + t * t * B[1]]); } } return out; };
export function collserola(scene) {
  const [x, z] = MAST, w = new Work([], 0), base = H(x, z), g = new THREE.Group(), at = (r, t, y) => [x + Math.sin(t) * r, base + y, z + Math.cos(t) * r];
  const ring = r => plan(r).map(([a, b]) => [x + a, z + b]), corner = (r, k, y) => at(r, TURN + k * Math.PI * 2 / 3, y);
  // the shaft and the mast, as tall as published
  w.add(drum(2.25, 2.25, 209, x, base - 4, z, CONCRETE, 20), drum(1.75, 1.6, 38, x, base + 205, z, STEEL, 16), drum(.9, .8, 29, x, base + 243, z, WHITE, 12), drum(.45, .18, 16.4, x, base + 272, z, WHITE, 8));
  for (const [y, r] of [[205, 3], [222, 2.6], [243, 2.2], [258, 1.6], [272, 1.3]]) w.add(drum(r, r, .35, x, base + y, z, DARK, 12));
  // antennas: drums on the mast's decks and panels up its sides
  for (let k = 0; k < 6; k++) { const t = k * 1.05 + .3; for (const [y, r] of [[208, 2.9], [224, 2.5], [245, 1.8]]) w.add(box(.45, 4, .45, ...at(r, t, y + 2.4), WHITE)); }
  for (let k = 0; k < 3; k++) for (const [y, h] of [[206.5, 1], [228, .8]]) { const t = TURN + k * 2.09, [a, b, c] = at(2.6, t, y); w.add(tint(new THREE.CylinderGeometry(h, h, .5, 14).rotateX(Math.PI / 2).rotateY(t).translate(a, b, c), WHITE)); }
  // the lift outside the shaft, and the house at its foot
  w.add(box(1.8, 138, 1.8, ...at(3.2, TURN + Math.PI, 68), '#5d7480'), drum(8, 8, 5, x, base - 1, z, '#c4c0b6', 24), drum(8.6, 8.6, .4, x, base + 4, z, WHITE, 24));
  for (let y = 6; y < 135; y += 6) w.add(box(2.1, .25, 2.1, ...at(3.2, TURN + Math.PI, y), STEEL));
  // thirteen floors: a slab, the glazed core set back, and the open grille round its edge
  const glass = new Sheet(3, 4, 60); glass.r(0, 0, 3, 4, '#8b979d').r(.08, .25, 2.84, 3.3, GLASS).r(1.46, .25, .08, 3.3, DARK);
  for (let i = 0; i <= N; i++) {
    const y = base + LOW + i * F, r = i === 0 || i === N ? R - 2 : R, out = ring(r);
    w.block(out, y - .35, y + .2, STEEL, null, '#9aa1a5'); w.cap(out, y - .35, DARK);
    for (let j = 0; j < out.length; j++) { const a = out[j], b = out[(j + 1) % out.length]; for (const h of [.65, 1.05, 1.45]) w.add(rod([a[0], y + h, a[1]], [b[0], y + h, b[1]], .09, '#d2d7d9', .09, 3)); if (!(j % 2)) w.add(rod([a[0], y, a[1]], [a[0], y + 1.5, a[1]], .07, STEEL, .07, 3)); }
    if (i < N) { const core = ring(i === 9 ? R - 2.5 : R - 6); w.block(core, y + .2, y + F - .35, DARK, glass); }
  }
  // the dishes that crowd several of the floors
  for (let i = 1; i < N; i++) if ([1, 2, 3, 5, 6, 11].includes(i)) for (let k = 0; k < 14; k++) { if ((k * 7 + i * 3) % 4 === 0) continue; const t = k / 14 * Math.PI * 2 + i * .31, r = R * .72 + (k % 3), s = .7 + (k * i % 4) * .22, [a, b, c] = at(r, t, LOW + i * F + 1.9); w.add(tint(new THREE.CylinderGeometry(s, s, .45, 12).rotateX(Math.PI / 2).rotateY(t).translate(a, b, c), WHITE)); }
  // the three trusses at the corners, and the ties that hang them from the shaft
  for (let k = 0; k < 3; k++) {
    for (const r of [R - 2.6, R - .4]) w.add(rod(corner(r, k, LOW - 3), corner(r, k, TOP + 2), .35, WHITE, .35, 6));
    for (let i = 0; i < N; i++) w.add(rod(corner(R - 2.6, k, LOW + i * F), corner(R - .4, k, LOW + (i + 1) * F), .16, WHITE, .16, 4), rod(corner(R - .4, k, LOW + i * F), corner(R - 2.6, k, LOW + i * F), .16, WHITE, .16, 4));
    w.add(rod(corner(R - 1.5, k, TOP + 2), at(2, TURN + k * 2.09, 178), .28, STEEL, .28, 5), rod(corner(R - 1.5, k, LOW - 3), at(2, TURN + k * 2.09, 60), .28, STEEL, .28, 5));
  }
  // the stays, down to three anchors on the slopes
  for (let k = 0; k < 3; k++) {
    const t = TURN + Math.PI / 3 + k * Math.PI * 2 / 3, D = 100, ax = x + Math.sin(t) * D, az = z + Math.cos(t) * D, ay = H(ax, az);
    for (const e of [-1, 1]) w.add(rod(at(9, t + e * .45, LOW - .5), [ax + Math.cos(t) * e * 1.2, ay + 2, az - Math.sin(t) * e * 1.2], .3, '#8a9094', .3, 6));
    w.add(rod(at(2, t, 196), [ax, ay + 2.4, az], .14, '#d9d7cf', .14, 5), box(7, 6, 7, ax, ay, az, '#bdb8ad'));
  }
  w.done(g);
  // red lamps for aircraft
  const red = new THREE.MeshBasicMaterial({ color: '#ff3b24' }); for (const [y, r] of [[288.6, .5], [243, 2], [205, 3], [TOP + 3, 0]]) for (let k = 0; k < (r ? 3 : 1); k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.45, 8, 6), red); m.position.set(...at(r, k * 2.09, y)); g.add(m); }
  scene.add(g); g.updateMatrixWorld(true);
}
export const PIECE = { skyline: collserola };
