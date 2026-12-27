import * as THREE from 'three';
/* Houses hide most of a town. Their bare shape goes to the depth buffer first, which costs next to nothing, so that afterwards
   only the walls one really sees are painted, with their windows and rooms. */
const plain = {};
/** Apple's graphics chips find out by themselves what is hidden, so on an iPhone or iPad the bare shape is only extra work. */
export const hidesItself = (vendor, touch) => !!touch && /^Apple/.test(vendor ?? '');
export const SHROUD = !hidesItself(globalThis.navigator?.vendor, globalThis.matchMedia?.('(pointer: coarse)').matches);
export function shroud(mesh) {
  const side = mesh.material.side, o = new THREE.Mesh(mesh.geometry, plain[side] ??= new THREE.MeshBasicMaterial({ side, colorWrite: false, fog: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); // a hair further back, so that the wall itself always passes
  o.renderOrder = -9; o.castShadow = o.receiveShadow = false; return o;
}
/** Near things are painted first, so that nothing is spent on what they cover. The engine by itself goes by material. */
export const nearFirst = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;
/** A grid of `n` points a row cut into blocks that share its points, so that what lies behind the eye can be left out. */
export function blocks(whole, n, size = 28) {
  const p = whole.attributes.position, by = new Map(), I = whole.index.array, v = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { const k = Math.min(I[i], I[i + 1], I[i + 2]), id = Math.floor(k % n / size) + ',' + Math.floor(k / n / size); (by.get(id) ?? by.set(id, []).get(id)).push(I[i], I[i + 1], I[i + 2]); }
  return [...by.values()].map(list => {
    const g = new THREE.BufferGeometry(), box = new THREE.Box3(); g.attributes = whole.attributes; g.setIndex(list);
    for (const k of list) box.expandByPoint(v.fromBufferAttribute(p, k)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g;
  });
}
/** Drawings that stand far apart go into meshes of their own, so that those out of sight can be left out. */
export function near(solids, size = 200) {
  const by = new Map();
  for (const g of solids) { g.computeBoundingBox(); const { min, max } = g.boundingBox, k = Math.floor((min.x + max.x) / 2 / size) + ',' + Math.floor((min.z + max.z) / 2 / size); (by.get(k) ?? by.set(k, []).get(k)).push(g); }
  return [...by.values()];
}
