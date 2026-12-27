import { THREE, flat, front, tint, box, drum } from './kit.js';
/* Shapes that several landmarks share: rows of gabled halls over any outline, walls round an outline with holes, skylights. */
export const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const V2 = p => new THREE.Vector2(...p);
export const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** The outline running so that `front` of each of its sides looks outward. */
export const outward = ring => { let A = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }); return A > 0 ? ring : [...ring].reverse(); };
export const sides = ring => { const r = outward(ring); return r.map((p, i) => front(...p, ...r[(i + 1) % r.length])).filter(F => F.w > .05); };
/** Walls round an outline (or, with `hole`, round a courtyard) under a repeating sheet. */
export function walls(w, ring, sheet, y0, y1, hole = false) {
  for (const F of sides(ring)) { const f = hole ? { ...F, yaw: F.yaw + Math.PI } : F, n = F.w < sheet.W * .5 ? F.w / sheet.W : Math.round(F.w / sheet.W); w.hang(f, sheet, -F.w / 2, F.w / 2, y0, y1, 0, [0, 0, n, sheet.tall ? (y1 - y0) / sheet.H : 1]); }
}
export const cut = (poly, v, at, keep) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = (v(p) - at) * keep, b = (v(q) - at) * keep; if (a >= 0) o.push(p); if (a > 0 !== b > 0 && a !== b) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
/** Halls side by side, each `P` wide with a gable roof along `yaw`: the first valley lies `v0` metres from the middle of the map. Gives the height of the roof anywhere. */
export function halls(w, ring, { yaw, P, v0, eave, rise, color, gable }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), v = p => p[0] * s + p[1] * c, top = p => { const k = (((v(p) - v0) / P) % 1 + 1) % 1; return eave + rise * (1 - Math.abs(2 * k - 1)); };
  const r = outward(ring), l = Math.hypot(P / 2, rise);
  for (const f of THREE.ShapeUtils.triangulateShape(r.map(V2), [])) {
    const T = f.map(i => r[i]), lo = Math.floor((Math.min(...T.map(v)) - v0) / (P / 2)), hi = Math.ceil((Math.max(...T.map(v)) - v0) / (P / 2));
    for (let k = lo; k < hi; k++) { let q = cut(cut(T, v, v0 + k * P / 2, 1), v, v0 + (k + 1) * P / 2, -1); if (q.length < 3) continue; const up = (k & 1) ? 1 : -1, n = [s * rise / l * up, P / 2 / l, c * rise / l * up], y = p => { const t = (v(p) - v0) / (P / 2) - k; return eave + rise * ((k & 1) ? 1 - t : t); }; const A = q.reduce((a, p, i) => { const z = q[(i + 1) % q.length]; return a + p[0] * z[1] - z[0] * p[1]; }, 0); if (A > 0) q = q.reverse(); w.add(flat(q.map(p => [p[0], y(p), p[1]]), n, color)); }
  }
  for (const F of sides(ring)) { // the gables over the walls
    const cs = Math.cos(F.yaw), sn = Math.sin(F.yaw), at = u => [F.x + u * cs, F.z - u * sn], a = v(at(-F.w / 2)), b = v(at(F.w / 2)), U = [-F.w / 2, F.w / 2]; if (Math.abs(b - a) > .2) for (let k = Math.ceil((Math.min(a, b) - v0) / (P / 2)); v0 + k * P / 2 < Math.max(a, b); k++) U.push(-F.w / 2 + (v0 + k * P / 2 - a) / (b - a) * F.w); U.sort((p, q) => p - q);
    for (let i = 0; i < U.length - 1; i++) { const p = at(U[i]), q = at(U[i + 1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = [[p[0] * .999 + m[0] * .001, p[1] * .999 + m[1] * .001], [q[0] * .999 + m[0] * .001, q[1] * .999 + m[1] * .001]].map(top); w.add(flat([[p[0], eave, p[1]], [q[0], eave, q[1]], [q[0], e[1], q[1]], [p[0], e[0], p[1]]], [sn, 0, cs], gable)); }
  }
  return top;
}
/** A flat ring of strips between two outlines of as many points: a stand, a track, a rim. */
export const strips = (w, A, B, ya, yb, color, sheet = null) => { let run = 0; A.forEach((a, i) => { const j = (i + 1) % A.length, b = A[j], c = B[j], d = B[i], y = (h, k) => typeof h === 'function' ? h(k) : h, P = [[a[0], y(ya, i), a[1]], [b[0], y(ya, j), b[1]], [c[0], y(yb, j), c[1]], [d[0], y(yb, i), d[1]]], e = new THREE.Vector3(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]), n = new THREE.Vector3(P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]).cross(e); if (n.y < 0) n.negate(); else P.reverse(); n.normalize(); const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (sheet) w.tri(sheet, P, (P[0][0] === a[0] && P[0][2] === a[1] ? [[run, 0], [run + len / sheet.W, 0], [run + len / sheet.W, 1], [run, 1]] : [[run, 1], [run + len / sheet.W, 1], [run + len / sheet.W, 0], [run, 0]]), n.toArray()); else w.add(flat(P, n.toArray(), typeof color === 'function' ? color(i) : color)); run += len / (sheet?.W ?? 1); }); };
/** An outline seen from a point inside it: `n` points, evenly round. */
export const around = (ring, [X, Z], n) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let best = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) return; const t = ((p[0] - X) * ez - (p[1] - Z) * ex) / D, u = ((p[0] - X) * dz - (p[1] - Z) * dx) / D; if (u >= 0 && u <= 1 && t > best) best = t; }); return [X + dx * best, Z + dz * best]; });
const opening = (P, w, h, top) => { const a = w / 2; P.moveTo(-a, 0); if (top === 'ogive') { const s = h - w * .866; P.lineTo(-a, s); P.absarc(a, s, w, Math.PI, Math.PI * 2 / 3, true); P.absarc(-a, s, w, Math.PI / 3, 0, true); } else if (top === 'round') { P.lineTo(-a, h - a); P.absarc(0, h - a, a, Math.PI, 0, true); } else { P.lineTo(-a, h); P.lineTo(a, h); } P.lineTo(a, 0); P.closePath(); return P; };
/** The frame round an opening `w` wide and `h` high: `t` thick, `d` deep, its face at z. */
export const surround = (w, h, t, d, x, y, z, c, top = 'round') => { const s = opening(new THREE.Shape(), w + t * 2, h + t, top); s.holes.push(opening(new THREE.Path(), w, h, top)); return tint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(x, y, z - d), c); };
/** A deep doorway: `n` arches one inside the other, stepping back from z by `step` each. */
export const portal = (w, h, n, t, step, x, y, z, colors, top = 'round') => Array.from({ length: n }, (_, i) => { const k = (n - 1 - i) * t; return surround(w + k * 2, h + k, t + (i ? .02 : 0), step * (n - i) + .02, x, y, z - i * step, colors[i % colors.length], top); });
/** A row of `n` columns with foot and capital between u0 and u1. */
export const columns = (n, u0, u1, y, h, r, z, c, cl = c) => Array.from({ length: n }, (_, i) => { const x = n > 1 ? u0 + (u1 - u0) * i / (n - 1) : u0; return [drum(r * 1.4, r * 1.15, h * .05, x, y, z, cl, 10), drum(r, r * .86, h * .87, x, y + h * .05, z, c, 12), drum(r * .9, r * 1.35, h * .06, x, y + h * .9, z, cl, 10), box(r * 2.9, h * .04, r * 2.9, x, y + h * .98, z, cl)]; }).flat();
/** A balustrade from u0 to u1. */
export const balusters = (u0, u1, y, z, c, h = 1, gap = .42) => { const P = [box(u1 - u0, .14, .34, (u0 + u1) / 2, y + .07, z, c), box(u1 - u0, .14, .36, (u0 + u1) / 2, y + h - .07, z, c)]; for (let x = u0 + gap / 2; x < u1; x += gap) P.push(drum(.1, .07, h - .28, x, y + .14, z, c, 5)); return P; };
