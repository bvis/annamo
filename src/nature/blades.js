/* Grass blade by blade on all green ground, swaying in the wind, near the rider only. The ground is cut into small square patches;
   each square of them is made when the rider comes close and given back when left behind. Further off the flat lawn takes over:
   the blades sink into it, so that none pops up. */
import { RETRO } from '../render/retro.js';
import { THREE, REACH } from '../shared/util.js';
import { trait as roll, noise } from '../shared/hash.js';
import { TILE } from './forestRules.js';
import { patches, PATCH, SIDE, CELL } from './greeneryRules.js';
import { fromSquare } from '../shared/ring.js';
import { sway } from '../sky/breeze.js';

const COUNT = TILE / CELL;
/** Metres from the camera where the blades begin to sink, and where they are gone; squares are made a little before. */
const SINK = 26, GONE = 40, MAKE = 44, DROP = 66;
/** Further than this from the rider a square shows fewer, broader blades. */
const THIN = 14;
const LAWN = [1, 1, 1], WILD = [1.25, 1.05, .8];

/** A square patch of blades, each one triangle. */
function patch(size, count, broad = 1) {
  const P = [], N = [], C = [], low = new THREE.Color('#4c5e22'), high = new THREE.Color('#a8bc58');
  const side = Math.ceil(Math.sqrt(count));
  for (let k = 0; k < count; k++) {
    // one blade to each little square, somewhere in it: no bare spots and no rows
    const x = ((k % side + roll(k, 81)) / side - .5) * size, z = (((k / side | 0) + roll(k, 82)) / side - .5) * size;
    const a = roll(k, 83) * 6.3, w = (.013 + .01 * roll(k, 84)) * broad, h = .12 + .15 * roll(k, 85) ** 2, lean = h * (.25 + .5 * roll(k, 86));
    const dx = Math.cos(a) * w, dz = Math.sin(a) * w;
    P.push(x - dx, -.01, z - dz, x + dx, -.01, z + dz, x - Math.sin(a) * lean, h, z + Math.cos(a) * lean);
    for (const c of [low, low, high]) { N.push(0, 1, 0); C.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); for (const [name, val] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(name, new THREE.Float32BufferAttribute(val, 3));
  g.computeBoundingSphere(); return g;
}
let kit = null;
function wares() {
  const mat = sway(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95 }), 'blade', { more: q => {
    // the blades sink before the wind bends them, so that what is gone does not stir
    q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  transformed.y*=1.-smoothstep(${SINK}.,${GONE}.,distance((modelMatrix*instanceMatrix*vec4(position,1.)).xz,cameraPosition.xz));
#endif`);
    // lit from above like the ground, whichever side is seen
    q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  } });
  // whole patches, quarters and sixteenths, each close by and thinner further off
  const sizes = [[PATCH, 361, 144], [PATCH / 2, 90, 36], [PATCH / 4, 23, 9]];
  return { mat, near: sizes.map(([s, n]) => patch(s, n)), thin: sizes.map(([s, , n]) => patch(s, n, 1.7)) };
}
const M = new THREE.Matrix4(), C = new THREE.Color();
/** Each patch lies along the slope of the ground under it. */
function lay(geo, rows, t) {
  const m = new THREE.InstancedMesh(geo, kit.mat, rows.length);
  rows.forEach(([x, z, turn, wild], i) => {
    const y = t.height(x, z), d = .6, sx = (t.height(x + d, z) - t.height(x - d, z)) / (2 * d), sz = (t.height(x, z + d) - t.height(x, z - d)) / (2 * d);
    const c = Math.cos(turn), s = Math.sin(turn), v = noise(x + t.ox, z + t.oz, 92), h = wild ? 1.8 + 1.4 * v : .8 + .5 * noise((x + t.ox) / 9 | 0, (z + t.oz) / 9 | 0, 93);
    M.set(c, 0, s, x, sx * c - sz * s, h, sx * s + sz * c, y, -s, 0, c, z, 0, 0, 0, 1);
    m.setMatrixAt(i, M);
    m.setColorAt(i, C.setRGB(...(wild ? WILD : LAWN)).multiplyScalar(.88 + .24 * v));
  });
  m.computeBoundingSphere(); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'blades'; t.group.add(m); m.updateMatrixWorld(true); return m;
}
/** The blades of a tile that is being built. `at` says where grass may grow (soil() in greeneryRules.js). */
export function carpet(t, at) {
  if (RETRO) return; // lawns are flat green there
  kit ??= wares();
  // one patch of no size from the start, so that the shader is made ready along with the tile's others
  const first = new THREE.InstancedMesh(kit.thin[2], kit.mat, 1);
  first.setMatrixAt(0, M.makeScale(0, 0, 0)); first.setColorAt(0, C.set('#fff')); first.frustumCulled = false; t.group.add(first);
  const made = new Map();
  t.ups.push((x, z) => {
    const far = k => fromSquare(x, z, k.x, k.z, CELL);
    for (const [key, k] of made) if (far(k) > DROP) { for (const m of k.meshes) { t.group.remove(m); m.dispose(); } made.delete(key); }
    for (const k of made.values()) { const d = far(k); for (const m of k.meshes) m.geometry = kit[d < THIN ? 'near' : 'thin'][m.userData.size]; }
    const reach = MAKE * Math.min(1, REACH.k);
    // one new square at a call, the nearest, so that no frame pays for many
    let best = null, near = reach;
    for (let ci = Math.max(0, Math.floor((x - reach) / CELL)); ci < Math.min(COUNT, (x + reach) / CELL); ci++)
      for (let cj = Math.max(0, Math.floor((z - reach) / CELL)); cj < Math.min(COUNT, (z + reach) / CELL); cj++) {
        const d = far({ x: ci * CELL, z: cj * CELL });
        if (d < near && !made.has(ci + ',' + cj)) { best = [ci, cj]; near = d; }
      }
    if (!best) return;
    const [ci, cj] = best;
    const meshes = patches(at, t.i, t.j, ci, cj).map((rows, size) => {
      if (!rows.length) return null;
      const m = lay(kit[near < THIN ? 'near' : 'thin'][size], rows, t); m.userData.size = size; return m;
    }).filter(Boolean);
    made.set(ci + ',' + cj, { x: ci * CELL, z: cj * CELL, meshes });
  });
}
