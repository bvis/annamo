import * as THREE from 'three';
import { hash } from '../shared/hash.js';
import { clamp, lerp, smoothstep, wrap } from '../shared/numbers.js';
import { bend } from '../people/poses.js';
import { SIZE, SPINE_OF_TAIL as TAIL } from './lizardWalk.js';
/* The giant lizard, drawn: a skin over rings, moved by bones that follow lizardWalk.js. Each city gives it a coat of its own: LIZARD
   in its scenery.js. Metres in the pose it is modelled in: feet at 0, ahead is -z. All shapes are by eye. */
const V = (...a) => new THREE.Vector3(...a), X = V(1, 0, 0), Y = V(0, 1, 0);

// ---- bones: where each begins at rest, and which one it hangs on
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, JAW = 5, TAILS = 6, LEG = [12, 15], ARM = [18, 21];
const TOP = TAIL.length - 1; // the tip of the tail moves nothing
const JOINTS = [[0, 2.95, .15], [0, 3.7, -.05], [0, 4.6, -.4], [0, 5.35, -.78], [0, 5.92, -1.05], [0, 5.9, -1.25], ...TAIL.slice(0, TOP).map(([back, y]) => [0, y, back]),
  ...[-1, 1].flatMap(s => [[s * .85, 2.8, .1], [s * .98, 1.6, -.5], [s * .92, .42, .12]]), ...[-1, 1].flatMap(s => [[s * .8, 4.75, -.62], [s * 1.12, 3.95, -.6], [s * 1, 3.55, -1.2]])].map(p => V(...p));
const PARENT = [-1, 0, 1, 2, 3, 4, 0, 6, 7, 8, 9, 10, 0, 12, 13, 0, 15, 16, 2, 18, 19, 2, 21, 22];
const TIP = V(0, TAIL[TOP][1], TAIL[TOP][0]);

