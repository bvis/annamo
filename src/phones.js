import { BoxGeometry, PlaneGeometry, Float32BufferAttribute, InstancedMesh, DynamicDrawUsage, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHONE, SNAP, poseRow } from './poses.js';
/* The phones people read: a dark slab with a lit screen, held in the right hand of the poses PHONE and SNAP. One draw call for all. */
const [FORE, HAND, HEAD] = [16, 17, 5];
/** Where the phone is, from the bones of one moment: just past the wrist, its face to the eyes. */
export function slab(bones, w, row, joints) {
  const at = j => { const o = row * 264 + j * 12, [x, y, z] = joints[j]; return new Vector3(...[0, 4, 8].map(r => bones[o + r] * x + bones[o + r + 1] * y + bones[o + r + 2] * z + bones[o + r + 3])); };
  const wrist = at(HAND), along = wrist.clone().sub(at(FORE)).normalize(), eyes = at(HEAD).add(new Vector3(0, .1, -.1));
  const p = wrist.addScaledVector(along, .092).add(new Vector3(0, .022, 0)), z = eyes.sub(p).normalize(), x = new Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  return new Matrix4().makeBasis(x, y, z).setPosition(p);
}
function shape() {
  const paint = (g, c) => { const n = g.attributes.position.count; g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; };
  return mergeGeometries([paint(new BoxGeometry(.074, .152, .009), [.012, .013, .016]), paint(new PlaneGeometry(.066, .142).translate(0, 0, .0052), [.5, .62, .78])]);
}
export class Phones {
  constructor(parent, list, bones, frames, most = 160) {
    this.reach = 34; this.most = most; this.M = new Matrix4(); this.of = [];
    this.local = (w, pose) => (this.of[pose] ??= [])[w] ??= slab(bones, w, poseRow(pose, w, list.length) * frames, list[w].joints);
    const o = this.mesh = new InstancedMesh(shape(), new MeshBasicMaterial({ vertexColors: true }), most);
    o.instanceMatrix.setUsage(DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.visible = false; parent.add(o);
  }
  begin() { this.mesh.count = 0; }
  put(w, d, m, X, Z, pose = PHONE) {
    const o = this.mesh; if (d > this.reach || o.count >= this.most) return;
    const e = this.M.fromArray(m).multiply(this.local(w, pose)).elements; e[12] -= X; e[14] -= Z; o.setMatrixAt(o.count++, this.M);
  }
  end() { const o = this.mesh; o.visible = o.count > 0; if (o.visible) o.instanceMatrix.needsUpdate = true; }
}
