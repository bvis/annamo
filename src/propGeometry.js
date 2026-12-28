import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
/** Paint a geometry one colour, and drop what the merged meshes don't share. */
export function tint(g, color) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/** A shape from its corners, with a color or a place on the picture for each and the order of the triangles where these are given. */
export function shapeFrom(corners, { colors, uv, index } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (index) g.setIndex(index);
  g.computeVertexNormals(); return g;
}
/** One traced from a photograph or a model: its corners in millimetres, the order of the triangles, and one color. */
export const traced = ([corners, index], color) => tint(shapeFrom(corners.map(v => v * .001), { index }), color);
export const box = (w, h, d, x = 0, y = 0, z = 0, color = '#fff') => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
export function rod(a, b, r = .02, color = '#fff', r2 = r, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return tint(g, color);
}
export const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1, d = 10) => tint(new THREE.SphereGeometry(r, d, d * .7 | 0).scale(sx, sy, sz).translate(x, y, z), color);
export const merge = l => mergeGeometries(l, false);

/** Many props start as a soup of coloured triangles. Index their shared
 * corners once, after assembly and before upload. Compare the actual bits
 * of every attribute so hard edges, UV seams and small details survive. */
export function indexProp(g) {
  const count = g.attributes.position.count;
  if (g.index || count >= 65535 || Object.keys(g.morphAttributes).length) return;
  const attrs = Object.entries(g.attributes);
  if (attrs.some(([,a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute ||
      !(a.array instanceof Float32Array) || a.count !== count)) return;
  const bits = attrs.map(([,a]) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length));
  // Two UTF-16 code units per float form an exact Map key without decimal conversion.
  const row = new Uint32Array(attrs.reduce((n, [,a]) => n + a.itemSize, 0));
  const units = new Uint16Array(row.buffer);
  const indices = new Uint16Array(count), seen = new Map(), unique = [];
  for (let i = 0; i < count; i++) {
    let offset = 0;
    for (let j = 0; j < bits.length; j++) {
      const size = attrs[j][1].itemSize;
      for (let k = 0; k < size; k++) row[offset++] = bits[j][i * size + k];
    }
    const key = String.fromCharCode(...units);
    let id = seen.get(key);
    if (id === undefined) {
      id = unique.length;
      seen.set(key, id);
      unique.push(i);
    }
    indices[i] = id;
  }
  for (const [name, a] of attrs) {
    const size = a.itemSize, data = new Float32Array(unique.length * size);
    for (let i = 0; i < unique.length; i++) {
      for (let k = 0; k < size; k++) data[i * size + k] = a.array[unique[i] * size + k];
    }
    g.setAttribute(name, new THREE.BufferAttribute(data, size, a.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(indices, 1));
}
