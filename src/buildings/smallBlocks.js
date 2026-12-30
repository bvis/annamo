import { THREE, box, merge, tint } from '../shared/util.js';
import { hash } from '../shared/hash.js';
import { area } from '../shared/ring.js';

// Tanks and sheds that the municipal map draws like houses. tools/passes/small_structures.py marks them with
// 4 (tank) and 5 (shed) in the fourth place of a unit and writes their height, which is an estimate,
// as are roofs, doors and colors.
export const TANK = 4, SHED = 5;
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25 });
const COATS = ['#dedcd3', '#d3d1c6', '#c4c7c4', '#aeb6b4', '#9fae9f'];
const WALLS = ['#d8d0bd', '#c9b79a', '#e2ddd0', '#b7ada0', '#a9705a', '#bfc3bd'], ROOFS = ['#9a5a43', '#8f918c', '#6f7372', '#a8a296', '#5f6e66'];
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length)];
const lists = new WeakMap();
const of = t => lists.get(t) ?? lists.set(t, { paint: [], metal: [] }).get(t);

/** Takes part `u` of the houses on tile `t` if it is a tank or a shed. */
export function smallBlock(t, u) {
  if (u.pub !== TANK && u.pub !== SHED) return false;
  const o = u.rings[0], P = [];
  for (let i = 0; i < o.length; i += 2) P.push([o[i], o[i + 1]]);
  for (let i = 0; i < P.length; i++) { const [x, z] = P[i], [X, Z] = P[(i + 1) % P.length]; t.solid.push([x + t.ox, z + t.oz, X + t.ox, Z + t.oz]); }
  const ground = P.map(([x, z]) => t.height(x, z)), low = Math.min(...ground) - .2, top = Math.max(u.base + u.h, Math.max(...ground) + 1.8);
  u.top = top - u.base;
  (u.pub === TANK ? tank : shed)(of(t), u, P, low, top);
  return true;
}
function tank(out, u, P, low, top) {
  const n = P.length, x = P.reduce((s, p) => s + p[0], 0) / n, z = P.reduce((s, p) => s + p[1], 0) / n;
  const r = Math.sqrt(Math.abs(area(u.rings[0])) / Math.PI), sides = r > 3 ? 20 : 12, color = pick(COATS, u.b, 61), high = top - low;
  const drum = (rad, h, y, c, open) => tint(new THREE.CylinderGeometry(rad, rad, h, sides, 1, open).translate(x, y, z), c);
  out.metal.push(drum(r, high, low + high / 2, color, true));
  out.metal.push(tint(new THREE.ConeGeometry(r * 1.03, Math.max(.18, r * .28), sides).translate(x, top + Math.max(.18, r * .28) / 2, z), color));
  for (const y of [low + .25, top - .06, ...(high > 4.5 ? [low + high / 2] : [])]) out.metal.push(drum(r + .04, .12, y, '#8b8f8d', true));
  // a ladder up one side
  const a = hash(u.b, 62) * Math.PI * 2, at = (d, side, y, w, h, deep) => box(w, h, deep, 0, 0, 0, '#5d6160').rotateY(Math.PI / 2 - a).translate(x + Math.cos(a) * d - Math.sin(a) * side, y, z + Math.sin(a) * d + Math.cos(a) * side);
  for (const side of [-.2, .2]) out.metal.push(at(r + .1, side, low + (high + .5) / 2, .05, high + .5, .05));
  for (let y = low + .5; y < top; y += .5) out.metal.push(at(r + .1, 0, y, .42, .035, .035));
}
function shed(out, u, P, low, top) {
  const wall = pick(WALLS, u.b, 63), roof = pick(ROOFS, u.b, 64);
  // a roof that leans one way, across the longest side
  let long = 0, len = 0;
  P.forEach(([x, z], i) => { const [X, Z] = P[(i + 1) % P.length], l = Math.hypot(X - x, Z - z); if (l > len) { len = l; long = i; } });
  const [ax, az] = P[long], [bx, bz] = P[(long + 1) % P.length], nx = -(bz - az) / (len || 1), nz = (bx - ax) / (len || 1);
  const across = P.map(([x, z]) => (x - ax) * nx + (z - az) * nz), near = Math.min(...across), deep = Math.max(.5, Math.max(...across) - near);
  const rise = Math.min(.6, deep * .18), Y = (x, z) => top + rise * (((x - ax) * nx + (z - az) * nz - near) / deep - .5);
  const faces = (list, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(2), 3)); g.computeVertexNormals(); return tint(g, color); };
  const flip = THREE.ShapeUtils.isClockWise(P.map(([x, z]) => new THREE.Vector2(x, z)));
  const walls = [], trim = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], [a, b] = flip ? [p, q] : [q, p];
    const band = (lo, hi, list) => list.push([[a[0], lo(a), a[1]], [b[0], lo(b), b[1]], [b[0], hi(b), b[1]]], [[a[0], lo(a), a[1]], [b[0], hi(b), b[1]], [a[0], hi(a), a[1]]]);
    band(() => low, ([x, z]) => Y(x, z) - .12, walls);
    band(([x, z]) => Y(x, z) - .12, ([x, z]) => Y(x, z) + .04, trim);
  });
  const flat = P.map(([x, z]) => new THREE.Vector2(x, z));
  const lid = THREE.ShapeUtils.triangulateShape(flat.slice(), []).map(f => { const v = f.map(i => [P[i][0], Y(...P[i]) + .04, P[i][1]]); const [a, b, c] = v; return (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0 ? [a, c, b] : v; });
  out.paint.push(faces(walls, wall), faces(trim, '#57544d'), faces(lid, roof));
  // one door, in the longest side
  if (len < 1.2) return;
  const inner = flip ? 1 : -1, mx = (ax + bx) / 2, mz = (az + bz) / 2, yaw = Math.atan2(-(bz - az), bx - ax), ground = Math.max(low + .2, u.base);
  const door = (w, h, d, c) => box(w, h, d, 0, 0, 0, c).rotateY(yaw).translate(mx + nx * inner * .02, ground + h / 2 - .1, mz + nz * inner * .02);
  out.paint.push(door(Math.min(1, len * .6) + .12, 2.02, .03, '#dcd8cc'), door(Math.min(1, len * .6), 1.96, .06, pick(['#4f5d52', '#6b5443', '#55606a', '#7c7f7c'], u.b, 65)));
}
/** The meshes of a tile, after its last house. */
export function putSmallBlocks(t) {
  const s = lists.get(t); if (!s) return;
  lists.delete(t);
  for (const [list, material] of [[s.paint, paint], [s.metal, metal]]) if (list.length) {
    const mesh = new THREE.Mesh(merge(list), material); mesh.name = 'smallBlocks'; mesh.castShadow = mesh.receiveShadow = true; t.own(mesh);
  }
}
