import * as THREE from 'three';
/* Crowns of broad-leaved trees. Limbs leave the trunk, fork, and carry twigs with leaves at their ends; each twig is a folded
   card of foliage.webp (tools/foliage.py) that hangs on its limb. What breeze.js needs to move them goes along with every corner:
   aHinge — where its twig is attached, and the twig's own beat; 0 for things without a twig, -1 for wood;
   aBend  — how far it follows its limb, that limb's beat, how far it follows its branch, that branch's beat. */
const tau = Math.PI * 2, fair = 2.39996, Y = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
const noise = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + .7) * 43758.5453; return x - Math.floor(x); };
const HEART = V(0, 7, 0), TWIG = 1.6; // meters from edge to edge of the twig's picture
/** The outline of a kind of tree, from that of a round one. Moves limbs and clumps; twigs keep their size. */
const OUTLINE = {
  round: p => p,
  wide: p => p.setY(6.7 + (p.y - 7) * .67),
  spire: p => { const w = Math.max(.39, 1 - (p.y - 6) * .13); return p.set(p.x * w, p.y, p.z * w); },
  oval: p => p.set(p.x * .72, 7 + (p.y - 7) * 1.12, p.z * .72)
};
/* Trees whose shape is not a ball pushed about. Each says where its limbs run from and to, and where its clumps of twigs sit:
   heart  the height that the shade and the light are reckoned from
   limbs  [height on the trunk, fork] for each
   clump  [place, how much it looks up (0..1), how far out (0..1)] for number k of n
   lift   what the twigs add to their upward lean; size of a twig, and twigs more or less per clump */