// ---- the skin
const TILE = 4; // metres of skin that the picture covers before it repeats
/** Everything of one material: corners with a color, a place on the picture and up to two bones each. */
class Hide {
  p = []; n = []; uv = []; c = []; b = []; w = []; i = [];
  corner(p, uv, color, [a, b = a, share = 1]) { this.p.push(p.x, p.y, p.z); this.uv.push(...uv); this.c.push(color.r, color.g, color.b); this.b.push(a, b, 0, 0); this.w.push(share, 1 - share, 0, 0); }
  /** A skin over rings [x, y, z, half width, half height, bones], each square to the way the row runs. The seam lies underneath.
      paint(up, k) colors a corner: `up` from -1 below to 1 on top, k from 0 to 1 along the row. */
  loft(rings, paint, seg = 20) {
    const P = rings.map(r => V(...r)), dir = V(), right = V(), up = V(), q = V(), first = this.p.length / 3, g = new THREE.BufferGeometry(), index = []; let along = 0;
    rings.forEach(([, , , rx, ry, bones], i) => {
      dir.copy(P[Math.min(i + 1, P.length - 1)]).sub(P[Math.max(0, i - 1)]).normalize(); right.copy(X).addScaledVector(dir, -dir.x).normalize(); up.crossVectors(right, dir);
      if (i) along += P[i].distanceTo(P[i - 1]);
      const round = Math.PI * (rx + ry);
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg - .25) * 2 * Math.PI;
        q.copy(P[i]).addScaledVector(right, Math.cos(a) * rx).addScaledVector(up, Math.sin(a) * ry);
        this.corner(q, [along / TILE, (k / seg - .5) * round / TILE], paint(Math.sin(a), i / (rings.length - 1)), bones);
        if (i && k < seg) { const c = first + i * (seg + 1) + k, d = c - seg - 1; index.push(d, c, d + 1, d + 1, c, c + 1); }
      }
    });
    // Which way it faces, with the two sides of the seam as one.
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p.slice(first * 3), 3)); g.setIndex(index.map(i => i - first)); g.computeVertexNormals();
    const n = g.attributes.normal, one = V(), other = V();
    for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg; one.fromBufferAttribute(n, a).add(other.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, ...one); n.setXYZ(b, ...one); }
    this.n.push(...n.array); this.i.push(...index);
  }
  /** A finished shape in one color. */
  add(g, color, bones) {
    const at = g.attributes.position, first = this.p.length / 3, C = new THREE.Color(color), p = V();
    for (let i = 0; i < at.count; i++) this.corner(p.fromBufferAttribute(at, i), [0, 0], C, bones);
    this.n.push(...g.attributes.normal.array); this.i.push(...Array.from(g.index?.array ?? at.array.slice(0, at.count).map((_, i) => i), i => i + first));
  }
  geometry() {
    const g = new THREE.BufferGeometry(), put = (name, a, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    put('position', this.p, 3); put('normal', this.n, 3); put('uv', this.uv, 2); put('color', this.c, 3); put('skinWeight', this.w, 4);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.b, 4)); g.setIndex(this.i); return g;
  }
}
const T = i => TAILS + i;
/** From the tip of the tail to the snout: thick all the way, with a small head and a short snout. */
const TRUNK = [
  [0, .42, 8.02, .03, .03, [T(5)]], [0, .43, 7.6, .15, .16, [T(5)]], [0, .45, 7, .26, .27, [T(5), T(4), .5]], [0, .55, 5.9, .44, .46, [T(4), T(3), .5]], [0, .8, 4.7, .62, .66, [T(3), T(2), .5]],
  [0, 1.2, 3.5, .84, .9, [T(2), T(1), .5]], [0, 1.8, 2.3, 1.06, 1.13, [T(1), T(0), .5]], [0, 2.45, 1.2, 1.28, 1.3, [T(0), HIPS, .5]], [0, 2.92, .45, 1.4, 1.38, [HIPS]], [0, 3.48, 0, 1.36, 1.4, [SPINE, HIPS, .4]],
  [0, 4.08, -.2, 1.3, 1.32, [SPINE, CHEST, .7]], [0, 4.63, -.4, 1.26, 1.16, [CHEST, SPINE, .7]], [0, 5.08, -.58, 1.06, .96, [CHEST]], [0, 5.44, -.75, .82, .82, [NECK, CHEST, .6]], [0, 5.75, -.92, .66, .68, [NECK, HEAD, .7]],
  [0, 6.03, -1.08, .56, .56, [HEAD, NECK, .7]], [0, 6.22, -1.3, .56, .48, [HEAD]], [0, 6.25, -1.65, .53, .42, [HEAD]], [0, 6.15, -1.94, .42, .31, [HEAD]], [0, 6.1, -2.2, .36, .27, [HEAD]], [0, 6.07, -2.38, .24, .18, [HEAD]], [0, 6.06, -2.45, .06, .05, [HEAD]]
];
const CHIN = [[0, 5.86, -1.15, .36, .24], [0, 5.8, -1.4, .5, .26], [0, 5.79, -1.75, .44, .2], [0, 5.83, -2.05, .35, .15], [0, 5.86, -2.25, .26, .11], [0, 5.88, -2.36, .11, .06], [0, 5.88, -2.4, .02, .02]].map(r => [...r, [JAW]]);
const legOf = (s, [thigh, shin, foot]) => [[s * .6, 3.35, .15, .4, .65, [HIPS]], [s * .85, 2.95, .1, .74, 1, [thigh, HIPS, .6]], [s * .98, 2.35, -.12, .74, .95, [thigh]], [s * 1.02, 1.85, -.4, .57, .68, [thigh]], [s * .98, 1.55, -.46, .5, .54, [thigh, shin, .5]],
  [s * .96, 1.2, -.25, .43, .49, [shin]], [s * .92, .8, -.02, .38, .41, [shin]], [s * .92, .45, .1, .39, .42, [shin, foot, .5]], [s * .92, .18, .1, .4, .42, [foot]]];
