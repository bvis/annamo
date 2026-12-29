import { noSnow } from '../shared/snowCover.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapeFrom } from './propGeometry.js';
/* Small bodies built from rings, with a rig that the graphics card moves. Ahead is -z, the ground y = 0, lengths are metres. */
/** A skin drawn over rings [x, y, z, half width, half height, color], each square to the way the row runs. */
export function loft(rings, seg = 10) {
  const p = [], c = [], index = [], P = rings.map(r => new THREE.Vector3(r[0], r[1], r[2])), dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3(), C = new THREE.Color();
  rings.forEach(([, , , rx, ry, color], i) => {
    dir.copy(P[Math.min(i + 1, P.length - 1)]).sub(P[Math.max(0, i - 1)]).normalize(); right.set(1, 0, 0).addScaledVector(dir, -dir.x).normalize(); up.crossVectors(right, dir).normalize(); C.set(color);
    for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; v.copy(P[i]).addScaledVector(right, Math.cos(a) * rx).addScaledVector(up, Math.sin(a) * ry); p.push(v.x, v.y, v.z); c.push(C.r, C.g, C.b); }
  });
  const n = rings.length; for (const [i, q] of [[0, P[0]], [n - 1, P[n - 1]]]) { p.push(q.x, q.y, q.z); C.set(rings[i][5]); c.push(C.r, C.g, C.b); }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; index.push(a, a + seg, b, b, a + seg, b + seg); }
  for (let k = 0; k < seg; k++) { index.push(n * seg, k, (k + 1) % seg); const a = (n - 1) * seg; index.push(n * seg + 1, a + (k + 1) % seg, a + k); }
  return shapeFrom(p, { colors: c, index });
}
export function blob(at, [rx, ry, rz], color, seg = 8) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg * .7 | 0)).scale(rx, ry, rz).translate(...at); g.deleteAttribute('uv'); g.computeVertexNormals();
  const n = g.attributes.position.count, c = new Float32Array(n * 3), C = new THREE.Color(color); for (let i = 0; i < n; i++) C.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** Puts parts [geometry, rig?] together. rig(x, y, z) gives the four numbers the shader reads for a corner; without it a part stays as it is. */
export function body(parts) {
  return mergeGeometries(parts.map(([g, rig]) => {
    const p = g.attributes.position, a = new Float32Array(p.count * 4); if (rig) for (let i = 0; i < p.count; i++) a.set(rig(p.getX(i), p.getY(i), p.getZ(i)), i * 4);
    g.setAttribute('aRig', new THREE.BufferAttribute(a, 4)); return g;
  }), false);
}
/** Up to `cap` copies of a body, moved every frame: iD holds what the rig reads for each of them. */
export function herd(g, mat, cap) {
  const o = new THREE.InstancedMesh(g, mat, cap); g.setAttribute('iD', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  o.receiveShadow = true; o.frustumCulled = false; o.count = 0; o.visible = false; return o;
}
/** A painted material whose corners are first moved by `void rigged(inout vec3 p, inout vec3 n)`. */
export function paintBy(rig, look, depth = false) {
  const m = depth ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) : new THREE.MeshStandardMaterial({ vertexColors: true, ...look });
  m.onBeforeCompile = q => {
    q.vertexShader = rig + (depth ? q.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position, bent=vec3(0.,1.,0.); rigged(transformed,bent);')
      : q.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal, moved=position; rigged(moved,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=moved;'));
  };
  m.customProgramCacheKey = () => rig + depth; return depth ? m : noSnow(m);
}
