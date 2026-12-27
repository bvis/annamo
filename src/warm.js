import * as THREE from 'three';
/* A street reaches the graphics card a few pieces at a time while it is still hidden. Left to itself, everything would
   go up in the one frame that first shows it: 20 MB and more, felt as a hitch. */
const PIECE = 1.5e6, SLOTS = ['map','normalMap','emissiveMap','alphaMap','roughnessMap'];
/** Textures a material only uses inside its own shader code. */
const inside = new WeakMap();
export const brings = (mat, ...textures) => { inside.set(mat,textures); return mat; };
export const brought = mat => inside.get(mat) ?? [];
const size = a => a?.array?.byteLength ?? 0;
/** Bytes a mesh brings along, its instances included. */
export const weight = o => {
  let n = size(o.geometry.index)+size(o.instanceMatrix)+size(o.instanceColor);
  for (const k in o.geometry.attributes) n += size(o.geometry.attributes[k]);
  return n;
};
export function texturesOf(root) {
  const all = new Set();
  root.traverse(o => { for (const m of [].concat(o.material ?? [])) {
    for (const k of SLOTS) if (m[k]?.image) all.add(m[k]);
    for (const t of brought(m)) all.add(t);
  } });
  return all;
}
let stage = null;
function draw(renderer, meshes) {
  if (!stage) {
    const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    stage = { plain, target: new THREE.WebGLRenderTarget(1,1), scene: new THREE.Scene(), cam: new THREE.Camera() };
    stage.scene.matrixAutoUpdate = false;
  }
  const { plain, target, scene, cam } = stage;
  for (const o of meshes) {
    let p;
    if (o.isInstancedMesh) {
      // The same attributes, so what goes up here is what the street will use.
      p = new THREE.InstancedMesh(o.geometry, plain, 0);
      p.instanceMatrix = o.instanceMatrix; p.instanceColor = o.instanceColor; p.count = Math.min(1,o.count);
    } else p = new THREE.Mesh(o.geometry, plain);
    p.frustumCulled = false; p.matrixAutoUpdate = false; p.matrix.makeScale(0,0,0);
    scene.add(p);
  }
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(before);
  scene.clear();
}
/** Yields 1 after every piece, which ends that frame's share of the work. */
export function* warm(renderer, root, sent) {
  for (const t of texturesOf(root)) if (!sent.has(t)) {
    sent.add(t);
    renderer.initTexture(t);
    const { width: w = 1, height: h = 1 } = t.image;
    if (w*h > 2e5) yield 1;
  }
  if(renderer.isWebGPURenderer){
    // Three derives the tangent frame from geometry UVs. The WebGL shader
    // supplies these in the vertex stage, so the survey itself has none.
    root.traverse(o=>{
      const g=o.geometry, paving=o.material?.userData?.paving;
      if(!paving || !g || g.hasAttribute('uv')) return;
      const p=g.getAttribute('position'), [c,s]=paving;
      const uv=new THREE.BufferAttribute(new Float32Array(p.count*2),2);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        uv.setXY(i,c*x+s*z,c*z-s*x);
      }
      g.setAttribute('uv',uv);
    });
    return;
  }
  let batch = [], n = 0; const seen = new Set();
  const all = []; root.traverse(o => { if (o.isMesh && o.geometry.attributes.position && !o.isSkinnedMesh) all.push(o); });
  for (const o of all) {
    if (!o.isInstancedMesh && seen.has(o.geometry)) continue;
    seen.add(o.geometry);
    batch.push(o); n += weight(o);
    if (n > PIECE || batch.length > 60) { draw(renderer,batch); batch = []; n = 0; yield 1; }
  }
  if (batch.length) { draw(renderer,batch); yield 1; }
}
