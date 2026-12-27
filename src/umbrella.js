import { InstancedMesh, MeshStandardMaterial, DoubleSide, BufferGeometry, BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, Color, Matrix4, Quaternion, Vector3 } from 'three';
import { bend, UMBRELLA_ARM as ARM, UMBRELLA_REACH as REACH } from './poses.js';
/* Umbrellas: a walk with the right hand held up, and the thing it holds. */
export const grip = J => new Vector3(...J[ARM]).add(REACH);

/** The walks once more, right arm raised: a row of bones per person and moment. */
export function raised(walk, people, frames) {
  const size = 22 * 12, out = walk.slice(0, people.length * frames * size), m = new Matrix4(), q = new Quaternion();
  people.forEach((person, w) => {
    const J = person.joints.map(v => new Vector3(...v)), hand = grip(person.joints);
    const l = J[ARM].distanceTo(J[ARM + 1]), r = J[ARM + 1].distanceTo(J[ARM + 2]);
    for (let f = 0; f < frames; f++) {
      const at = (w * frames + f) * size, a = at + ARM * 12, M = [0, 1, 2].map(i => out.slice(a + i * 4, a + i * 4 + 4));
      const shoulder = new Vector3(...M.map(v => v[0] * J[ARM].x + v[1] * J[ARM].y + v[2] * J[ARM].z + v[3]));
      const end = hand.clone().sub(shoulder).clampLength(Math.abs(l - r) + .001, l + r - .001).add(shoulder), elbow = bend(shoulder, end, new Vector3(.6, -1, .25), l, r);
      const put = (j, p, turn) => { m.makeRotationFromQuaternion(turn).setPosition(p.clone().sub(J[j].clone().applyQuaternion(turn))); for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) out[at + j * 12 + i * 4 + c] = m.elements[c * 4 + i]; };
      const along = (j, p, to) => put(j, p, q.setFromUnitVectors(J[j + 1].clone().sub(J[j]).normalize(), to.clone().sub(p).normalize()).clone());
      along(ARM, shoulder, elbow); along(ARM + 1, elbow, end);
      // The hand goes on in line with the forearm.
      put(ARM + 2, end, q.clone());
    }
  });
  return out;
}

const TOP = new Vector3(-.1, .92, .13), RIBS = 8;
function shape() {
  const p = [], c = [], up = TOP.clone().normalize(), turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up);
  const ring = (k, i) => { const a = i / RIBS * Math.PI * 2; return new Vector3(Math.cos(a) * [0, .3, .54][k], [0, -.055, -.21][k], Math.sin(a) * [0, .3, .54][k]).applyQuaternion(turn).add(TOP); };
  const tri = (a, b, d, s) => { for (const v of [a, b, d]) { p.push(...v); c.push(s, s, s); } };
  for (let i = 0; i < RIBS; i++) { const s = i % 2 ? .93 : 1; tri(ring(0, 0), ring(1, i + 1), ring(1, i), s); tri(ring(1, i), ring(1, i + 1), ring(2, i + 1), s); tri(ring(1, i), ring(2, i + 1), ring(2, i), s); }
  for (const [x, z] of [[.008, 0], [0, .008]]) { const a = new Vector3(-x, -.09, -z), b = new Vector3(x, -.09, z), d = TOP.clone().add(b).setY(TOP.y + .05), e = TOP.clone().add(a).setY(TOP.y + .05); tri(a, b, d, .08); tri(a, d, e, .08); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.computeVertexNormals(); return g;
}
const COLORS = ['#16181c', '#16181c', '#1c2436', '#16181c', '#7c1d24', '#23402f', '#b98a1e', '#c9ced2', '#2a5d86', '#16181c'].map(c => new Color(c));
export class Umbrellas {
  constructor(parent, people, most = 420) {
    this.grips = people.map(p => grip(p.joints)); this.most = most;
    const o = this.mesh = new InstancedMesh(shape(), new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: .42 }), most);
    o.instanceColor = new InstancedBufferAttribute(new Float32Array(most * 3), 3); o.instanceMatrix.setUsage(DynamicDrawUsage); o.instanceColor.setUsage(DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.visible = false; parent.add(o);
  }
  begin() { this.mesh.count = 0; }
  put(w, m, X, Z, seed) {
    const o = this.mesh; if (o.count >= this.most) return; const a = o.instanceMatrix.array, b = o.count * 16, g = this.grips[w]; for (let i = 0; i < 16; i++) a[b + i] = m[i];
    for (let r = 0; r < 3; r++) a[b + 12 + r] = m[r] * g.x + m[4 + r] * g.y + m[8 + r] * g.z + m[12 + r]; a[b + 12] -= X; a[b + 14] -= Z;
    COLORS[Math.floor(seed * COLORS.length) % COLORS.length].toArray(o.instanceColor.array, o.count * 3); o.count++;
  }
  end() { const o = this.mesh; o.visible = o.count > 0; if (o.visible) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
}
