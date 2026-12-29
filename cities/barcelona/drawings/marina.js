import { Work, THREE, box, drum, rod, tint } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { merge } from '../../../src/shared/util.js';
import { BOATS, DECK, HALF, LINES, ROCKS } from './marinaPlan.js';
/* The marina of Badalona: concrete jetties on piles, and sailing, motor and fishing boats of seven kinds. Drawn by eye after photographs. */
const CONCRETE = '#a9a59a', WHITE = '#f1f1ec', ALU = '#cfd4d6', SEA = .3, V = l => l.map(p => new THREE.Vector3(...p));
const face = (P, l, c) => { const [a, b, d] = V(l), n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-9) n.copy(V([l[2]])[0]).sub(a).cross(V([l[3]])[0].sub(a)); n.normalize(); const g = new THREE.BufferGeometry(), v = [0, 1, 2, 0, 2, 3].flatMap(i => l[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill(n.toArray()).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); P.push(tint(g, c)); };
/* The lines of the hulls: how high the sheer runs, how full the bow is and where the bilge turns, after the way Volta fairs its boats
   (github.com/jcllobet/volta, MIT, (c) 2026 jcllobet). Drawn anew with far fewer faces, since some three hundred lie here at once. */
const ZS = [-4, -3.2, -2, -.6, .8, 2, 2.9, 3.5, 3.85, 4.05];
/** A smooth skin through rows of points, each with a color. */
const skin = (P, rows, c) => { const n = rows[0].length, g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(rows.length * n * 2), 2)); for (let i = 1; i < rows.length; i++) for (let k = 1; k < n; k++) { const a = (i - 1) * n + k - 1, b = a + 1, d = i * n + k - 1, e = d + 1; I.push(a, d, b, b, d, e); } g.setIndex(I); g.computeVertexNormals(); P.push(tint(g.toNonIndexed(), c)); };
/** A hull 8 m long, bow towards +z, the water at y = 0. `stern`: how much of the beam is left at the transom; `sweep`: how far the sheer rises
    to the bow; `deck`: its color. The ends lean out over the water, the sides are round below and flare towards the bow. */
