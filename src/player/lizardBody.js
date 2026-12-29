import * as THREE from 'three';
import { hash } from '../shared/hash.js';
import { clamp, lerp, smoothstep, wrap } from '../shared/numbers.js';
import { bend } from '../people/poses.js';
import { TAIL } from './lizardWalk.js';
/* The giant lizard, drawn: a skin over rings, moved by bones that follow lizardWalk.js. Each city gives it a coat of its own: LIZARD
   in its scenery.js. Metres in the pose it is modelled in: feet at 0, ahead is -z. All shapes are by eye. */
const V = (...a) => new THREE.Vector3(...a), X = V(1, 0, 0), Y = V(0, 1, 0);

// ---- bones: where each begins at rest, and which one it hangs on
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, JAW = 5, TAILS = 6, LEG = [12, 15], ARM = [18, 21];
const TOP = TAIL.length - 1; // the tip of the tail moves nothing
const JOINTS = [[0, 2.95, .15], [0, 3.7, -.05], [0, 4.6, -.4], [0, 5.35, -.78], [0, 5.92, -1.05], [0, 5.9, -1.25], ...TAIL.slice(0, TOP).map(([back, y]) => [0, y, back]),
  ...[-1, 1].flatMap(s => [[s * .72, 2.8, .1], [s * .84, 1.6, -.5], [s * .8, .42, .12]]), ...[-1, 1].flatMap(s => [[s * .8, 4.75, -.62], [s * 1.12, 3.95, -.6], [s * 1, 3.55, -1.2]])].map(p => V(...p));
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
/** From the tip of the tail to the snout. */
const TRUNK = [
  [0, .65, 6.72, .02, .02, [T(5)]], [0, .67, 6.4, .1, .11, [T(5)]], [0, .7, 5.9, .17, .19, [T(5), T(4), .5]], [0, .85, 5, .27, .3, [T(4), T(3), .5]], [0, 1.15, 4.05, .4, .43, [T(3), T(2), .5]],
  [0, 1.6, 3.1, .56, .58, [T(2), T(1), .5]], [0, 2.1, 2.15, .76, .77, [T(1), T(0), .5]], [0, 2.52, 1.2, .96, .95, [T(0), HIPS, .5]], [0, 2.92, .45, 1.1, 1.1, [HIPS]], [0, 3.45, 0, 1.16, 1.15, [SPINE, HIPS, .4]],
  [0, 4.05, -.25, 1.12, 1.08, [SPINE, CHEST, .7]], [0, 4.6, -.46, 1.04, .94, [CHEST, SPINE, .7]], [0, 5.02, -.64, .82, .76, [CHEST]], [0, 5.36, -.8, .6, .6, [NECK, CHEST, .6]], [0, 5.66, -.95, .5, .5, [NECK, HEAD, .7]],
  [0, 5.93, -1.12, .5, .46, [HEAD, NECK, .7]], [0, 6.1, -1.4, .55, .42, [HEAD]], [0, 6.13, -1.75, .52, .37, [HEAD]], [0, 6.06, -2.1, .41, .28, [HEAD]], [0, 5.99, -2.45, .32, .2, [HEAD]], [0, 5.95, -2.72, .21, .13, [HEAD]], [0, 5.94, -2.82, .06, .04, [HEAD]]
];
const CHIN = [[0, 5.78, -1.15, .3, .2], [0, 5.72, -1.4, .47, .2], [0, 5.71, -1.8, .43, .16], [0, 5.74, -2.2, .34, .12], [0, 5.77, -2.5, .26, .09], [0, 5.79, -2.68, .15, .06], [0, 5.79, -2.74, .03, .02]].map(r => [...r, [JAW]]);
const legOf = (s, [thigh, shin, foot]) => [[s * .5, 3.35, .15, .3, .5, [HIPS]], [s * .7, 2.95, .1, .56, .78, [thigh, HIPS, .6]], [s * .82, 2.35, -.12, .55, .74, [thigh]], [s * .86, 1.85, -.4, .43, .53, [thigh]], [s * .84, 1.55, -.46, .38, .42, [thigh, shin, .5]],
  [s * .82, 1.2, -.25, .32, .37, [shin]], [s * .8, .8, -.02, .27, .29, [shin]], [s * .8, .45, .1, .28, .3, [shin, foot, .5]], [s * .8, .18, .1, .29, .3, [foot]]];