const soleOf = (s, foot) => [[s * .92, .22, .62, .16, .12], [s * .92, .26, .45, .37, .25], [s * .92, .3, .08, .47, .31], [s * .93, .25, -.4, .58, .26], [s * .94, .18, -.8, .63, .18], [s * .94, .12, -1, .5, .1]].map(r => [...r, [foot]]);
const armOf = (s, [upper, fore, hand]) => [[s * .65, 4.9, -.6, .36, .4, [CHEST]], [s * .9, 4.68, -.62, .4, .44, [upper, CHEST, .7]], [s * 1.04, 4.3, -.62, .3, .34, [upper]], [s * 1.16, 3.98, -.62, .25, .29, [upper, fore, .5]],
  [s * 1.12, 3.78, -.88, .24, .25, [fore]], [s * 1.04, 3.58, -1.16, .19, .19, [fore, hand, .5]], [s * 1.01, 3.5, -1.32, .24, .16, [hand]], [s * 1, 3.45, -1.48, .18, .1, [hand]]];

/** Where the back runs, `k` from 0 at the tip of the tail to 1 at the snout. */
function ridge(k) {
  const at = k * (TRUNK.length - 1), i = Math.min(TRUNK.length - 2, Math.floor(at)), t = at - i, [a, b] = [TRUNK[i], TRUNK[i + 1]], dir = V(0, b[1] - a[1], b[2] - a[2]).normalize(), up = X.clone().cross(dir);
  const high = lerp(a[4], b[4], t);
  return { p: V(0, lerp(a[1], b[1], t), lerp(a[2], b[2], t)).addScaledVector(up, high), up, dir, wide: lerp(a[3], b[3], t), high, bones: (t < .5 ? a : b)[5] };
}
/** A jagged plate, one long and one high, its points swept to the tail. */
const LEAF = [[-.45, -.12], [-.62, .3], [-.4, .34], [-.56, .66], [-.24, .6], [-.3, 1.05], [-.02, .7], [.14, .84], [.18, .52], [.4, .52], [.3, .28], [.48, .14], [.45, -.12]];
/** Three rows of plates down the back, the middle one by far the highest, between the shoulders. */
function crest(plates, color) {
  for (let i = 0; i < 16; i++) for (const row of [-1, 0, 1]) {
    const k = .09 + (i + Math.abs(row) * .5) / 16 * .6, { p, up, dir, wide, high, bones } = ridge(k), tall = (.2 + 1.2 * Math.exp(-(((k - .47) / .16) ** 2))) * (row ? .48 : 1) * (i % 2 ? .82 : 1);
    const out = up.clone().multiplyScalar(Math.cos(row * .72)).addScaledVector(X, Math.sin(row * .72)), along = dir.clone(), side = along.clone().cross(out).normalize();
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(LEAF.map(q => new THREE.Vector2(...q))), { depth: .16, bevelEnabled: false }).translate(0, 0, -.08);
    g.scale(tall * .85, tall, 1).applyMatrix4(new THREE.Matrix4().makeBasis(along, out, side)).applyMatrix4(new THREE.Matrix4().makeRotationAxis(out, i % 2 ? .4 : -.4)); // turned in turn, so that they show from behind too
    g.translate(Math.sin(row * .72) * wide, p.y - up.y * high * (1 - Math.cos(row * .72)), p.z - up.z * high * (1 - Math.cos(row * .72)));
    plates.add(g, new THREE.Color(color).multiplyScalar(row ? .8 : 1), bones);
  }
}
const spike = (r, l, at, turn) => new THREE.ConeGeometry(r, l, 6).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn))).translate(...at);
const blob = (at, [x, y, z]) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z).translate(...at);
/** Eyes under heavy brows, nostrils, teeth and claws. */
function details(hide, { eye, back, claws = '#d8d2bf' }) {
  const brow = new THREE.Color(back).multiplyScalar(.7);
  for (const s of [-1, 1]) {
    hide.add(blob([s * .44, 6.36, -1.7], [.11, .1, .14]), eye, [HEAD]); hide.add(blob([s * .535, 6.36, -1.75], [.03, .075, .035]), '#0c0b09', [HEAD]); hide.add(blob([s * .56, 6.39, -1.77], [.013, .016, .015]), '#fff', [HEAD]);
    hide.add(blob([s * .4, 6.5, -1.68], [.2, .09, .3]), brow, [HEAD]);
    hide.add(spike(.11, .26, [s * .38, 6.56, -1.24], [.7, 0, -s * .4]), brow, [HEAD]);
    hide.add(blob([s * .13, 6.19, -2.4], [.045, .035, .04]), '#141110', [HEAD]);
    for (let i = 0; i < 7; i++) { const t = i / 6, z = lerp(-1.55, -2.32, t), wide = lerp(.47, .2, t ** 1.5); hide.add(spike(.045, .17, [s * wide, 5.92, z], [Math.PI, 0, 0]), '#eee6cc', [HEAD]); hide.add(spike(.038, .14, [s * (wide - .06), 5.99, z + .06], [0, 0, 0]), '#eee6cc', [JAW]); }
    const foot = LEG[(s + 1) / 2] + 2, hand = ARM[(s + 1) / 2] + 2;
    for (const u of [-.4, 0, .4]) hide.add(spike(.11, .36, [s * .94 + u, .12, -1.1 + Math.abs(u) * .3], [-Math.PI / 2 - .12, 0, 0]), claws, [foot]);
    for (const u of [-.13, 0, .13]) hide.add(spike(.05, .26, [s + u, 3.4, -1.62 + Math.abs(u) * .4], [-Math.PI / 2 - .35, 0, 0]), claws, [hand]);
  }
}
/** The body in three parts: the skin, which carries the picture, what is plain, and the plates of the back, which light up. */
export function shape(coat) {
  const skin = new Hide(), plain = new Hide(), plates = new Hide(), back = new THREE.Color(coat.back), belly = new THREE.Color(coat.belly), mouth = new THREE.Color('#8d3038'), mix = new THREE.Color();
  const body = up => mix.copy(belly).lerp(back, smoothstep(-.82, -.45, up)), limb = up => mix.copy(back).multiplyScalar(.92 + .08 * up);
  skin.loft(TRUNK, body, 28); skin.loft(CHIN, up => up > .45 ? mix.copy(mouth) : mix.copy(belly).lerp(back, smoothstep(-.4, .2, up)), 20);
  [-1, 1].forEach((s, i) => { const leg = [0, 1, 2].map(k => LEG[i] + k), arm = [0, 1, 2].map(k => ARM[i] + k); skin.loft(legOf(s, leg), limb, 18); skin.loft(soleOf(s, leg[2]), limb, 14); skin.loft(armOf(s, arm), limb, 14); });
  crest(plates, coat.crest); details(plain, coat);
  return [skin.geometry(), plain.geometry(), plates.geometry()];
}

