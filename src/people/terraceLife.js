/* Who sits at the café tables, and the waiters. Nothing in here draws: streetLife.js does.
   A table is [x, height, z, turn, scale, terrace, parasol] in its tile's metres; tools/terraces.py says which terrace it belongs to. */
import { hash } from '../shared/hash.js';
import { follow, facing } from './company.js';
const CHAIR = .72, WIDE = 1.35;
/** How full the terraces are at an hour of the day: breakfast, lunch, and the long evening. */
export function busy(hour) {
  const at = [[0, .42], [2, .12], [6.5, .06], [8, .34], [10.5, .55], [13, .8], [15, .84], [16.5, .7], [18, .78], [20, .92], [22, .88], [24, .42]];
  const h = (hour % 24 + 24) % 24; let i = 1; while (at[i][0] < h) i++; const [a, u] = at[i - 1], [b, v] = at[i]; return u + (v - u) * (h - a) / (b - a || 1);
}
/** Everybody at one table: one to three people. Popular places fill up more than others. */
export function guests([x, , z, yaw, , g = 0], ox, oz, hour, rain = 0) {
  const k = hash((ox + x) * 10, (oz + z) * 10, 5), fill = Math.min(.97, busy(hour) * (.72 + .5 * hash(g, 3)));
  if (k > fill || rain > .12 + k * .4) return [];
  const r = hash((ox + x) * 10, (oz + z) * 10, 7), n = r < .16 ? 1 : r < .68 ? 2 : 3, first = r * 97 % 3 | 0, out = [];
  for (let i = 0; i < n; i++) {
    const a = (first + i) % 3 * 2.1 - yaw, seed = (r * 13.7 + i * .37 + k) % 1;
    out.push({ x: ox + x + CHAIR * Math.cos(a), z: oz + z + CHAIR * Math.sin(a), yaw: Math.PI / 2 - a, seed, talks: n > 1 && seed < .72, turn: i / n });
  }
  return out;
}
/** The way round a terrace, at arm's length from its outer tables: a closed ring of [x, z, metres so far], `L` long. */
export function round(tables) {
  const p = tables.flatMap(([x, , z]) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [x + WIDE * Math.cos(k * Math.PI / 4), z + WIDE * Math.sin(k * Math.PI / 4)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = l => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 1e-6) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...half(p), ...half(p.slice().reverse())]; let L = 0; const out = h.map((q, i) => { const r = [...q, L], e = h[(i + 1) % h.length]; L += Math.hypot(e[0] - q[0], e[1] - q[1]); return r; }); out.L = L; return out;
}
export const on = (ring, s) => { s = (s % ring.L + ring.L) % ring.L; let i = ring.length - 1; while (i > 0 && ring[i][2] > s) i--; const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (s - a[2]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
/** The waiters of a tile: one for a terrace of six tables or more, two for the largest. `free(x, z)` in the tile's metres. */
export function waiters(tables, free) {
  const by = new Map(), out = []; for (const t of tables) if (t[5] !== undefined) (by.get(t[5]) ?? by.set(t[5], []).get(t[5])).push(t);
  for (const [g, l] of by) {
    if (l.length < 6) continue; const ring = round(l); let open = 0, n = 0; for (let s = 0; s < ring.L; s += .8, n++) if (free(...on(ring, s))) open++;
    if (open < n) { if (open < n * .4) continue; // a wall or the kerb on one side: to and fro on the longest free stretch
      const ok = []; for (let s = 0; s < ring.L * 2; s += .8) ok.push(free(...on(ring, s))); let best = [0, 0], from = -1; ok.forEach((v, i) => { if (v && from < 0) from = i; if ((!v || i === ok.length - 1) && from >= 0) { if (i - from > best[1] - best[0]) best = [from, i]; from = -1; } });
      if ((best[1] - best[0]) * .8 < 6) continue; ring.from = best[0] * .8; ring.to = Math.min(ring.from + ring.L, (best[1] - 1) * .8); }
    const seed = hash(g, l.length, 11); for (let k = 0; k < (l.length > 15 ? 2 : 1); k++) { const w = { ring, tables: l, seed: (seed + k * .53) % 1, s: (ring.from ?? 0) + (seed + k * .5) % 1 * ((ring.to ?? ring.L) - (ring.from ?? 0)), way: k ? -1 : 1, left: 0, ph: 0, vx: 0, vz: 0, yaw: null }; w.goal = w.s; [w.x, w.z] = on(ring, w.s); out.push(w); }
  }
  return out;
}
/** One step of a waiter. Returns whether they stand at a table. */
export function serve(w, dt, long, rnd = Math.random) {
  const { ring } = w;
  if (w.left > 0) { w.left -= dt; follow(w, ...on(ring, w.s), dt, { yaw: w.look, long }); if (w.left <= 0) { const far = 2.5 + rnd() * Math.min(12, ring.L * .4); if (rnd() < .3) w.way *= -1; w.goal = w.s + w.way * far; if (ring.from !== undefined) { if (w.goal > ring.to || w.goal < ring.from) w.way *= -1; w.goal = Math.min(ring.to, Math.max(ring.from, w.goal)); } } return true; }
  const go = Math.sign(w.goal - w.s) * Math.min(Math.abs(w.goal - w.s), 1.15 * dt), was = on(ring, w.s); w.s += go; const [x, z] = on(ring, w.s), done = Math.abs(w.goal - w.s) < .01;
  follow(w, x, z, dt, { ux: dt && !done ? (x - was[0]) / dt : 0, uz: dt && !done ? (z - was[1]) / dt : 0, long });
  if (done) { let best = 1e9; for (const t of w.tables) { const d = Math.hypot(t[0] - x, t[2] - z); if (d < best) { best = d; w.look = facing(t[0] - x, t[2] - z); } } w.left = 3 + rnd() * 6; }
  return false;
}
