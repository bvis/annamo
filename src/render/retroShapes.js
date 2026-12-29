/* Fewer faces for the 1990s look: trees are a few blobs on a stick, people, cars and street furniture are cut down to
   a tenth or so of their triangles, and house fronts are a flat color with plain windows. */
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';

/** A house front: the house's color, a dark square for a window, a wider one for a shop, some of them lit at night. */
export function plainFront(q, LAY, night, sheets) {
  q.uniforms.uNight = night; q.uniforms.uCol = { value: sheets };
  q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fuv; attribute vec4 fl; varying vec2 vF; flat varying vec2 vL; varying float vWall;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fuv; vL=vec2(fl.x,fl.z); vWall=1.-abs(normal.y);');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform mediump sampler2DArray uCol; varying vec2 vF; flat varying vec2 vL; varying float vWall;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float pane=0.;
      if(vWall>.5 && vL.x<${LAY.plain}.-.5){
        vec2 c=fract(vF); bool shop=vL.x>${LAY.store}.-.5;
        vec2 lo=shop?vec2(.12,.04):vec2(.3,.22), hi=shop?vec2(.88,.66):vec2(.7,.82);
        pane=step(lo.x,c.x)*step(c.x,hi.x)*step(lo.y,c.y)*step(c.y,hi.y);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.07,.11),pane);
      // A roof takes the one color of its tiles, so that red roofs stay red.
      if(vWall<=.5) diffuseColor.rgb*=textureLod(uCol,vec3(.5,.5,floor(vL.x+.5)),12.).rgb;`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float own=fract(sin(dot(floor(vF)+vL.y,vec2(12.9898,78.233)))*43758.5453);
      totalEmissiveRadiance+=vec3(.9,.55,.2)*pane*uNight*step(own,.4);`);
}

/* The same crown, trunk or car is drawn all over town: each shape is made once. */
const made = new WeakMap(), flat = new Map();
MeshoptSimplifier.ready.catch(() => {});
// three.js expects a shape that has been drawn to know how far it reaches.
const reach = g => { g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
const once = (key, make) => made.get(key) ?? made.set(key, reach(make())).get(key);
const paint = color => flat.get(color) ?? flat.set(color, new THREE.MeshStandardMaterial({ color, roughness: 1 })).get(color);

/** The box around the dots of a shape that `take` wants. */
function span(g, take = () => true) {
  const p = g.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (take(i)) box.expandByPoint(v.fromBufferAttribute(p, i));
  return box;
}
function joined(parts) {
  const P = [];
  for (const [g, x, y, z, sx, sy, sz] of parts) {
    const a = g.clone().scale(sx, sy, sz).translate(x, y, z).attributes.position.array;
    for (const v of a) P.push(v);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
const lump = new THREE.IcosahedronGeometry(1, 0), gem = new THREE.OctahedronGeometry(1, 0);
function blobs(g) {
  // Crowns carry their limbs too, marked in aHinge: only the leaves say how big a crown is.
  const hinge = g.attributes.aHinge, b = span(g, hinge ? i => hinge.getW(i) > -.5 : undefined);
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).multiplyScalar(.5);
  return joined([[lump, c.x, c.y - s.y * .18, c.z, s.x * .9, s.y * .72, s.z * .9], [lump, c.x + s.x * .12, c.y + s.y * .42, c.z - s.z * .1, s.x * .6, s.y * .55, s.z * .6]]);
}
function fronds(g) {
  const b = span(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).multiplyScalar(.5);
  return joined([[gem, c.x, c.y, c.z, s.x * .9, s.y * .55, s.z * .9]]);
}
/** A stick: four sides from the foot of the trunk to its top, leaning as it does. */
function stick(g) {
  const b = span(g), h = b.max.y - b.min.y;
  const low = span(g, i => g.attributes.position.getY(i) < b.min.y + h * .2).getCenter(new THREE.Vector3());
  const high = span(g, i => g.attributes.position.getY(i) > b.max.y - h * .1).getCenter(new THREE.Vector3());
  const stem = new THREE.CylinderGeometry(.14, .22, 1, 4, 1, true).toNonIndexed(), p = stem.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + .5;
    p.setXYZ(i, p.getX(i) + low.x + (high.x - low.x) * t, b.min.y + h * t, p.getZ(i) + low.z + (high.z - low.z) * t);
  }
  stem.computeVertexNormals();
  return stem;
}

/** How many triangles a thing of `n` is cut down to. */
export const budgetOf = n => Math.round(Math.min(600, Math.max(48, n * .12)));

export function cut(g) {
  const p = g.attributes.position, count = g.index?.count ?? p.count;
  if (count / 3 <= 64) return g;
  const at = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) at.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
  const all = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: count }, (_, i) => i);
  const groups = g.groups.length ? g.groups : [{ start: 0, count, materialIndex: 0 }], parts = [];
  for (const q of groups) {
    const some = all.subarray(q.start, q.start + q.count);
    let few = some;
    if (some.length > 192) {
      const want = budgetOf(some.length / 3) * 3;
      // First by drawing edges together, which keeps a car a car. Where that gets nowhere near, by the rougher way.
      [few] = MeshoptSimplifier.simplify(some, at, 3, want, .12);
      if (few.length > want * 2) [few] = MeshoptSimplifier.simplifySloppy(few, at, 3, null, want, 1);
    }
    if (few.length < 36) few = some; // thin things, posts and wires, would be gone altogether
    parts.push([few, q.materialIndex]);
  }
  const out = new THREE.BufferGeometry(), index = [];
  out.userData = g.userData; // where a dog's collar sits, and the like
  for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a);
  for (const [few, m] of parts) { if (g.groups.length) out.addGroup(index.length, few.length, m); for (const i of few) index.push(i); }
  out.setIndex(index);
  return out;
}

const SHAPES = { crown: [blobs, '#5c7f2c'], palm: [fronds, '#6b8a2e'], stem: [stick, '#8a6a48'] };
function simplify(o) {
  const g = o.geometry, m = o.material, kind = m.userData?.retro;
  if (kind === 'none') { o.layers.disableAll(); return; }
  if (kind === 'whole') return; // made plain to begin with, as the vehicles are
  if (SHAPES[kind]) {
    const [shape, color] = SHAPES[kind];
    o.geometry = once(g, () => shape(g));
    o.material = paint(color);
    o.customDepthMaterial = undefined;
    return;
  }
  // Only what comes in many copies or moves its limbs is cut down: trees, people, cars, street furniture. Ground,
  // streets and houses are flat already and cutting would tear holes in them, and what the rider holds is too close.
  if (!o.isInstancedMesh && !o.isSkinnedMesh) return;
  if (g.attributes.position.usage === THREE.DynamicDrawUsage || g.drawRange.count !== Infinity) return;
  o.geometry = once(g, () => cut(g));
}

/** Looks over what has newly come into the scene, or changed its shape, before a picture is drawn. */
export function coarsen(scene) {
  if (!MeshoptSimplifier.supported) return;
  scene.traverseVisible(o => {
    if (!o.isMesh || o.userData.coarse === o.geometry) return;
    simplify(o);
    o.userData.coarse = o.geometry;
  });
}
