import { Work, THREE, box, drum, rod, tint } from '../../../src/landmarks/kit.js';
import { H } from '../../../src/shared/land.js';
import { merge } from '../../../src/shared/util.js';
import { BOATS, DECK, HALF, LINES, ROCKS } from './marinaPlan.js';
/* The marina of Badalona: concrete jetties on piles, and sailing and motor boats of six kinds. Drawn by eye after photographs. */
const CONCRETE = '#a9a59a', WHITE = '#f1f1ec', ALU = '#cfd4d6', SEA = .3, V = l => l.map(p => new THREE.Vector3(...p));
const face = (P, l, c) => { const [a, b, d] = V(l), n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-9) n.copy(V([l[2]])[0]).sub(a).cross(V([l[3]])[0].sub(a)); n.normalize(); const g = new THREE.BufferGeometry(), v = [0, 1, 2, 0, 2, 3].flatMap(i => l[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill(n.toArray()).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); P.push(tint(g, c)); };
/** A hull 8 m long, bow towards +z, the water at y = 0: half its beam and its height at seven places. */
export function hull(P, beam, high, stripe) {
  const S = [[-4, .78, .9], [-2.4, .97, .88], [-.6, 1, .9], [1.2, .86, .97], [2.7, .52, 1.08], [3.6, .2, 1.18], [4, .02, 1.24]].map(([z, b, h]) => [z, b * beam / 2, h * high]);
  for (let i = 1; i < S.length; i++) {
    const [z, b, h] = S[i - 1], [Z, B, K] = S[i];
    for (const s of [1, -1]) for (const [t, u, k, m, c] of [[-.25, .72, .7, .97, WHITE], [.72, .84, .97, .985, stripe], [.84, 1, .985, 1, WHITE]]) { const l = [[s * b * k, h * t, z], [s * B * k, K * t, Z], [s * B * m, K * u, Z], [s * b * m, h * u, z]]; face(P, s > 0 ? l.reverse() : l, c); }
    face(P, [[b, h - .04, z], [-b, h - .04, z], [-B, K - .04, Z], [B, K - .04, Z]].reverse(), '#d9cdb6');
  }
  const [z, b, h] = S[0]; face(P, [[b * .7, -.25 * h, z], [-b * .7, -.25 * h, z], [-b, h, z], [b, h, z]], WHITE); return P;
}
const cabin = (w, h, l, y, z, c, k) => drum(Math.SQRT1_2, Math.SQRT1_2 * k, h, 0, 0, 0, c, 4, Math.PI / 4).scale(w, 1, l).translate(0, y, z);
const sail = (cover, stripe) => merge([...hull([], 2.5, 1, stripe), cabin(1.5, .42, 3, .88, .5, WHITE, .84), box(1.42, .16, 2.3, 0, 1.12, .5, '#2b3640'), rod([0, .9, .7], [0, 11.5, .7], .06, ALU, .05, 5), rod([0, 1.95, .7], [0, 1.9, -2.7], .05, ALU, .05, 4), rod([0, 2.08, .55], [0, 2.02, -2.6], .15, cover, .12, 6),
  rod([0, 1.3, 3.85], [0, 10.9, .8], .06, cover, .04, 4), rod([-.75, 6.3, .7], [.75, 6.3, .7], .025, ALU, .025, 3), ...[[-1.15, .95, .5], [1.15, .95, .5], [0, .95, -3.9]].map(p => rod(p, [0, 11.3, .7], .014, '#8d9296', .014, 3))]);
const motor = (cover, tall) => merge([...hull([], 2.8, 1.15, '#26405f'), cabin(1.95, tall ? 1.25 : .6, 2.7, 1.05, .3, WHITE, .8), box(1.78, tall ? .5 : .26, 2.5, 0, tall ? 1.86 : 1.4, .32, '#1f2a33'), box(1.75, .08, 2.6, 0, tall ? 2.34 : 1.68, .1, WHITE), cover ? cabin(2.2, .85, 2.4, 1.1, -2.3, cover, .72) : rod([-1, 1.1, -1.5], [1, 1.1, -1.5], .035, ALU, .035, 4), box(.42, 1.1, .5, 0, .9, -4.2, '#2a2d30')]);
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
  const G = [sail('#2c5a96', '#27456e'), sail('#a8322f', '#8b2f2c'), sail('#e2dfd4', '#3b6f7c'), motor('#2f6fae'), motor('#cdb893'), motor(null, true)], T = new THREE.Object3D();
  G.forEach((g, k) => { const l = BOATS.filter(b => b.kind === k), m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((b, i) => { T.position.set(b.x, SEA, b.z); T.rotation.y = b.yaw; T.scale.setScalar(b.size); T.updateMatrix(); m.setMatrixAt(i, T.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'boats'; scene.add(m); m.updateMatrixWorld(true); });
}
