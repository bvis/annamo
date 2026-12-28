/* Surfaces that carry their own light. Below ground nothing moves the lamps, so what each corner receives from the long rows of
   tubes is worked out once and painted into the surface: no lamps to compute while playing, on phones as on fast machines. */
import { THREE } from '../util.js';
const col = new THREE.Color();
export const pair = (a, b) => [Math.min(a, b), Math.max(a, b)];
/** A row of tubes along x or z. `of`: [{ along:'x', a, b, y, c, power }], c being the other coordinate. */
export function received(lamps, p, n, base) {
  let e = base * (.8 + .2 * n[1]);
  for (const l of lamps) {
    const s = l.along === 'x' ? p[0] : p[2], o = l.along === 'x' ? p[2] : p[0], no = l.along === 'x' ? n[2] : n[0], dy = l.y - p[1], dc = l.c - o, d = Math.max(.32, Math.hypot(dy, dc)), k = (dy * n[1] + dc * no) / d;
    if (l.pit && p[1] < -.02 && Math.abs(o) < l.pit + .01) { // the platform's edge keeps the light out of the pit
      const at = Math.sign(l.c) * l.pit, t = (at - l.c) / (o - l.c || 1e-6); if (t > 0 && t < 1 && l.y + (p[1] - l.y) * t < 0) continue;
    }
    const ends = (Math.atan((l.b - s) / d) - Math.atan((l.a - s) / d)) / Math.PI, side = Math.abs(l.along === 'x' ? n[0] : n[2]);
    e += l.power * ends / d * (Math.max(0, k) + .12 * side);
  }
  return Math.min(e, 2.4);
}
export class Kit {
  constructor() { this.by = new Map(); this.lamps = []; this.base = .1; }
  under(lamps, base) { this.lamps = lamps; this.base = base; return this; }
  bin(mat) { return this.by.get(mat) ?? this.by.set(mat, { p: [], n: [], t: [], c: [], i: [] }).get(mat); }
  /** A flat piece from corner o along u and v, turned towards `to`. uv: [left, bottom, right, top]. glow: lit from within. */
  sheet(mat, o, u, v, { to = null, uv = [0, 0, 1, 1], color = '#fff', step = 1.6, glow = 0 } = {}) {
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(a => a / l);
    const back = to && n[0] * (to[0] - o[0]) + n[1] * (to[1] - o[1]) + n[2] * (to[2] - o[2]) < 0; if (back) n = n.map(a => -a);
    const nu = Math.max(1, Math.ceil(Math.hypot(...u) / step)), nv = Math.max(1, Math.ceil(Math.hypot(...v) / step)), B = this.bin(mat), at = B.p.length / 3; col.set(color);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, p = [0, 1, 2].map(k => o[k] + u[k] * a + v[k] * b), e = glow || received(this.lamps, p, n, this.base);
      B.p.push(...p); B.n.push(...n); B.t.push(uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b); B.c.push(col.r * e, col.g * e, col.b * e);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; B.i.push(...(back ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
    return this;
  }
  /** A block between two corners. skip: faces nobody sees, such as '-y'. */
  block(mat, x0, y0, z0, x1, y1, z1, { skip = '', ...o } = {}) {
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0, m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], out = (x, y, z) => ({ ...o, to: [m[0] + x * 1e4, m[1] + y * 1e4, m[2] + z * 1e4] });
    if (!skip.includes('-y')) this.sheet(mat, [x0, y0, z0], [X, 0, 0], [0, 0, Z], out(0, -1, 0)); if (!skip.includes('+y')) this.sheet(mat, [x0, y1, z0], [X, 0, 0], [0, 0, Z], out(0, 1, 0));
    if (!skip.includes('-x')) this.sheet(mat, [x0, y0, z0], [0, 0, Z], [0, Y, 0], out(-1, 0, 0)); if (!skip.includes('+x')) this.sheet(mat, [x1, y0, z1], [0, 0, -Z], [0, Y, 0], out(1, 0, 0));
    if (!skip.includes('-z')) this.sheet(mat, [x1, y0, z0], [-X, 0, 0], [0, Y, 0], out(0, 0, -1)); if (!skip.includes('+z')) this.sheet(mat, [x0, y0, z1], [X, 0, 0], [0, Y, 0], out(0, 0, 1));
    return this;
  }
  /** A surface drawn out along x: `line` gives [z, y] points, lit from the inside `to` = [z, y]. across: metres of texture round the bend. */
  sweep(mat, line, x0, x1, { to, tile = [1, 1], color = '#fff', step = 1.6, away = false } = {}) {
    const B = this.bin(mat), nx = Math.ceil((x1 - x0) / step); col.set(color); let along = 0;
    for (let k = 0; k + 1 < line.length; k++) {
      const [a, b] = [line[k], line[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = B.p.length / 3;
      const bend = i => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let n = [-(q[1] - p[1]) / m, (q[0] - p[0]) / m]; if (n[0] * (to[0] - line[i][0]) + n[1] * (to[1] - line[i][1]) < 0 !== away) n = [-n[0], -n[1]]; return [0, n[1], n[0]]; };
      for (const [i, q] of [[k, a], [k + 1, b]]) { const n = bend(i); for (let j = 0; j <= nx; j++) { const x = x0 + (x1 - x0) * j / nx, p = [x, q[1], q[0]], e = received(this.lamps, p, n, this.base); B.p.push(...p); B.n.push(...n); B.t.push(x / tile[0], (along + (i > k ? l : 0)) / tile[1]); B.c.push(col.r * e, col.g * e, col.b * e); } }
      const n = bend(k), face = (b[1] - a[1]) * n[2] - (b[0] - a[0]) * n[1]; // which way the triangles have to turn to be seen from inside
      for (let j = 0; j < nx; j++) { const p = at + j, q = p + 1, r = p + nx + 1, s = r + 1; B.i.push(...(face > 0 ? [p, q, r, q, s, r] : [p, r, q, q, r, s])); }
      along += l;
    }
    return this;
  }
  meshes() {
    return [...this.by].map(([mat, B]) => {
      const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.t, 2], ['color', B.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      g.setIndex(B.i); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m;
    });
  }
}
/** Added to Kit: a surface between two lines of points, for whatever is neither flat nor straight. */
Kit.prototype.web = function (mat, A, B, rows, { to, uv = (i, j) => [i, j], color = '#fff', glow = 0 } = {}) {
  const at = (i, j) => [0, 1, 2].map(k => A[i][k] + (B[i][k] - A[i][k]) * j / rows);
  for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j < rows; j++) {
    const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], u = q[1].map((v, k) => v - q[0][k] + q[3][k] - q[2][k]), v = q[2].map((w, k) => w - q[0][k] + q[3][k] - q[1][k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map(a => a / l); const back = n[0] * (to[0] - q[0][0]) + n[1] * (to[1] - q[0][1]) + n[2] * (to[2] - q[0][2]) < 0; if (back) n = n.map(a => -a);
    const P = this.bin(mat), s = P.p.length / 3; col.set(color);
    q.forEach((p, k) => { const e = glow || received(this.lamps, p, n, this.base); P.p.push(...p); P.n.push(...n); P.t.push(...uv(i + (k & 1), (j + (k >> 1)) / rows, p)); P.c.push(col.r * e, col.g * e, col.b * e); });
    P.i.push(...(back ? [s, s + 2, s + 1, s + 1, s + 2, s + 3] : [s, s + 1, s + 2, s + 1, s + 3, s + 2]));
  }
  return this;
};
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Added to Kit: a rounded surface. f(u, v) with u and v from 0 to 1 gives its points; `to` is where it is seen from (or, with away, the side it turns its back on). */
Kit.prototype.patch = function (mat, f, nu, nv, { to, away = false, color = '#fff', glow = 0, uv = (u, v) => [u, v] } = {}) {
  const B = this.bin(mat), at = B.p.length / 3, e = 1e-3, P = (u, v) => f(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  const over = (u, v) => cross(less(P(u + e, v), P(u - e, v)), less(P(u, v + e), P(u, v - e))), across = (u, v) => { const n = over(u, v); return unit(Math.hypot(...n) > 1e-9 ? n : over(u, v < .5 ? v + .04 : v - .04)); }, n0 = across(.5, .5), back = dot(n0, less(to, f(.5, .5))) < 0 !== away; col.set(color);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); let n = across(u, v); if (back) n = [-n[0], -n[1], -n[2]]; const l = glow || received(this.lamps, p, n, this.base); B.p.push(...p); B.n.push(...n); B.t.push(...uv(u, v, p)); B.c.push(col.r * l, col.g * l, col.b * l); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; B.i.push(...(back ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  return this;
};
/** Added to Kit: a round bar that follows the points. */
Kit.prototype.tube = function (mat, points, r, { sides = 7, color = '#fff', glow = 0 } = {}) {
  const B = this.bin(mat), at = B.p.length / 3, n = points.length; col.set(color); let side = null;
  points.forEach((p, k) => {
    const d = unit(less(points[Math.min(n - 1, k + 1)], points[Math.max(0, k - 1)])); side = side ? unit(less(side, d.map(a => a * dot(side, d)))) : unit(cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0])); const other = cross(d, side);
    for (let i = 0; i <= sides; i++) { const a = i / sides * 2 * Math.PI, m = [0, 1, 2].map(j => side[j] * Math.cos(a) + other[j] * Math.sin(a)), q = p.map((v, j) => v + m[j] * r), l = glow || received(this.lamps, q, m, this.base); B.p.push(...q); B.n.push(...m); B.t.push(i / sides, k); B.c.push(col.r * l, col.g * l, col.b * l); }
  });
  for (let k = 0; k + 1 < n; k++) for (let i = 0; i < sides; i++) { const a = at + k * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1; B.i.push(a, b, c, b, d, c); }
  return this;
};
/** Added to Kit: a disc or drum lying along x, y or z, closed at both ends. */
Kit.prototype.drum = function (mat, [x, y, z], r, long, axis = 'z', { sides = 18, color = '#fff', hub = color } = {}) {
  const k = 'xyz'.indexOf(axis), end = s => { const p = [x, y, z]; p[k] += s * long / 2; return p; }, A = end(-1), C = end(1); this.tube(mat, [A, C], r, { sides, color });
  for (const [c, s] of [[A, -1], [C, 1]]) { const n = [0, 0, 0]; n[k] = s; const u = k === 1 ? [1, 0, 0] : [0, 1, 0], v = cross(n, u), B = this.bin(mat), at = B.p.length / 3; col.set(hub); const put = p => { const l = received(this.lamps, p, n, this.base); B.p.push(...p); B.n.push(...n); B.t.push(0, 0); B.c.push(col.r * l, col.g * l, col.b * l); }; put(c); for (let i = 0; i <= sides; i++) { const a = i / sides * 2 * Math.PI; put(c.map((q, j) => q + r * (u[j] * Math.cos(a) + v[j] * Math.sin(a)))); } for (let i = 1; i <= sides; i++) B.i.push(at, at + i, at + i + 1); }
  return this;
};
let levels = []; // all plates bend at the same heights, so that no light shows between them
/** Says at which heights the plates to come bend, besides the usual ones: where their windows and stripes begin and end. */
export const bendAt = more => { levels = [...new Set([0, .3, .7, 1.03, 1.3, 1.64, 1.7, ...more])].sort((a, b) => a - b); };
/** Added to Kit: a flat or bent plate in x and y with a rounded opening, z following from the height. d: which side it is on; inside: seen from the middle. */
Kit.prototype.plate = function (mat, [x0, x1, y0, y1], hole, zed, d, { color = '#fff', nx = 1, uv, inside = false } = {}) {
  const f = (a, b, c, e) => { if (b - a > .004 && e - c > .004) { const h = [c, ...levels.filter(y => y > c + .004 && y < e - .004), e], n = h.length - 1; this.patch(mat, (u, v) => { const i = Math.min(n - 1, Math.floor(v * n)), y = h[i] + (h[i + 1] - h[i]) * (v * n - i); return [a + (b - a) * u, y, d * zed(y)]; }, Math.max(1, Math.ceil((b - a) / 2.2 * nx)), n, { to: [(a + b) / 2, (c + e) / 2, inside ? 0 : d * 1e4], color, uv }); } };
  if (!hole) { f(x0, x1, y0, y1); return this; } const { x0: a, x1: b, y0: c, y1: e, r = .07 } = hole; f(x0, a, y0, y1); f(b, x1, y0, y1); f(a, b, y0, c); f(a, b, e, y1);
  for (const [X, Y, sx, sy] of [[a, c, 1, 1], [b, c, -1, 1], [a, e, 1, -1], [b, e, -1, -1]]) this.patch(mat, (u, v) => { const t = u * Math.PI / 2, x = X + sx * r * (1 - Math.cos(t)) * v, y = Y + sy * r * (1 - Math.sin(t)) * v; return [x, y, d * zed(y)]; }, 4, 1, { to: [X, Y, inside ? 0 : d * 1e4], color, uv });
  return this;
};
/** The outline of a rounded opening, once around. */
export function rounded({ x0, x1, y0, y1, r = .07 }, in_ = 0, n = 4) {
  const p = [], q = Math.max(.004, r - in_); for (const [x, y, a] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Math.PI / 2; p.push([x + q * Math.cos(t), y + q * Math.sin(t)]); } p.push(p[0]); return p;
}