export function hull(P, beam, high, stripe, { stern = .8, sweep = .34, deck = '#d9cdb6', side = WHITE, wood = null } = {}) {
  const wide = z => { const u = (z + 4) / 8.05, w = .42; return beam / 2 * (u < w ? stern + (1 - stern) * Math.sin(u / w * Math.PI / 2) : Math.max(.015, (1 - ((u - w) / (1 - w)) ** 2.3) ** .9)); };
  const top = z => high * (.88 + sweep * Math.max(0, (z + 1) / 5) ** 2 + (stern < .4 ? .2 * Math.max(0, (-z - 1.5) / 2.5) ** 2 : .03 * Math.max(0, -z / 4)));
  // height as a share of the sheer, breadth as a share of the deck's
  const at = (z, v) => { const fore = Math.max(0, (z - .5) / 3.55), low = .86 - .5 * fore, b = v < 0 ? low * Math.sqrt(Math.max(0, 1 - (v / -.42) ** 2)) : low + (1 - low) * v ** (.7 + fore * .7); return [wide(z) * b, top(z) * v, z - (1 - Math.max(v, -.2)) * .5 * Math.max(0, fore) ** 3 * 1.1 + (z < -3.9 ? (1 - v) * .22 : 0)]; };
  const strakes = [[[-.42, -.3, -.12, .05], '#2c4a63'], [[.05, .11], stripe], [[.11, .35, .6, .8], side], [[.8, .87], wood ?? stripe], [[.87, 1], wood ?? side]];
  for (const s of [1, -1]) for (const [v, c] of strakes) skin(P, ZS.map(z => v.map(q => { const [x, y, Z] = at(z, q); return [x * s, y, Z]; })).map(r => s > 0 ? r.reverse() : r), c);
  for (let i = 1; i < ZS.length; i++) { const [z, Z] = [ZS[i - 1], ZS[i]], a = wide(z) - .05, b = Math.max(.01, wide(Z) - .05), y = top(z) - .07, Y = top(Z) - .07; face(P, [[a, y, z], [-a, y, z], [-b, Y, Z], [b, Y, Z]], deck); }
  const t = [-.3, .11, .6, 1].map(v => at(-4, v)); for (let i = 1; i < t.length; i++) { const [a, y, z] = t[i - 1], [b, Y, Z] = t[i]; face(P, [[a, y, z], [-a, y, z], [-b, Y, Z], [b, Y, Z]], i === 1 ? '#2c4a63' : side); } return P;
}
const cabin = (w, h, l, y, z, c, k) => drum(Math.SQRT1_2, Math.SQRT1_2 * k, h, 0, 0, 0, c, 4, Math.PI / 4).scale(w, 1, l).translate(0, y, z);
/** A house of glass and gelcoat that narrows towards the bow: rows of [half breadth, z] at its foot and its top. */
const house = (P, foot, head, y, Y, c) => { for (let i = 0; i < foot.length; i++) { const n = (i + 1) % foot.length, a = foot[i], b = foot[n], d = head[i], e = head[n]; face(P, [[a[0], y, a[1]], [b[0], y, b[1]], [e[0], Y, e[1]], [d[0], Y, d[1]]], c); } if (head.length > 3) for (let i = 1; i < head.length - 1; i++) { const l = [head[0], head[i], head[i + 1], head[0]].map(([x, z]) => [x, Y, z]); face(P, l, c); } };
const ring = (w, z0, z1, nose) => [[-w, z0], [w, z0], [w, z1], [w * .55, z1 + nose], [-w * .55, z1 + nose], [-w, z1]].reverse();
const rail = (P, beam, y, z0, z1) => { for (const s of [-1, 1]) { const p = [z0, (z0 + z1) / 2, z1].map((z, i) => [s * beam * [.94, .9, .3][i], y + i * .12, z]); for (const q of p) P.push(rod(q, [q[0], q[1] + .5, q[2]], .018, ALU, .018, 3)); for (let i = 1; i < 3; i++) P.push(rod([p[i - 1][0], p[i - 1][1] + .5, p[i - 1][2]], [p[i][0], p[i][1] + .5, p[i][2]], .014, ALU, .014, 3)); } P.push(rod([-beam * .3, y + .74, z1], [beam * .3, y + .74, z1], .014, ALU, .014, 3)); };
const sail = (cover, stripe, blue) => { const P = hull([], 2.6, 1.05, stripe, blue ? { side: '#27405f' } : {});
  house(P, ring(.82, -.7, 1.7, .9), ring(.7, -.62, 1.5, .75), .86, 1.3, WHITE); house(P, ring(.815, -.4, 1.45, .8), ring(.75, -.4, 1.4, .7), 1, 1.19, '#26323c');
  P.push(box(1.35, .02, 2.2, 0, .9, -2.35, '#a98b62'), box(.36, .34, 2.1, -.86, 1, -2.3, WHITE), box(.36, .34, 2.1, .86, 1, -2.3, WHITE), drum(.05, .05, .75, 0, .9, -3, WHITE, 6), tint(new THREE.TorusGeometry(.38, .02, 4, 14).translate(0, 1.6, -3.08), ALU));
  P.push(cabin(1.6, .62, 1.1, 1.28, -.85, cover, .82), rod([0, .9, .7], [0, 11.6, .7], .07, ALU, .055, 6), rod([0, 2.05, .7], [0, 2, -2.9], .055, ALU, .05, 5), rod([0, 2.22, .55], [0, 2.12, -2.8], .18, cover, .1, 7), rod([0, 1.35, 3.9], [0, 11, .82], .075, cover, .04, 5));
  for (const y of [4.7, 8]) P.push(rod([-.8, y, .6], [.8, y, .6], .025, ALU, .025, 4)); for (const s of [-1, 1]) P.push(rod([s * 1.18, .95, .5], [s * .8, 8, .6], .013, '#8d9296', .013, 3), rod([s * .8, 8, .6], [0, 11.4, .7], .013, '#8d9296', .013, 3), rod([s * .5, .95, -3.95], [0, 11.5, .7], .013, '#8d9296', .013, 3));
  rail(P, 1.25, .95, -2.4, 3.6); for (const [z, c] of [[-1.6, WHITE], [.6, '#27456e']]) for (const s of [-1, 1]) P.push(drum(.11, .11, .55, s * 1.36, .3, z, c, 6)); return merge(P); };