const ring = (r, a, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
const PADS = [[1.5, 7.9, .3, 2.1], [-1.7, 7, -.5, 1.8], [.2, 9.3, -1.1, 1.7], [-.4, 6, 1.7, 1.5], [1.1, 6.4, -1.8, 1.3]];
export const FORMS = {
  // the stone pine: bare limbs that fan out to one wide, flat roof
  umbrella: { heart: 6.4, lift: .45, size: 1.14, clumps: 1.12,
    limbs: i => [4.3 + i * .2, ring(1.5 + .5 * noise(i), i * fair, 7.1 + .5 * noise(i, 2))],
    clump: (k, n) => { const R = Math.sqrt((k + .5) / n), a = k * fair, low = k % 4 === 3;
      return [ring(4.3 * R * (low ? .82 : 1), a, 9.1 - 1.55 * R * R - (low ? .65 : 0) + .4 * (noise(k, 1) - .5)), low ? .25 : 1 - .35 * R, R]; } },
  // the Aleppo pine: a few loose clouds at uneven heights, with sky between them
  aleppo: { heart: 6.8, lift: .35, size: 1, clumps: 1,
    limbs: i => { const [x, y, z] = PADS[i % PADS.length]; return [3 + i * .45, V(x * .55 + .15 * (noise(i) - .5), y - .7 - (i > 4 ? .8 : 0), z * .55)]; },
    clump: (k, n) => { const [x, y, z, r] = PADS[k % PADS.length], q = (k / PADS.length | 0) + .5, R = Math.sqrt(q / Math.ceil(n / PADS.length)), a = k * fair;
      return [V(x, y + .55 * (noise(k, 1) - .4) - .3 * R, z).add(ring(r * R, a, 0)), .8 - .4 * R, .4 + .6 * R]; } },
  // the bottle tree's crown: dense, round below and drawn to a soft point
  bottle: { heart: 6, lift: .1, size: .95, clumps: 1,
    limbs: i => [2.8 + i * .5, ring(.55 + .25 * noise(i), i * fair, 4.3 + i * .55)],
    clump: (k, n) => { const t = (k + .5) / n, a = k * fair, w = 2.45 * Math.sin(Math.PI * (.2 + .76 * t)) * (.62 + .38 * noise(k, 1));
      return [ring(w, a, 4 + 5.4 * t), t, w / 2.45]; } },
  // the cypress: a closed green flame from near the ground
  column: { heart: 6, lift: 2.1, size: .9, clumps: 1.1, slim: true, full: true,
    limbs: i => [.7 + i * 1.3, ring(.16, i * fair, 1.9 + i * 1.3)],
    clump: (k, n) => { const t = (k + .5) / n, a = k * fair, w = .48 * Math.sin(Math.PI * (.14 + .8 * t)) * (.75 + .25 * noise(k, 1));
      return [ring(w, a, 1 + 9.6 * t), .25 + .75 * t, .8]; } },
  // cedars and their like: flat tiers that narrow to the top
  cone: { heart: 5.5, lift: -.12, size: 1, clumps: 1.1, full: true, taper: .6,
    limbs: i => [2.4 + i * .95, ring(1.2 - .15 * i, i * fair, 2.6 + i * 1.02)],
    clump: (k, n) => { const t = (k + .5) / n, a = k * fair, R = .72 + .28 * noise(k, 1);
      return [ring(3.7 * Math.pow(1 - t, .85) * R, a, 2.7 + 8.3 * t + .25 * (noise(k, 2) - .5)), .25 + .75 * t, R]; } },
  // the olive: low, round and airy on a forked stump
  olive: { heart: 4.4, lift: .3, size: .8, clumps: 1,
    limbs: i => [1.3 + i * .12, ring(.75 + .4 * noise(i), i * fair, 2.8 + .25 * i)],
    clump: (k, n) => { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * fair, R = .55 + .45 * noise(k, 1);
      return [V(Math.cos(a) * r * 2.6 * R, 4.4 + y * 1.8 * R, Math.sin(a) * r * 2.6 * R), y * .5 + .5, R]; } },
  // the ginkgo: a narrow, open spire on limbs that reach up
  ginkgo: { heart: 6.6, lift: .8, size: .95, clumps: 1.1, taper: .35,
    limbs: i => [2.6 + i * .75, ring(.7 + .4 * noise(i), i * fair, 4.2 + i * .78)],
    clump: (k, n) => { const t = (k + .5) / n, a = k * fair, w = 2.5 * (1 - .72 * t) * (.55 + .45 * noise(k, 1));
      return [ring(w, a, 3.9 + 6.4 * t + .5 * (noise(k, 2) - .5)), t, w / 2.5]; } },
  // the magnolia: closed and glossy from low down
  magnolia: { heart: 5.2, lift: .25, size: .92, clumps: 1.1, full: true, taper: .3,
    limbs: i => [1.8 + i * .7, ring(1.1 - .08 * i, i * fair, 2.9 + i * .9)],
    clump: (k, n) => { const t = (k + .5) / n, a = k * fair, w = 2.9 * Math.sin(Math.PI * (.3 + .66 * t)) * (.7 + .3 * noise(k, 1));
      return [ring(w, a, 2.8 + 6.4 * t), .2 + .8 * t, w / 2.9]; } },
  // the mulberry: a broad low dome
  mulberry: { heart: 4.8, lift: .15, size: 1, clumps: 1.05,
    limbs: i => [2.1 + i * .22, ring(1.4 + .6 * noise(i), i * fair, 4.3 + .9 * noise(i, 2))],
    clump: (k, n) => { const R = Math.sqrt((k + .5) / n), a = k * fair, low = k % 3 === 2;
      return [ring(3.5 * R, a, 7.5 - 2.4 * R * R - (low ? 1.4 : 0) + .5 * (noise(k, 1) - .5)), low ? .2 : 1 - .5 * R, R]; } },
  // the orange tree: a clipped dark ball, hung with fruit
  orange: { heart: 4.2, lift: .15, size: .76, clumps: .74, full: true, fruit: 30,
    limbs: i => [2.2 + i * .14, ring(.8 + .3 * noise(i), i * fair, 3.4 + .2 * i)],
    clump: (k, n) => { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * fair, R = .7 + .3 * noise(k, 1);
      return [V(Math.cos(a) * r * 2 * R, 4.3 + y * 1.7 * R, Math.sin(a) * r * 2 * R), y * .5 + .5, R]; } },
  // the weeping willow: limbs that arch out, and whips that hang from them nearly to a rider's head
  willow: { heart: 6.2, lift: -2.9, size: 1.55, clumps: 1.1,
    limbs: i => [2.9 + i * .3, ring(1.5 + .5 * noise(i), i * fair, 6.8 + 1.2 * noise(i, 2))],
    // every third tress hangs from low on the rim, so that the curtain comes down to a rider's head
    clump: (k, n) => { const low = k % 3 === 1, R = low ? .85 + .25 * noise(k, 2) : Math.sqrt((k + .5) / n), a = k * fair;
      return [ring(3.3 * R, a, (low ? 5.6 : 9.2 - 2.1 * R * R) + .8 * (noise(k, 1) - .5)), low ? .2 : 1 - .5 * R, Math.min(1, R)]; } },
  // the false pepper: a looser, ragged head on a crooked stem, its sprays drooping
  pepper: { heart: 5.4, lift: -1.7, size: 1.2, clumps: 1.1,
    limbs: i => [1.7 + i * .25, ring(1.1 + .8 * noise(i), i * fair, 4.6 + 2 * noise(i, 2))],
    clump: (k, n) => { const R = Math.sqrt((k + .5) / n) * (.75 + .4 * noise(k, 3)), a = k * fair;
      return [ring(3 * R, a, 7.9 - 2 * R * R + 1.3 * (noise(k, 1) - .5)), 1 - .5 * Math.min(1, R), Math.min(1, R)]; } }
};
function sheet() {
  const P = [], N = [], U = [], C = [], H = [], B = [], I = [];
  return {
    get n() { return P.length / 3; },
    add(p, n, u, v, shade, hinge, bend) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(u, v); C.push(...(Array.isArray(shade) ? shade : [shade, shade, shade])); H.push(...hinge); B.push(...bend); return P.length / 3 - 1; },
    quad(a, b, c, d) { I.push(a, b, c, a, c, d); },
    tri(a, b, c) { I.push(a, b, c); },
    done() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aHinge', H, 4], ['aBend', B, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g; }
  };
}
// the corners and faces of an icosahedron
const BALL = (() => { const t = (1 + Math.sqrt(5)) / 2;
  return [[[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => V(...p).normalize()),
    [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]]; })();
/** Light falls on a crown as on one round mass with rounder lumps in it. */
const facing = (p, lump, heart = HEART) => p.clone().sub(heart).setY((p.y - heart.y + 1) * 1.1).normalize().addScaledVector(p.clone().sub(lump), .55).normalize();

/** Limbs and the clumps of twigs they carry. */
export function skeleton(kind, clumps) {
  const limbs = [], ends = [], form = FORMS[kind];
  if (form) {
    clumps = Math.round(clumps * form.clumps);
    for (let i = 0; i < 7; i++) { const [h, joint] = form.limbs(i); limbs.push({ from: V(Math.sin(h * 1.6) * .039, h, h * .019), joint, beat: noise(i, 5) * tau }); }
    for (let k = 0; k < clumps; k++) {
      const [at, up, far] = form.clump(k, clumps);
      const cost = l => at.distanceTo(l.joint) + Math.max(0, l.joint.y - at.y) * 1.2;
      const limb = limbs.reduce((a, b) => cost(b) < cost(a) ? b : a);
      ends.push({ at, limb, reach: at.distanceTo(limb.joint), up, out: far, beat: noise(k, 6) * tau });
    }
    return { limbs: limbs.filter(l => ends.some(e => e.limb === l)), ends };
  }
  const out = OUTLINE[kind];
  for (let i = 0; i < 7; i++) {
    const a = i * fair, h = 2.95 + i * .42, r = .62 + .4 * noise(i);
    limbs.push({ from: V(Math.sin(h * 1.6) * .039, h, h * .019), joint: out(V(Math.cos(a) * r, h + 1.05 + .2 * noise(i, 2), Math.sin(a) * r)), beat: noise(i, 5) * tau });
  }
  for (let k = 0; k < clumps; k++) {
    const y = 1 - 2 * (k + .5) / clumps, r = Math.sqrt(1 - y * y), a = k * fair, R = .5 + .32 * noise(k, 1);
    const at = out(V(Math.cos(a) * r * 2.7 * R, 7 + y * 2.75 * R, Math.sin(a) * r * 2.7 * R));
    // a branch rises or runs out to its clump and rarely turns down
    const cost = l => at.distanceTo(l.joint) + Math.max(0, l.joint.y - at.y) * 1.2;
    const limb = limbs.reduce((a, b) => cost(b) < cost(a) ? b : a);
    ends.push({ at, limb, reach: at.distanceTo(limb.joint), up: y * .5 + .5, out: R, beat: noise(k, 6) * tau });
  }
  return { limbs: limbs.filter(l => ends.some(e => e.limb === l)), ends };
}
const JOINT = .35; // how far a limb's fork gives, where its longest branch gives 1
const follow = e => JOINT + .65 * Math.min(1, e.reach / 2.6);

/** lobed: leaves of a plane tree, otherwise small pointed ones. */
export function crown(kind, lobed, hi) {
  const g = sheet(), { limbs, ends } = skeleton(kind, hi ? 27 : 17), form = FORMS[kind], left = lobed ? 0 : .5;
  const each = hi ? 6 : 5, size = (hi ? 1 : 1.22) * (form?.size ?? 1), heart = form ? V(0, form.heart, 0) : HEART, lift = form?.lift ?? (kind === 'spire' || kind === 'oval' ? .7 : .12);
  const thick = form?.slim ? .45 : 1;
  const tube = (pts, sides, wood) => {
    let last;
    pts.forEach(([p, r, bend], k) => {
      const axis = (pts[k + 1]?.[0] ?? p).clone().sub(pts[k + 1] ? p : pts[k - 1][0]).normalize(), u = axis.clone().cross(V(.2, 0, 1)).normalize(), v = axis.clone().cross(u), row = [];
      for (let i = 0; i <= sides; i++) { const n = u.clone().multiplyScalar(Math.cos(i * tau / sides)).addScaledVector(v, Math.sin(i * tau / sides)); row.push(g.add(p.clone().addScaledVector(n, r), n, left + .02 + .23 * k, .004 + .022 * i / sides, wood, [p.x, p.y, p.z, -1], bend)); }
      if (last) for (let i = 0; i < sides; i++) g.quad(last[i], last[i + 1], row[i + 1], row[i]);
      last = row;
    });
  };
  const sides = hi ? 5 : 4;
  for (const l of limbs) {
    const mid = l.from.clone().lerp(l.joint, .5).addScaledVector(Y, -.1);
    tube([[l.from, .1 * thick, [0, l.beat, 0, 0]], [mid, .085 * thick, [JOINT * .3, l.beat, 0, 0]], [l.joint, .062 * thick, [JOINT, l.beat, 0, 0]]], sides, .72);
  }
  ends.forEach((e, k) => {
    const all = follow(e), J = e.limb.joint, bend = [all, e.limb.beat, 1, e.beat];
    const mid = J.clone().lerp(e.at, .5).add(V(noise(k, 7) - .5, .55, noise(k, 8) - .5).multiplyScalar(.13 * e.reach));
    tube([[J, .05, [JOINT, e.limb.beat, 0, e.beat]], [mid, .034, [(JOINT + all) / 2, e.limb.beat, .4, e.beat]], [e.at, .012, bend]], 3, .62);
    const outward = e.at.clone().sub(heart).setY(form ? 0 : (e.at.y - 6.2) * .9).normalize();
    for (let j = 0; j < each; j++) {
      const q = k * each + j, y = 1 - 2 * (j + .5) / each, r = Math.sqrt(1 - y * y), a = j * fair + k * 1.7;
      const dir = V(Math.cos(a) * r, y + lift, Math.sin(a) * r).addScaledVector(outward, .95).normalize();
      const from = e.at.clone().addScaledVector(dir, -.12), across = dir.clone().cross(V(noise(q, 1) - .5, .62, noise(q, 2) - .5)).normalize(), top = across.clone().cross(dir).normalize();
      if (top.y < 0) top.negate();
      const long = TWIG * size * (1 - (form?.taper ?? 0) * Math.max(0, e.up - .25)) * (.8 + .34 * noise(q, 3)), hinge = [from.x, from.y, from.z, .05 + noise(q, 4) * tau], cols = hi ? 2 : 1, flip = q % 2 ? 1 : -1, sag = .1 + .16 * noise(q, 9), start = g.n;
      for (let v = 0; v <= 2; v++) for (let u = 0; u <= cols; u++) {
        const s = u / cols * 2 - 1, t = v / 2, p = from.clone().addScaledVector(dir, long * t).addScaledVector(across, s * long * .5).addScaledVector(top, hi ? -.13 * long * s * s * t : 0).addScaledVector(Y, -sag * long * t * t);
        const shade = THREE.MathUtils.clamp(.47 + .36 * e.up + .3 * Math.min(1.25, p.distanceTo(heart) / 3) + .16 * (p.y - e.at.y), .36, 1.16);
        g.add(p, facing(p, e.at, heart), left + .5 * (s * flip * .5 + .5) * .996 + .001, form?.full ? .035 + .46 * t : .5 + .5 * t * .996 + .001, shade, hinge, bend);
      }
      for (let v = 0; v < 2; v++) for (let u = 0; u < cols; u++) { const a = start + v * (cols + 1) + u; g.quad(a, a + 1, a + cols + 2, a + cols + 1); }
    }
  });
  // Oranges: little twenty-sided balls among the outer leaves, moving with their branch. They are wood to the shader, so the
  // tree's tint leaves them alone, and they take their color through the white corner of the picture.
  for (let j = 0; j < (form?.fruit ?? 0) * (hi ? 1 : .5); j++) {
    const e = ends[(j * 7) % ends.length], a = j * fair, y = .9 - 1.7 * noise(j, 11), r = Math.sqrt(1 - y * y);
    const at = e.at.clone().sub(heart).normalize().multiplyScalar(.55).add(e.at).add(V(Math.cos(a) * r * .5, y * .5, Math.sin(a) * r * .5));
    const R = (hi ? .18 : .25) * (.85 + .3 * noise(j, 12)), ripe = .7 + .3 * noise(j, 13), bend = [follow(e), e.limb.beat, 1, e.beat];
    const first = g.n;
    for (const d of BALL[0]) g.add(at.clone().addScaledVector(d, R), d, .993, .014, [ripe * (.8 + .2 * d.y), ripe * (.25 + .09 * d.y), .006], [at.x, at.y, at.z, -1], bend);
    for (const [p, q, s] of BALL[1]) g.tri(first + p, first + q, first + s);
  }
  return g.done();
}
/** From afar: a few large cards, each a mass of twigs. */
export function farCrown(kind, lobed) {
  const g = sheet(), form = FORMS[kind], n = form ? 19 : 17, out = OUTLINE[kind], left = lobed ? 0 : .5, q = new THREE.Quaternion(), turn = new THREE.Euler();
  const heart = form ? V(0, form.heart, 0) : HEART, wide = { umbrella: 1.7, aleppo: 1.5, column: 1.05, cone: 1.55, olive: 1.5, bottle: 1.7, ginkgo: 1.4, orange: 1.25, willow: 1.8, pepper: 1.6, magnolia: 1.55 }[kind] ?? 1.62;
  for (let k = 0; k < n; k++) {
    const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * fair, R = .5 + .32 * noise(k, 1), [at, up] = form ? form.clump(k, n) : [V(Math.cos(a) * r * 2.7 * R, 7 + y * 2.75 * R, Math.sin(a) * r * 2.7 * R), y * .5 + .5];
    q.setFromEuler(form?.lift < -1 ? turn.set(0, noise(k, 3) * 6, 0) : turn.set(noise(k, 2) * 6, noise(k, 3) * 6, noise(k, 4) * 6)); const s = wide * (.85 + .4 * noise(k, 5)), shade = .5 + .3 * up + .24 * R, b = g.n;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = V(i * s, j * s, 0).applyQuaternion(q).add(at); if (!form) out(p); g.add(p, facing(p, heart, heart), left + (i + 1) * .249 + .001, .035 + (j + 1) * .232, shade, [at.x, at.y, at.z, 0], [.8, noise(k, 5) * tau, 1, noise(k, 6) * tau]); }
    g.quad(b, b + 1, b + 2, b + 3);
  }
  return g.done();
}