// ---- the picture on the skin
/** Cells round scattered points, as scales or as broken tiles, that go on without a seam. Without `tiles` the scales are grey and take
    the color of the body, with dark `spots` between them. */
export function pattern({ tiles, grout = '#5a5a5a', cells = 44, spots }, size = 512) {
  const data = new Uint8Array(size * size * 4), at = (i, j) => { i = (i + cells) % cells; j = (j + cells) % cells; return [hash(i, j, 1), hash(i, j, 2), hash(i, j, 3), hash(i, j, 4)]; }, points = Array.from({ length: cells * cells }, (_, k) => at(k % cells, k / cells | 0));
  const rgb = c => new THREE.Color(c).getHex(THREE.SRGBColorSpace), parts = c => { const h = rgb(c); return [h >> 16, h >> 8 & 255, h & 255]; }, colors = tiles?.map(parts), joint = parts(grout), dark = spots && parts(spots);
  const blot = (i, j) => { const w = 2 * Math.PI / cells, a = i * w, b = j * w; return Math.sin(3 * a + 2 * Math.sin(2 * b)) + Math.sin(4 * b + 1.7 * Math.sin(3 * a) + 1) + .6 * Math.sin(7 * a - 5 * b); };
  const shade = Array.from(points, ([, , r, s], k) => {
    const light = .82 + .3 * s; if (colors) return colors[Math.min(colors.length - 1, r * colors.length | 0)].map(v => v * light);
    const on = dark && blot(k % cells, k / cells | 0) + (r - .5) > 1.05; return (on ? dark : [226, 226, 226]).map(v => v * light);
  });
  for (let y = 0, o = 0; y < size; y++) for (let x = 0; x < size; x++, o += 4) {
    const u = x / size * cells, v = y / size * cells, I = Math.floor(u), J = Math.floor(v); let best = 9, next = 9, own = 0;
    for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) {
      const k = (j + cells) % cells * cells + (i + cells) % cells, d = Math.hypot(i + .15 + points[k][0] * .7 - u, j + .15 + points[k][1] * .7 - v);
      if (d < best) { next = best; best = d; own = k; } else if (d < next) next = d;
    }
    const k = smoothstep(.04, .16, next - best); for (let c = 0; c < 3; c++) data[o + c] = clamp(lerp(joint[c], shade[own][c], k), 0, 255); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---- how it moves
const tilt = (q, a) => q.setFromAxisAngle(X, a), between = (a, b) => b.clone().sub(a);
export class LizardBody {
  constructor(parent, coat) {
    this.g = new THREE.Group(); parent.add(this.g);
    this.bones = JOINTS.map(() => new THREE.Bone()); for (const b of this.bones) this.g.add(b);
    this.places = JOINTS.map(p => p.clone()); this.turns = JOINTS.map(() => new THREE.Quaternion());
    const [skin, plain, plates] = shape(coat), look = { vertexColors: true, roughness: coat.rough ?? .7 };
    const skeleton = new THREE.Skeleton(this.bones, JOINTS.map(j => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z)));
    this.meshes = [[skin, { ...look, map: pattern(coat) }], [plain, { ...look, roughness: .45 }], [plates, { ...look, roughness: .5, emissive: '#35c4ff', emissiveIntensity: 0 }]].map(([g, m]) => {
      const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial(m)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.g.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); return mesh;
    });
  }
  /** Puts a bone where its parent has it now, turned by `q`. */
  hang(j, q) {
    const p = PARENT[j]; this.turns[j].copy(q); if (p < 0) return;
    this.places[j].copy(JOINTS[j]).sub(JOINTS[p]).applyQuaternion(this.turns[p]).add(this.places[p]);
  }
  /** From the city into the space of the body, which stands at `me`. */
  local(me, x, y, z) { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), dx = x - me.x, dz = z - me.z; return V(dx * c + dz * s, y - me.y, dz * c - dx * s).divideScalar(this.size); }
  update(me, walk, first) {
    this.size = SIZE * (1 - .35 * walk.duck); // under a bridge it also squeezes itself smaller
    const { duck, mouth, turn, phase, time } = walk, run = smoothstep(4, 9, Math.abs(walk.pace)), going = clamp(Math.abs(walk.pace) / 2.5), step = Math.sin(phase * 2 * Math.PI), breath = Math.sin(time * 1.6) * .012;
    const lean = -(.3 * run + 1.3 * duck) + .16 * mouth + breath, q = new THREE.Quaternion(), roll = new THREE.Quaternion();
    this.places[HIPS].copy(JOINTS[HIPS]).add(V(step * .1 * going, walk.bob / this.size - duck * 1.6, 0));
    this.hang(HIPS, tilt(q, lean * .4).multiply(roll.setFromAxisAngle(V(0, 0, 1), step * .035 * going)));
    this.hang(SPINE, tilt(q, lean * .7).premultiply(roll.setFromAxisAngle(Y, -step * .06 * going - clamp(turn, -1.5, 1.5) * .06)));
    this.hang(CHEST, tilt(q, lean).premultiply(roll.setFromAxisAngle(Y, -step * .1 * going - clamp(turn, -1.5, 1.5) * .13)));
    // The head stays level and looks where the way goes.
    const aside = roll.setFromAxisAngle(Y, -clamp(turn, -1.5, 1.5) * .3 + Math.sin(time * .5) * .06 * (1 - going)).clone();
    this.hang(NECK, tilt(q, lean * .55 + mouth * .25).premultiply(aside));
    this.hang(HEAD, tilt(q, lean * .12 + mouth * .5 + breath).premultiply(aside));
    this.hang(JAW, tilt(q, lean * .12 + mouth * .5 - mouth * .55 - .02).premultiply(aside));
    this.wag(me, walk.tail); this.stand(me, walk.feet); this.swing({ lean, mouth, duck, step: step * going, run });
    this.bones.forEach((b, i) => { b.position.copy(this.places[i]); b.quaternion.copy(this.turns[i]); });
    for (const j of [HEAD, JAW]) { this.bones[j].scale.setScalar(first ? .001 : 1); if (first) this.bones[j].position.copy(this.places[NECK]); } // nobody sees their own head
    this.g.position.set(me.x, me.y, me.z); this.g.rotation.set(0, -me.yaw, 0); this.g.scale.setScalar(this.size);
    this.meshes[2].material.emissiveIntensity = mouth * 1.6; // it roars, and its back shines
  }
  wag(me, tail) {
    const at = tail.map(p => this.local(me, p.x, p.y, p.z)), q = new THREE.Quaternion();
    for (let i = 0; i < TOP; i++) {
      const rest = between(JOINTS[T(i)], i + 1 < TOP ? JOINTS[T(i + 1)] : TIP).normalize();
      this.hang(T(i), q.setFromUnitVectors(rest, between(at[i], at[i + 1]).normalize()));
    }
  }
  /** Bends the legs so that the feet stand where they were put down. */
  stand(me, feet) {
    const q = new THREE.Quaternion();
    feet.forEach((f, i) => {
      const [thigh, shin, foot] = [0, 1, 2].map(k => LEG[i] + k), l = JOINTS[thigh].distanceTo(JOINTS[shin]), r = JOINTS[shin].distanceTo(JOINTS[foot]);
      this.hang(thigh, q.identity()); const hip = this.places[thigh], end = this.local(me, f.x, f.y, f.z).add(V(0, JOINTS[foot].y, 0)).sub(hip).clampLength(.6, l + r - .01).add(hip), knee = bend(hip, end, V(f.side * .12, .1, -1), l, r);
      this.hang(thigh, q.setFromUnitVectors(between(JOINTS[thigh], JOINTS[shin]).normalize(), between(hip, knee).normalize()));
      this.hang(shin, q.setFromUnitVectors(between(JOINTS[shin], JOINTS[foot]).normalize(), between(knee, end).normalize()));
      this.hang(foot, tilt(q, -f.up * .55).premultiply(new THREE.Quaternion().setFromAxisAngle(Y, -wrap(f.yaw - me.yaw))));
    });
  }
  swing({ lean, mouth, duck, step, run }) {
    const q = new THREE.Quaternion(), out = new THREE.Quaternion();
    [-1, 1].forEach((s, i) => {
      const base = lean * (1 - duck * .8), a = base + s * step * .22 + mouth * .35 + run * .25;
      this.hang(ARM[i], tilt(q, a).premultiply(out.setFromAxisAngle(V(0, 0, 1), s * mouth * .5)));
      this.hang(ARM[i] + 1, tilt(q, a + .12 + s * step * .12 + mouth * .4).premultiply(out)); this.hang(ARM[i] + 2, tilt(q, a - .1 + mouth * .5).premultiply(out));
    });
  }
}