const motor = (cover, tall) => { const P = hull([], 2.9, 1.2, '#26405f', { stern: .92, sweep: .42 }), top = tall ? 2.35 : 1.75;
  house(P, ring(.98, -1, 1.2, 1.3), ring(.86, -1, .6, .8), 1.05, tall ? 2.25 : 1.62, WHITE); house(P, ring(.985, -.7, 1.1, 1.24), ring(.9, -.7, .72, .9), tall ? 1.45 : 1.25, tall ? 2.05 : 1.55, '#1c2831'); P.push(box(1.95, .07, tall ? 3.2 : 1.5, 0, top, tall ? -.5 : -.2, WHITE));
  if (tall) { P.push(box(1.5, .35, .08, 0, 2.6, .55, '#1c2831'), box(1.3, .4, .4, 0, 2.55, -.9, '#cdb893'), rod([-.8, 2.4, -1.6], [-.7, 3.5, -1.7], .03, ALU, .03, 4), rod([.8, 2.4, -1.6], [.7, 3.5, -1.7], .03, ALU, .03, 4), box(1.6, .06, .25, 0, 3.5, -1.7, WHITE), drum(.2, .2, .14, 0, 3.52, -1.7, WHITE, 8)); }
  P.push(box(1.9, .02, 2.2, 0, 1.03, -2.6, '#a98b62'), box(1.8, .4, .45, 0, 1.2, -3.5, '#e6e0d2'), box(1.7, .05, .7, 0, .38, -4.3, '#a98b62'), box(.42, 1.1, .5, 0, .25, -4.35, '#2a2d30'));
  if (cover) P.push(cabin(2.3, .8, 2.3, 1.1, -2.5, cover, .72)); rail(P, 1.4, 1.1, -.4, 3.55); for (const s of [-1, 1]) P.push(drum(.12, .12, .6, s * 1.52, .35, -1.4, WHITE, 6)); return merge(P); };
/** A small wooden fishing boat of this coast: both ends pointed, a high stem, a wheelhouse aft, nets on the deck. */
const llagut = () => { const P = hull([], 2.7, .95, '#eeeae0', { stern: .12, sweep: .5, deck: '#a97a4a', side: '#3d6f8e', wood: '#8a5a30' }); P.push(rod([0, .9, 3.95], [0, 1.85, 4.12], .09, '#8a5a30', .07, 5));
  house(P, ring(.62, -1.9, -.7, .25), ring(.58, -1.9, -.75, .2), .8, 2.25, WHITE); house(P, ring(.63, -1.6, -.72, .26), ring(.6, -1.6, -.74, .22), 1.5, 2, '#1c2831'); P.push(box(1.5, .07, 1.9, 0, 2.28, -1.3, '#3d6f8e'), rod([0, 2.2, -1.9], [0, 4, -1.95], .04, '#8a5a30', .03, 5), box(1.1, .3, 1, 0, .98, .9, '#5b7a52'), box(.7, .28, .5, .3, .97, 2, '#c9b48c'), drum(.2, .2, .5, -.6, .85, 1.9, '#d96f32', 7)); return merge(P); };
export function marina(w) {
  for (const J of LINES) {
    const F = { x: J.a[0], z: J.a[1], yaw: J.yaw }, P = [box(2 * HALF, .5, J.l, 0, DECK - .25, J.l / 2, CONCRETE)];
    for (let s = 9; s < J.l; s += 14) P.push(box(1.7, 1.6, 1.7, 0, 0, s, '#6f6c62'));
    for (let s = 4, k = 0; s < J.l; s += 9, k++) { const x = (k % 2 ? 1 : -1) * (HALF + .14); P.push(drum(.16, .16, 3.4, x, -1, s, WHITE, 8), drum(.18, .02, .12, x, 2.4, s, WHITE, 8)); }
    w.put(F, P);
  }
}
/** The boats lie in one mesh for each kind, and so do the stones of the breakwater. */
export function boats(scene, mat) {
  const R = new THREE.InstancedMesh(tint(new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), '#8d877a'), mat, ROCKS.length), O = new THREE.Object3D();
  ROCKS.forEach(({ x, z, up, out, r, a }, i) => { O.position.set(x, (out ? Math.max(-.6, 2 - out * .5) : H(x, z)) + up, z); O.rotation.set(a * 3, a * 7, a * 5); O.scale.set(r, r * .75, r * 1.2); O.updateMatrix(); R.setMatrixAt(i, O.matrix); }); R.frustumCulled = true; R.computeBoundingSphere(); R.castShadow = R.receiveShadow = true; scene.add(R);
  const G = [sail('#2c5a96', '#27456e'), sail('#a8322f', '#d8d4c8', true), sail('#e2dfd4', '#3b6f7c'), motor('#2f6fae'), motor('#cdb893'), motor(null, true), llagut()], T = new THREE.Object3D();
  G.forEach((g, k) => { const l = BOATS.filter(b => b.kind === k), m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((b, i) => { T.position.set(b.x, SEA, b.z); T.rotation.y = b.yaw; T.scale.setScalar(b.size); T.updateMatrix(); m.setMatrixAt(i, T.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'boats'; scene.add(m); m.updateMatrixWorld(true); });
}
