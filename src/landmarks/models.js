import { THREE, patch } from './kit.js';
import { grain } from '../textures.js';
/* Monuments that are not drawn here but come from open models, made light by tools/models/monuments.mjs. A rough shape of each is part of the
   game and always stands. The fine one is fetched when somebody comes near, and shown only that near. */

const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
/** What tools/models/monuments.mjs packed: places in steps, normals folded onto a square, colors by number. */
export function unpack({ step, colors, p, n, c, i, wide }) {
  const P = new Int16Array(bytes(p)), M = new Int8Array(bytes(n)), C = new Uint8Array(bytes(c)), all = C.length, at = new Float32Array(all * 3), out = new Float32Array(all * 3), hue = new Float32Array(all * 3), g = new THREE.BufferGeometry();
  const shades = colors.map(v => new THREE.Color(v)), up = new THREE.Vector3();
  for (let k = 0; k < all; k++) {
    for (let d = 0; d < 3; d++) at[k * 3 + d] = P[k * 3 + d] * step;
    let a = M[k * 2] / 127, b = M[k * 2 + 1] / 127; const y = 1 - Math.abs(a) - Math.abs(b); if (y < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
    up.set(a, y, b).normalize().toArray(out, k * 3); shades[C[k]].toArray(hue, k * 3);
  }
  for (const [k, v] of [['position', at], ['normal', out], ['color', hue]]) g.setAttribute(k, new THREE.BufferAttribute(v, 3));
  g.setIndex(new THREE.BufferAttribute(new (wide ? Uint32Array : Uint16Array)(bytes(i)), 1)); return g;
}
/** What every model shares: colors, a fine grain, and light that does not fail. Between corners that look opposite ways the normal passes through nothing, and one such dot would blacken the whole picture through the glow. */
const sound = f => f.replaceAll('normalize(gQ)', 'normalize(gQ+vec3(1e-5,2e-5,3e-5))').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
    if(!(dot(normal,normal)>.25)) normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));`);
const colored = (key, more, relief, scale) => {
  const m = patch(grain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: THREE.DoubleSide }), 3, relief, scale), false), was = m.onBeforeCompile, old = m.customProgramCacheKey();
  m.onBeforeCompile = (q, r) => { was.call(m, q, r); q.fragmentShader = more(sound(q.fragmentShader)); }; m.customProgramCacheKey = () => old + key; return m;
};
/** The models have colors but no stones. Flat and gently bent walls get courses of ashlar, columns and statues do not; too far off to be told apart, the joints fade. */
let stone = null; const ashlar = () => {
  return stone ??= colored('ashlar', f => f.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 n=normalize(gQ+vec3(1e-5,2e-5,3e-5)), step=fwidth(gP); float bend=length(fwidth(n))/max(length(step),1e-5), wall=(1.-smoothstep(.12,.3,bend))*(1.-smoothstep(.3,.6,abs(n.y)));
      vec2 size=vec2(1.5,.62), at=vec2(abs(n.x)>abs(n.z)?gP.z:gP.x,gP.y)/size, wide=fwidth(at); at.x+=.5*mod(floor(at.y),2.);
      vec2 cell=floor(at), edge=min(fract(at),1.-fract(at)), line=1.-smoothstep(vec2(.02,.045),vec2(.02,.045)+wide*1.2,edge);
      float seen=wall*(1.-smoothstep(.12,.5,max(wide.x,wide.y))), tone=fract(sin(dot(cell,vec2(12.98,78.23)))*4375.5)-.5;
      diffuseColor.rgb*=1.+seen*(tone*.16-.26*max(line.x,line.y)); }`), .5, .45);
};
/** A scan shows its own stone. */
let own = null; const scanned = () => own ??= colored('scan', f => f, .2, .2);
const mesh = p => { const o = new THREE.Mesh(unpack(p), p.plain ? scanned() : ashlar()); o.castShadow = o.receiveShadow = true; return o; };

/** The one at x, y, z: `far` is its rough shape as packed, `file` where the fine one lies, `reach` how near one has to be to see that. A small one is gone from `gone` metres on. */
export class Monument extends THREE.LOD {
  constructor(far, file, reach, x, y, z, gone = 0) { super(); this.file = file; this.reach = reach; this.wait = 0; this.position.set(x, y, z); this.addLevel(mesh(far), 0); if (gone) this.addLevel(new THREE.Object3D(), gone, .05); }
  update(camera) {
    if (this.file && performance.now() > this.wait && this.position.distanceTo(camera.getWorldPosition(new THREE.Vector3())) < this.reach * 1.5) this.fetch();
    super.update(camera);
  }
  async fetch() {
    const file = this.file; this.file = null;
    try {
      const r = await fetch(file); if (!r.ok) throw Error(`${r.status} ${file}`);
      const fine = mesh(await r.json()); this.levels[0].distance = this.reach; this.levels[0].hysteresis = .05; this.addLevel(fine, 0); fine.updateMatrixWorld(true);
    } catch (err) { console.warn('The rough monument stays', err); this.file = file; this.wait = performance.now() + 15e3; }
  }
}
