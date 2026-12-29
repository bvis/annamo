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
  pine: p => { const s = 1.27 + .11 * Math.sin(2 * p.x + p.z); return p.set(p.x * s, 7.44 + (p.y - 7) * .53 + .24 * Math.cos(1.5 * p.z + p.x), p.z * s); }
};
function sheet() {
  const P = [], N = [], U = [], C = [], H = [], B = [], I = [];
  return {
    get n() { return P.length / 3; },
    add(p, n, u, v, shade, hinge, bend) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(u, v); C.push(shade, shade, shade); H.push(...hinge); B.push(...bend); return P.length / 3 - 1; },
    quad(a, b, c, d) { I.push(a, b, c, a, c, d); },
    done() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aHinge', H, 4], ['aBend', B, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g; }
  };
}
/** Light falls on a crown as on one round mass with rounder lumps in it. */
const facing = (p, lump) => p.clone().sub(HEART).setY((p.y - 6) * 1.1).normalize().addScaledVector(p.clone().sub(lump), .55).normalize();

/** Limbs and the clumps of twigs they carry. */
export function skeleton(kind, clumps) {
  const out = OUTLINE[kind], limbs = [], ends = [];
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
  const g = sheet(), { limbs, ends } = skeleton(kind, hi ? 27 : 17), each = hi ? 6 : 5, size = hi ? 1 : 1.22, left = lobed ? 0 : .5;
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
    tube([[l.from, .1, [0, l.beat, 0, 0]], [mid, .085, [JOINT * .3, l.beat, 0, 0]], [l.joint, .062, [JOINT, l.beat, 0, 0]]], sides, .72);
  }
  ends.forEach((e, k) => {
    const all = follow(e), J = e.limb.joint, bend = [all, e.limb.beat, 1, e.beat];
    const mid = J.clone().lerp(e.at, .5).add(V(noise(k, 7) - .5, .55, noise(k, 8) - .5).multiplyScalar(.13 * e.reach));
    tube([[J, .05, [JOINT, e.limb.beat, 0, e.beat]], [mid, .034, [(JOINT + all) / 2, e.limb.beat, .4, e.beat]], [e.at, .012, bend]], 3, .62);
    const outward = e.at.clone().sub(HEART).setY((e.at.y - 6.2) * .9).normalize();
    for (let j = 0; j < each; j++) {
      const q = k * each + j, y = 1 - 2 * (j + .5) / each, r = Math.sqrt(1 - y * y), a = j * fair + k * 1.7;
      const dir = V(Math.cos(a) * r, y + (kind === 'spire' ? .7 : .12), Math.sin(a) * r).addScaledVector(outward, .95).normalize();
      const from = e.at.clone().addScaledVector(dir, -.12), across = dir.clone().cross(V(noise(q, 1) - .5, .62, noise(q, 2) - .5)).normalize(), top = across.clone().cross(dir).normalize();
      if (top.y < 0) top.negate();
      const long = TWIG * size * (.8 + .34 * noise(q, 3)), hinge = [from.x, from.y, from.z, .05 + noise(q, 4) * tau], cols = hi ? 2 : 1, flip = q % 2 ? 1 : -1, sag = .1 + .16 * noise(q, 9), start = g.n;
      for (let v = 0; v <= 2; v++) for (let u = 0; u <= cols; u++) {
        const s = u / cols * 2 - 1, t = v / 2, p = from.clone().addScaledVector(dir, long * t).addScaledVector(across, s * long * .5).addScaledVector(top, hi ? -.13 * long * s * s * t : 0).addScaledVector(Y, -sag * long * t * t);
        const shade = THREE.MathUtils.clamp(.47 + .36 * e.up + .3 * Math.min(1.25, p.distanceTo(HEART) / 3) + .16 * (p.y - e.at.y), .36, 1.16);
        g.add(p, facing(p, e.at), left + .5 * (s * flip * .5 + .5) * .996 + .001, .5 + .5 * t * .996 + .001, shade, hinge, bend);
      }
      for (let v = 0; v < 2; v++) for (let u = 0; u < cols; u++) { const a = start + v * (cols + 1) + u; g.quad(a, a + 1, a + cols + 2, a + cols + 1); }
    }
  });
  return g.done();
}
/** From afar: a few large cards, each a mass of twigs. */
export function farCrown(kind, lobed) {
  const g = sheet(), n = 17, out = OUTLINE[kind], left = lobed ? 0 : .5, q = new THREE.Quaternion(), turn = new THREE.Euler();
  for (let k = 0; k < n; k++) {
    const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * fair, R = .5 + .32 * noise(k, 1), at = V(Math.cos(a) * r * 2.7 * R, 7 + y * 2.75 * R, Math.sin(a) * r * 2.7 * R);
    q.setFromEuler(turn.set(noise(k, 2) * 6, noise(k, 3) * 6, noise(k, 4) * 6)); const s = 1.62 * (.85 + .4 * noise(k, 5)), shade = .5 + .3 * (y * .5 + .5) + .24 * R, b = g.n;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = out(V(i * s, j * s, 0).applyQuaternion(q).add(at)); g.add(p, facing(p, HEART), left + (i + 1) * .249 + .001, .035 + (j + 1) * .232, shade, [at.x, at.y, at.z, 0], [.8, noise(k, 5) * tau, 1, noise(k, 6) * tau]); }
    g.quad(b, b + 1, b + 2, b + 3);
  }
  return g.done();
}
