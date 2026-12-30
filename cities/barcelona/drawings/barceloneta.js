import { THREE, box, rod, tint } from '../../../src/landmarks/kit.js';
/* Plaça de la Font, before the Mercat de la Barceloneta: the city's map gives the outlines of what stands there, but not that most of it
   is air. The great one is the market's own silver roof (Miàs, 2007), which folds out over the plaza on thin steel legs; the small ones
   are the way down to the car park. */
const SILVER = '#b4b9bc', UNDER = '#7d8285', STEEL = '#5d6468', PANE = '#41525e';
/** A sheet over `ring`, rising and falling in slow folds, seen from above and from below. */
function folded(w, ring, y, deep) {
  const V = ring.map(p => new THREE.Vector2(...p)), at = ([x, z]) => y + .45 * Math.sin((x * .9 + z * .35) * .42) + .2 * Math.sin((z - x * .4) * .71), top = [], under = [], edge = [];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], up = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
  const tri = (a, b, c, k) => { if (k) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); tri(a, ab, ca, k - 1); tri(ab, b, bc, k - 1); tri(ca, bc, c, k - 1); tri(ab, bc, ca, k - 1); return; }
    const t = up(a, b, c) ? [a, b, c] : [a, c, b]; for (const p of t) top.push(p[0], at(p), p[1]); for (const p of [t[0], t[2], t[1]]) under.push(p[0], at(p) - deep, p[1]); };
  for (const f of THREE.ShapeUtils.triangulateShape(V, [])) tri(ring[f[0]], ring[f[1]], ring[f[2]], 3);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; for (let k = 0; k < 8; k++) { const p = [0, 1].map(j => a[j] + (b[j] - a[j]) * k / 8), q = [0, 1].map(j => a[j] + (b[j] - a[j]) * (k + 1) / 8);
    const A = [p[0], at(p), p[1]], B = [q[0], at(q), q[1]], C = [q[0], at(q) - deep, q[1]], D = [p[0], at(p) - deep, p[1]]; edge.push(...A, ...B, ...C, ...A, ...C, ...D, ...A, ...C, ...B, ...A, ...D, ...C); } });
  for (const [P, c] of [[top, SILVER], [under, UNDER], [edge, STEEL]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); w.add(tint(g, c)); }
  return at;
}
export function barcelonetaPlaza(w, units) {
  for (const u of units) {
    const y = u.base - w.base, R = u.ring, m = [0, 1].map(j => R.reduce((s, p) => s + p[j], 0) / R.length), long = Math.max(...R.map((a, i) => Math.hypot(R[(i + 1) % R.length][0] - a[0], R[(i + 1) % R.length][1] - a[1])));
    if (u.area > 100) { // the roof, on a leg in from every corner that has room for one
      const at = folded(w, R, y + 5.2, .3), legs = [];
      R.forEach((p, i) => { const a = R[(i + R.length - 1) % R.length], b = R[(i + 1) % R.length]; if (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(p[0] - b[0], p[1] - b[1]) < 5) return;
        const q = [p[0] + (m[0] - p[0]) * .06, p[1] + (m[1] - p[1]) * .06]; if (legs.some(l => Math.hypot(l[0] - q[0], l[1] - q[1]) < 6)) return; legs.push(q); w.add(rod([q[0], y - 1, q[1]], [q[0], at(q) - .2, q[1]], .14, STEEL, .11, 8)); });
      continue;
    }
    // a glass cabin over the stairs, or the rim of the ramp
    const cabin = u.area < 20, h = cabin ? 2.7 : 1;
    R.forEach((a, i) => { const b = R[(i + 1) % R.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      const P = cabin ? [box(l, h, .08, 0, h / 2, 0, PANE), box(l + .1, .16, .16, 0, h, 0, SILVER), box(.1, h, .12, -l / 2, h / 2, 0, SILVER)] : [box(l, h, .2, 0, h / 2, 0, '#b9b2a4')];
      w.add(...P.map(g => g.rotateY(yaw).translate(x, y, z))); });
    if (cabin) w.cap(R, y + h + .08, SILVER);
  }
}
