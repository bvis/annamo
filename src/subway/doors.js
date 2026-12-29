/* Glass doors along the edge of a platform, for lines whose trains run without a driver. They open and close with those of the train. */
import { THREE } from '../shared/util.js';
import { TRAIN } from './service.js';
export const OPEN = 1.7; // how wide one of them opens: more than the train's own, which may stop a hand's breadth off
/** The middle of every door along the platform, in metres from its own middle. */
export const spots = Array.from({ length: TRAIN.cars }, (_, i) => TRAIN.doors.map(u => (i + .5) * TRAIN.car - TRAIN.long / 2 + u)).flat();
/** What stands still is drawn into the kit; the leaves come back as one mesh per part, with `slide(way, open)` to move them. */
export function doors(K, M, p, { high, head, frame, box, bar = null }) {
  const { half, edge } = p, group = new THREE.Group(), z0 = edge + .03, z1 = edge + .15, sides = [1, -1], w = OPEN / 2, count = spots.length * 2;
  for (const d of sides) {
    const lo = Math.min(d * z0, d * z1), hi = Math.max(d * z0, d * z1), m = d * (z0 + z1) / 2, cuts = [-half, ...spots.flatMap(c => [c - w, c + w]), half];
    K.block(M.plain, -half, high, Math.min(d * z0, d * (z1 + .16)), half, high + head, Math.max(d * z0, d * (z1 + .16)), { color: box, step: 2.4 });
    if (bar) for (const c of spots) K.block(M.plain, c - .05, high + head * .4, Math.min(d * (z1 + .16), d * (z1 + .18)), c + .05, high + head * .4 + .1, Math.max(d * (z1 + .16), d * (z1 + .18)), { color: '#35e08a', glow: 1, step: 9 });
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1]; for (const x of [a, b]) K.block(M.plain, x - .05, 0, lo, x + .05, high, hi, { color: frame, skip: '-y+y', step: .8 });
      K.block(M.plain, a, 0, lo, b, .16, hi, { color: frame, skip: '-y' }); K.sheet(M.pane, [a, .16, m], [b - a, 0, 0], [0, high - .16, 0], { to: [a, 1, d * 99], glow: .14 });
      if (b - a > 2) K.block(M.plain, (a + b) / 2 - .025, .16, lo, (a + b) / 2 + .025, high, hi, { color: frame, skip: '-y+y', step: .8 });
    }
  }
  // the leaves, a hand's breadth nearer to the train than the fixed panes they slide behind
  const kit = new K.constructor().under([], .62), rim = new THREE.MeshBasicMaterial({ vertexColors: true }), L = w - .01;
  for (const [x0, y0, x1, y1] of [[0, .02, .06, high], [L - .06, .02, L, high], [.06, .02, L - .06, .14], [.06, high - .07, L - .06, high]]) kit.block(rim, x0, y0, -.02, x1, y1, .02, { color: frame, step: 9 });
  if (bar) kit.block(rim, .06, 1.02, -.015, L - .06, 1.2, .015, { color: bar, step: 9 });
  kit.sheet(M.pane, [.06, .14, 0], [L - .12, 0, 0], [0, high - .21, 0], { to: [0, 0, 9], glow: .14 });
  const meshes = sides.map(() => kit.meshes().map(q => { const i = new THREE.InstancedMesh(q.geometry, q.material, count); i.frustumCulled = false; group.add(i); return i; })), at = new THREE.Matrix4(), was = [-1, -1];
  function slide(way, open) {
    if (was[way] === open) return; was[way] = open; const z = sides[way] * (z0 - .02);
    spots.forEach((c, i) => [0, 1].forEach(s => { at.makeTranslation(s ? c + open * w : c - L - open * w, 0, z); for (const q of meshes[way]) q.setMatrixAt(i * 2 + s, at); })); for (const q of meshes[way]) q.instanceMatrix.needsUpdate = true;
  }
  slide(0, 0); slide(1, 0); return { group, slide, rim };
}
