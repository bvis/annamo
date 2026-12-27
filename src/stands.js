/* Tram platforms, from public/world/platforms.json (tools/tram_tracks.py): where they are and how high. No graphics here, so tests can read it. */
const STEP = 3, CELL = 40;
export const TOP = .28;
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** Rows of [distance along, one edge, other edge] across a platform, along its longest side. */
export function shape(name, ring, sheds) {
  const p = []; let x = 0, z = 0; for (let i = 0; i < ring.length; i += 2) { x += ring[i] / 10; z += ring[i + 1] / 10; p.push([x, z]); }
  const s = { name, sheds: sheds.map(([x, z, yaw, l, w]) => ({ x, z, yaw, l, w })), rows: null, bed: .14 }; if (p.length < 3) return Object.assign(s, { x: s.sheds[0].x, z: s.sheds[0].z });
  let best = 0, ux = 1, uz = 0; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], l = Math.hypot(c - a, d - b); if (l > best) { best = l; ux = (c - a) / l; uz = (d - b) / l; } });
  const q = p.map(([a, b]) => [a * ux + b * uz, b * ux - a * uz]), lo = Math.min(...q.map(v => v[0])), hi = Math.max(...q.map(v => v[0])), n = Math.max(2, Math.round((hi - lo) / STEP)); s.rows = [];
  for (let k = 0; k <= n; k++) {
    const at = Math.min(hi - .06, Math.max(lo + .06, lo + (hi - lo) * k / n)); let a = 1e9, b = -1e9;
    q.forEach(([s0, t0], i) => { const [s1, t1] = q[(i + 1) % q.length]; if ((s0 - at) * (s1 - at) > 0 || s0 === s1) return; const t = t0 + (t1 - t0) * (at - s0) / (s1 - s0); a = Math.min(a, t); b = Math.max(b, t); });
    s.rows.push([lo + (hi - lo) * k / n, a, b]);
  }
  const m = s.rows[n >> 1]; return Object.assign(s, { ux, uz, lo, hi, x: m[0] * ux - (m[1] + m[2]) / 2 * uz, z: m[0] * uz + (m[1] + m[2]) / 2 * ux });
}
/** From along and across to the city. */
export const spot = (s, a, t) => [a * s.ux - t * s.uz, a * s.uz + t * s.ux];
/** The ends are ramps. */
export const ramp = (s, a) => smooth(Math.min(a - s.lo, s.hi - a) / 5 + .02);
export let stands = [];
const cells = new Map();
export function setStands(list) {
  stands = list.map(r => shape(...r)); cells.clear();
  for (const s of stands) if (s.rows) { const seen = new Set(); for (const [a, t0, t1] of s.rows) for (const t of [t0, t1]) for (const e of [-STEP, STEP]) { const [x, z] = spot(s, a + e, t), k = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL); if (!seen.has(k)) { seen.add(k); cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]); } } }
}
/** How high a platform stands over the bare ground at a point, in metres. Its tracks may lie on pavement: `bed`. */
export function rise(x, z) {
  const near = cells.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)); if (!near) return 0;
  for (const s of near) {
    const a = x * s.ux + z * s.uz, t = z * s.ux - x * s.uz; if (a <= s.lo || a >= s.hi) continue;
    const f = (a - s.lo) / (s.hi - s.lo) * (s.rows.length - 1), i = Math.min(s.rows.length - 2, Math.floor(f)), k = f - i, A = s.rows[i], B = s.rows[i + 1], d = Math.min(t - (A[1] + (B[1] - A[1]) * k), A[2] + (B[2] - A[2]) * k - t);
    if (d > -.12) return smooth((d + .12) / .24) * ramp(s, a) * (TOP + s.bed);
  } return 0;
}

const rails = new Map(), cell = (x, z) => Math.round(x) * 65536 + Math.round(z);
/** Remember where the trams run: paths of [x, z, …] points. */
export function setRails(paths) {
  rails.clear(); laid++;
  for (const p of paths) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], l = Math.hypot(c - a, d - b) || 1, n = Math.max(1, Math.ceil(l)), way = [(c - a) / l, (d - b) / l]; for (let k = 0; k <= n; k++) rails.set(cell(a + (c - a) * k / n, b + (d - b) * k / n), way); }
}
/** Goes up each time the rails are laid anew. */
export let laid = 0;
/** Does a walk in this direction run along a track here, rather than across it? */
export function alongRails(x, z, dx, dz, reach = 2) {
  const n = Math.ceil(reach); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const way = i * i + j * j <= reach * reach && rails.get(cell(x + i, z + j)); if (way && Math.abs(way[0] * dx + way[1] * dz) > .82) return true; }
  return false;
}
/** A walk round a ring of points [x, z, …] that keeps to a track for more than a few steps. */
export function walksRails(ring) {
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length], l = Math.hypot(c - a, d - b);
    if (l < .1) continue;
    const dx = (c - a) / l, dz = (d - b) / l;
    for (let s = 0; s < l; s++) { run = alongRails(a + dx * s, b + dz * s, dx, dz) ? run + 1 : 0; if (run > 5) return true; }
  }
  return false;
}
/** Would a tram brush past someone standing here? */
export function onRails(x, z, reach = 2) {
  const n = Math.ceil(reach); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= reach * reach && rails.has(cell(x + i, z + j))) return true;
  return false;
}