const soleOf = (s, foot) => [[s * .8, .2, .5, .12, .1], [s * .8, .22, .36, .27, .2], [s * .8, .25, .05, .34, .25], [s * .81, .2, -.4, .42, .2], [s * .82, .14, -.75, .46, .14], [s * .82, .1, -.92, .36, .08]].map(r => [...r, [foot]]);
const armOf = (s, [upper, fore, hand]) => [[s * .6, 4.9, -.6, .28, .3, [CHEST]], [s * .84, 4.68, -.62, .3, .33, [upper, CHEST, .7]], [s * 1, 4.3, -.62, .24, .27, [upper]], [s * 1.12, 3.98, -.62, .2, .23, [upper, fore, .5]],
  [s * 1.08, 3.78, -.88, .19, .2, [fore]], [s * 1.01, 3.58, -1.16, .15, .15, [fore, hand, .5]], [s * .99, 3.5, -1.32, .2, .13, [hand]], [s * .98, 3.45, -1.48, .16, .08, [hand]]];

/** Where the back runs, `k` from 0 at the tip of the tail to 1 at the snout. */
function ridge(k) {
  const at = k * (TRUNK.length - 1), i = Math.min(TRUNK.length - 2, Math.floor(at)), t = at - i, [a, b] = [TRUNK[i], TRUNK[i + 1]], dir = V(0, b[1] - a[1], b[2] - a[2]).normalize(), up = X.clone().cross(dir);
  return { p: V(0, lerp(a[1], b[1], t), lerp(a[2], b[2], t)).addScaledVector(up, lerp(a[4], b[4], t)), up, dir, bones: (t < .5 ? a : b)[5] };
}
/** Plates along the back, highest between the shoulders. */
function crest(hide, color) {
  for (let i = 0; i < 27; i++) {
    const k = .1 + i / 26 * .64, { p, up, dir, bones } = ridge(k), high = .14 + .62 * Math.exp(-(((k - .53) / .17) ** 2)), g = new THREE.ConeGeometry(high * .5, high * 1.25, 4);
    const turn = new THREE.Matrix4().makeBasis(X, up.clone().addScaledVector(dir, -.35).normalize(), X.clone().cross(up.clone().addScaledVector(dir, -.35).normalize()));
    g.scale(.24, 1, 1).translate(0, high * .42, 0).applyMatrix4(turn).translate(p.x, p.y, p.z); hide.add(g, i % 2 ? color : new THREE.Color(color).multiplyScalar(.82), bones);
  }
}
const spike = (r, l, at, turn) => new THREE.ConeGeometry(r, l, 6).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn))).translate(...at);
const blob = (at, [x, y, z]) => new THREE.SphereGeometry(1, 14, 10).scale(x, y, z).translate(...at);
/** Eyes, nostrils, teeth and claws. */
function details(hide, { eye, claws = '#2b2722' }) {
  for (const s of [-1, 1]) {
    hide.add(blob([s * .42, 6.3, -1.72], [.15, .16, .17]), eye, [HEAD]); hide.add(blob([s * .535, 6.31, -1.76], [.04, .115, .055]), '#0c0b09', [HEAD]); hide.add(blob([s * .565, 6.36, -1.79], [.018, .022, .02]), '#fff', [HEAD]);
    hide.add(blob([s * .12, 6.03, -2.72], [.035, .028, .045]), '#1b1613', [HEAD]);
    for (let i = 0; i < 7; i++) { const t = i / 6, z = lerp(-1.6, -2.66, t), wide = lerp(.44, .17, t ** 1.5); hide.add(spike(.035, .13, [s * wide, 5.81, z], [Math.PI, 0, 0]), '#f3ecd8', [HEAD]); hide.add(spike(.03, .11, [s * (wide - .06), 5.87, z + .07], [0, 0, 0]), '#f3ecd8', [JAW]); }
    const foot = LEG[(s + 1) / 2] + 2, hand = ARM[(s + 1) / 2] + 2;
    for (const u of [-.3, 0, .3]) hide.add(spike(.085, .34, [s * .82 + u, .1, -1.02 + Math.abs(u) * .35], [-Math.PI / 2 - .12, 0, 0]), claws, [foot]);
    for (const u of [-.12, 0, .12]) hide.add(spike(.04, .22, [s * .98 + u, 3.41, -1.6 + Math.abs(u) * .4], [-Math.PI / 2 - .35, 0, 0]), claws, [hand]);
  }
}
/** The body in two parts: the skin, which carries the picture, and what is plain: crest, eyes, teeth and claws. */
export function shape(coat) {
  const skin = new Hide(), plain = new Hide(), back = new THREE.Color(coat.back), belly = new THREE.Color(coat.belly), mouth = new THREE.Color('#8d3038'), mix = new THREE.Color();
  const body = up => mix.copy(belly).lerp(back, smoothstep(-.72, -.3, up)), limb = up => mix.copy(back).multiplyScalar(.92 + .08 * up);
  skin.loft(TRUNK, body, 28); skin.loft(CHIN, up => up > .45 ? mix.copy(mouth) : mix.copy(belly).lerp(back, smoothstep(-.4, .2, up)), 20);
  [-1, 1].forEach((s, i) => { const leg = [0, 1, 2].map(k => LEG[i] + k), arm = [0, 1, 2].map(k => ARM[i] + k); skin.loft(legOf(s, leg), limb, 18); skin.loft(soleOf(s, leg[2]), limb, 14); skin.loft(armOf(s, arm), limb, 14); });
  crest(plain, coat.crest); details(plain, coat);
  return [skin.geometry(), plain.geometry()];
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
    const [skin, plain] = shape(coat), look = { vertexColors: true, roughness: coat.rough ?? .7 };
    const skeleton = new THREE.Skeleton(this.bones, JOINTS.map(j => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z)));
    this.meshes = [[skin, { ...look, map: pattern(coat) }], [plain, { ...look, roughness: .45 }]].map(([g, m]) => {
      const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial(m)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.g.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); return mesh;
    });
  }
  /** Puts a bone where its parent has it now, turned by `q`. */
  hang(j, q) {
    const p = PARENT[j]; this.turns[j].copy(q); if (p < 0) return;
    this.places[j].copy(JOINTS[j]).sub(JOINTS[p]).applyQuaternion(this.turns[p]).add(this.places[p]);
  }
  /** From the city into the space of the body, which stands at `me`. */
  local(me, x, y, z) { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), dx = x - me.x, dz = z - me.z; return V(dx * c + dz * s, y - me.y, dz * c - dx * s); }
  update(me, walk, first) {
    const { duck, mouth, turn, phase, time } = walk, run = smoothstep(4, 9, Math.abs(walk.pace)), going = clamp(Math.abs(walk.pace) / 2.5), step = Math.sin(phase * 2 * Math.PI), breath = Math.sin(time * 1.6) * .012;
    const lean = -(.3 * run + 1.05 * duck) + .16 * mouth + breath, q = new THREE.Quaternion(), roll = new THREE.Quaternion();
    this.places[HIPS].copy(JOINTS[HIPS]).add(V(step * .1 * going, walk.bob - duck * 1.1, 0));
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
    this.g.position.set(me.x, me.y, me.z); this.g.rotation.set(0, -me.yaw, 0);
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
