/* What is painted and stands on a soccer pitch: the arithmetic of src/street/pitches.js, without any drawing. All in the pitch's own frame:
   u along its long side, v across, both from its middle. */
const STEP = 4;
/** Is a place of the map on the pitch, or within `margin` metres of it? */
export const onPitch = ([x, z, a, L, W], px, pz, margin = 0) => {
  const c = Math.cos(a), s = Math.sin(a), dx = px - x, dz = pz - z;
  return Math.abs(dx * c + dz * s) <= L / 2 + margin && Math.abs(dz * c - dx * s) <= W / 2 + margin;
};
/** From the pitch's frame to the map. */
export const toMap = ([x, z, a]) => { const c = Math.cos(a), s = Math.sin(a); return (u, v) => [x + u * c - v * s, z + u * s + v * c]; };
/** The sizes of the markings: a full field, one for seven a side, or an indoor one. */
export function sizes(L, W) {
  const s = L >= 75 ? { deep: 16.5, wide: 40.3, small: [5.5, 18.3], circle: 9.15, spot: 11, goal: [7.32, 2.44] }
    : L >= 40 ? { deep: 9, wide: 22, small: null, circle: 6, spot: 7, goal: [6, 2] } : { deep: 6, wide: 12, small: null, circle: 3, spot: 5, goal: [3, 2] };
  const length = L - 2, width = W - 2, k = Math.min(1, width * .85 / s.wide, length * .22 / s.deep);
  return { length, width, deep: s.deep * k, wide: s.wide * k, small: s.small?.map(v => v * k), circle: s.circle * k, spot: s.spot * k, goal: s.goal };
}
/** The painted lines as straight strokes [u0, v0, u1, v1]. */
export function strokes(L, W) {
  const m = sizes(L, W), x = m.length / 2, y = m.width / 2, out = [];
  const line = (...p) => { for (let i = 0; i + 3 < p.length; i += 2) out.push(p.slice(i, i + 4)); };
  const arc = (u, v, r, from, to) => { const n = Math.ceil(Math.abs(to - from) * r / 1.5); line(...Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [u + Math.cos(a) * r, v + Math.sin(a) * r]; }).flat()); };
  line(-x, -y, x, -y, x, y, -x, y, -x, -y); line(0, -y, 0, y); arc(0, 0, m.circle, 0, Math.PI * 2); line(-.2, 0, .2, 0);
  for (const e of [-1, 1]) {
    for (const [deep, wide] of [[m.deep, m.wide], ...(m.small ? [m.small] : [])]) line(e * x, -wide / 2, e * (x - deep), -wide / 2, e * (x - deep), wide / 2, e * x, wide / 2);
    const spot = e * (x - m.spot); line(spot - .2, 0, spot + .2, 0);
    const past = m.deep - m.spot; // the arc outside the area
    if (past > 0 && past < m.circle) { const a = Math.acos(past / m.circle), mid = e > 0 ? Math.PI : 0; arc(spot, 0, m.circle, mid - a, mid + a); }
    for (const f of [-1, 1]) { const from = Math.atan2(-f, -e); arc(e * x, f * y, 1, from - Math.PI / 4, from + Math.PI / 4); }
  }
  return out;
}
/** The fence round the pitch, stretch by stretch [u0, v0, u1, v1, height]: high behind the goals, lower along the sides. A gate is left open
    in the middle of one side. tools/world/pitches.py says which stretches have room, in this order. */
export function fenceStretches([, , , L, W, fence = '']) {
  const x = L / 2 + 1.5, y = W / 2 + 1.5, out = []; let k = 0;
  [[-x, -y, x, -y, 3], [x, -y, x, y, 5], [x, y, -x, y, 3], [-x, y, -x, -y, 5]].forEach(([a, b, c, d, h], side) => {
    const n = Math.ceil(Math.hypot(c - a, d - b) / STEP);
    for (let i = 0; i < n; i++, k++) if (fence[k] !== '0' && !(side === 0 && i === n >> 1)) out.push([a + (c - a) * i / n, b + (d - b) * i / n, a + (c - a) * (i + 1) / n, b + (d - b) * (i + 1) / n, h]);
  });
  return out;
}
