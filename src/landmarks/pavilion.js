import { Sheet, GLASS, front, box, rod } from './kit.js';
/* The German pavilion of 1929, as rebuilt: a thin white roof on eight steel columns, walls of polished stone that slide past
   each other, and glass between them. The map draws two closed boxes. */
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const marble = (base, dark, pale, W) => once(() => { const s = new Sheet(W, 3.1, 90), g = s.g; s.r(0, 0, W, 3.1, base); for (let i = 0; i < W * 16; i++) { const x = (i * 7.31 % 1 + i * .618 % 1) * W / 2, y = i * .377 % 3.1; g.globalAlpha = .2 + i % 5 * .06; s.line([[x, y], [x + .3, y + .18], [x + .5, y + .5], [x + .9, y + .58]], .015 + i % 4 * .012, i % 3 ? dark : pale); } g.globalAlpha = 1; for (let x = 0; x < W; x += 2.2) s.r(x, 0, .015, 3.1, 'rgba(0,0,0,.4)'); return s.r(0, 1.55, W, .015, 'rgba(0,0,0,.4)'); });
const green = marble('#3f6650', '#22402f', '#8fb09a', 8.8), onyx = marble('#b5753a', '#7a4420', '#e6bd84', 5.9), travertine = marble('#d3c3a2', '#b7a27c', '#eadfc6', 11);
const glass = once(() => { const s = new Sheet(3, 3.1, 70); s.r(0, 0, 3, 3.1, GLASS); for (const x of [0, 1.5]) s.r(x, 0, .05, 3.1, '#c9ced0'); return s.r(0, 0, 3, .06, '#c9ced0').r(0, 3.04, 3, .06, '#c9ced0'); });
export function miesPavilion(w, units) {
  for (const u of units) {
    let E = null; for (let i = 0; i < 4; i++) { const p = u.ring[i], q = u.ring[(i + 1) % 4], F = front(...p, ...q); if (!E || F.w > E.w) E = F; } // along the longer side
    const F = { x: u.x, z: u.z, yaw: E.yaw }, L = E.w / 2, D = u.area / E.w / 2, big = u.area > 200, y = u.base - w.base, wall = (sheet, x, z, len, turn = 0) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), G = { x: F.x + x * c + z * s, z: F.z - x * s + z * c, yaw: F.yaw + turn }; w.put(G, [box(len, 3.1, .17, 0, 1.6, 0, sheet === glass ? '#aab4b8' : '#8a8171')].slice(sheet === glass ? 1 : 0), y); for (const k of [0, Math.PI]) w.hang({ ...G, yaw: G.yaw + k }, sheet(), -len / 2, len / 2, y + .05, y + 3.15, .1, [0, 0, len / sheet().W, 1]); };
    w.put(F, [box(L * 2 + 1, 1.4, D * 2 + 1, 0, -.62, 0, '#d8cbb0'), box(L * 2, .28, D * 2, 0, 3.3, 0, '#f4f3ee'), box(L * 2 - .4, .06, D * 2 - .4, 0, 3.14, 0, '#fbfaf6')], y);
    if (big) { for (const x of [-10.2, -3.4, 3.4, 10.2]) for (const z of [-3.6, 3.6]) w.put(F, [box(.3, 3.1, .07, x, 1.6, z, '#cfd4d6'), box(.07, 3.1, .3, x, 1.6, z, '#cfd4d6')], y); wall(green, -3.6, -D + .6, 8.8); wall(onyx, .6, .4, 5.9); wall(glass, 3.4, D - 1.4, 12); wall(glass, -8.6, D - 1.4, 5); wall(green, L - .9, -1.2, D * 1.4, Math.PI / 2); wall(travertine, 7, -D + .5, 8.4); wall(glass, -L + 1, 0, D * 1.3, Math.PI / 2); }
    else { wall(travertine, 0, -D + .5, L * 1.8); wall(travertine, -L + .6, 0, D * 1.7, Math.PI / 2); wall(glass, .6, D - 1.2, L * 1.6); wall(glass, L - 1, -.4, D * 1.4, Math.PI / 2); }
  }
  // the long stone wall behind the basin ties the two together
  const [a, b] = [...units].sort((p, q) => q.area - p.area); if (!b) return; let E = null; for (let i = 0; i < 4; i++) { const F = front(...a.ring[i], ...a.ring[(i + 1) % 4]); if (!E || F.w > E.w) E = F; }
  const u = [Math.cos(E.yaw), -Math.sin(E.yaw)], n = [Math.sin(E.yaw), Math.cos(E.yaw)], A = (p, d) => p[0] * d[0] + p[1] * d[1], near = Math.min(...units.flatMap(q => q.ring.map(p => A(p, n)))), s = Math.sign(A([b.x - a.x, b.z - a.z], u)), from = Math.max(...a.ring.map(p => A(p, u) * s)), to = Math.min(...b.ring.map(p => A(p, u) * s)), len = to - from; if (len < 2) return;
  const m = (from + to) / 2 * s, G = { x: u[0] * m + n[0] * (near + .5), z: u[1] * m + n[1] * (near + .5), yaw: E.yaw }; w.put(G, [box(len, 3.1, .3, 0, 1.6, 0, '#d3c3a2')]); for (const k of [0, Math.PI]) w.hang({ ...G, yaw: G.yaw + k }, travertine(), -len / 2, len / 2, .05, 3.15, .17, [0, 0, len / 11, 1]);
}
