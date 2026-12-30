import { THREE, merge, tint, box, rod, hash } from '../shared/util.js';
import { MOBILE } from '../shared/detail.js';
import { bySquare } from '../shared/lists.js';
/* What lies on the port's ground, from world/portdetail.json (cities/barcelona/tools/port_detail.py): the edge of the quays with its bollards and
   fenders, floodlight masts, the new cars and trailers waiting to be shipped, rails with a few wagons, pipes and the walls round the
   tank farms. None of it is reached, so nothing here is solid. */
const CHUNK = 500, LOT = 200, CLOSE = 150;
const PAINT = ['#e4e5e4', '#9ea2a8', '#2c2e33', '#942a26', '#27477a', '#c6c2b8', '#5c6064', '#dcdddc'];

/** A car of some 40 triangles, its length along z. The instance's color is its paint; the glass stays dark. */
function car() {
  return merge([box(1.8, .62, 4.3, 0, .62, 0, '#ffffff'), box(1.64, .52, 2.3, 0, 1.19, -.25, '#3a4048'), box(1.6, .08, 1.7, 0, 1.48, -.35, '#ffffff'), box(1.86, .42, 2.9, 0, .22, 0, '#17181a')]);
}
/** A semitrailer, its length along z, standing on its legs and wheels. The instance's color is the box's. */
function trailer() {
  return merge([box(2.55, 2.7, 13.4, 0, 2.6, 0, '#ffffff'), box(2.4, .3, 13.4, 0, 1.1, 0, '#3a3c3f'), box(2.5, 1.05, 3.4, 0, .53, -4.6, '#1b1c1e'), box(1.6, 1, .25, 0, .5, 3.6, '#2b2d30')]);
}
/** A floodlight mast of 30 m with its crown of lamps. */
function mast() {
  const parts = [rod([0, 0, 0], [0, 30, 0], .42, '#8d9296', .22, 6), box(3.4, .18, 3.4, 0, 29.6, 0, '#55595d')];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; parts.push(box(.55, .45, .55, Math.cos(a) * 1.55, 30, Math.sin(a) * 1.55, '#f1efe2')); }
  return merge(parts);
}
/** A flat wagon with a container or two, its length along z. */
function wagon() {
  return merge([box(2.6, .35, 19.4, 0, 1.15, 0, '#4a4038'), box(2.2, .8, 3, 0, .6, -7, '#1e1e20'), box(2.2, .8, 3, 0, .6, 7, '#1e1e20')]);
}

/** Flat strips and upright walls, gathered by square into one mesh each. */
class Strips {
  constructor() { this.squares = new Map(); }
  quad(a, b, c, d, color) {
    const k = Math.floor(a[0] / CHUNK) + ',' + Math.floor(a[2] / CHUNK);
    let q = this.squares.get(k); if (!q) this.squares.set(k, q = { p: [], n: [], c: [], i: [] });
    const at = q.p.length / 3, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    for (const p of [a, b, c, d]) { q.p.push(...p); q.n.push(...n); q.c.push(color.r, color.g, color.b); }
    q.i.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  lay(group, mat) {
    for (const q of this.squares.values()) {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of [['position', q.p], ['normal', q.n], ['color', q.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
      g.setIndex(q.i); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = 'port'; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); m.updateMatrixWorld(true);
    }
  }
}
/** Each stretch of a flat list x, z, x, z…: its ends, its length and the way to its right. */
function* stretches(line) {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const ax = line[i], az = line[i + 1], bx = line[i + 2], bz = line[i + 3], l = Math.hypot(bx - ax, bz - az);
    if (l > .3) yield { ax, az, bx, bz, l, dx: (bx - ax) / l, dz: (bz - az) / l, rx: (bz - az) / l, rz: -(bx - ax) / l, yaw: Math.atan2(bx - ax, bz - az) };
  }
}
/** Every `step` metres along a line, the first half a step in. */
function* along(line, step) {
  let next = step / 2;
  for (const s of stretches(line)) { for (; next < s.l; next += step) yield { ...s, x: s.ax + s.dx * next, z: s.az + s.dz * next }; next -= s.l; }
}
const colors = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new THREE.Color(v)]));

/** `many` places instanced copies, `ground` is the height at a point; what is only seen from near goes into `near`. */
export function raiseDetail(group, d, { many, ground, near }) {
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .15 });
  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const c = colors({ coping: '#b8b4aa', line: '#d9a826', ballast: '#7d746a', steel: '#4d4038', pipe: '#c8c4b8', rust: '#9a6a4a', green: '#7f9480', bund: '#a39e92' });
  const s = new Strips(), squares = rows => bySquare(rows, CHUNK).values(), H = (x, z) => ground(x, z);
  /** A band from `u` to `v` metres right of a stretch, `y` above the ground. */
  const band = (q, u, v, y, color) => {
    const p = (x, z, o) => [x + q.rx * o, H(x - q.rx * 1.5, z - q.rz * 1.5) + y, z + q.rz * o];
    s.quad(p(q.ax, q.az, u), p(q.ax, q.az, v), p(q.bx, q.bz, v), p(q.bx, q.bz, u), color);
  };
  const wall = (ax, az, bx, bz, y0, y1, color) => { const a = H(ax, az), b = H(bx, bz); s.quad([ax, a + y0, az], [bx, b + y0, bz], [bx, b + y1, bz], [ax, a + y1, az], color); };

  // the quays: a coping of concrete, a yellow line, bollards, and on the face the fenders that ships lie against
  const bollards = [], fenders = [];
  for (const line of d.quays) {
    for (const q of stretches(line)) { band(q, -1.6, .35, .19, c.coping); band(q, -2.9, -2.65, .19, c.line); }
    for (const q of along(line, 21)) bollards.push([q.x - q.rx * .9, H(q.x - q.rx * 2, q.z - q.rz * 2) + .18, q.z - q.rz * .9, q.yaw, 1, 1, 1]);
    for (const q of along(line, 13)) fenders.push([q.x + q.rx * .5, H(q.x - q.rx * 2, q.z - q.rz * 2) - 1.9, q.z + q.rz * .5, q.yaw, 1, 1, 1]);
  }
  const bollard = merge([tint(new THREE.CylinderGeometry(.24, .34, .55, 7).translate(0, .28, 0), '#23262a'), tint(new THREE.CylinderGeometry(.4, .3, .18, 7).translate(0, .62, 0), '#23262a')]);
  for (const rows of squares(bollards)) near(many(group, bollard, solid, rows), rows, 600);
  for (const rows of squares(fenders)) near(many(group, tint(new THREE.CylinderGeometry(.55, .55, 1.9, 7).translate(0, .95, 0), '#141517'), solid, rows), rows, 900);

  // rails, and here and there a train of containers
  const wagons = [], loads = [];
  d.rails.forEach((line, n) => {
    for (const q of stretches(line)) { band(q, -1.7, 1.7, .2, c.ballast); band(q, -.91, -.76, .27, c.steel); band(q, .76, .91, .27, c.steel); }
    if (hash(n, line[0]) > .3) return;
    let left = 14 + Math.floor(hash(line[1], n) * 14);
    for (const q of along(line, 20.4)) {
      if (left-- <= 0) break;
      const y = H(q.x, q.z) + .27; wagons.push([q.x, y, q.z, q.yaw, 1, 1, 1]);
      const r = hash(q.x, q.z), two = r > .6;
      if (r < .15) continue;
      for (const o of two ? [-4.6, 4.6] : [0]) loads.push([q.x + q.dx * o, y + 1.3, q.z + q.dz * o, q.yaw, 2.44, 2.6, two ? 6.1 : 12.2, ['#8e3b30', '#2f5b86', '#3b7a78', '#b9b4aa', '#c98a2e', '#566b3f'][Math.floor(hash(q.z, o, q.x) * 6)]]);
    }
  });
  for (const rows of squares(wagons)) near(many(group, wagon(), solid, rows), rows, 900);
  const crate = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  for (const rows of squares(loads)) near(many(group, crate, new THREE.MeshStandardMaterial({ roughness: .8 }), rows), rows, 1400);

  // pipes on their supports
  const stands = [];
  d.pipes.forEach(line => {
    const color = [c.pipe, c.pipe, c.pipe, c.rust, c.green][Math.floor(hash(line[0], line[1]) * 5)];
    for (const q of stretches(line)) {
      for (const [y0, o] of [[.75, -.45], [.75, .45]]) {
        const ax = q.ax + q.rx * o, az = q.az + q.rz * o, bx = q.bx + q.rx * o, bz = q.bz + q.rz * o, a = H(ax, az) + y0, b = H(bx, bz) + y0, r = .27;
        const at = (x, y, z, k) => [x + q.rx * r * Math.cos(k * 1.5708), y + r * Math.sin(k * 1.5708), z + q.rz * r * Math.cos(k * 1.5708)];
        for (let k = 0; k < 4; k++) s.quad(at(ax, a, az, k), at(bx, b, bz, k), at(bx, b, bz, k + 1), at(ax, a, az, k + 1), color);
      }
    }
    for (const q of along(line, 7)) stands.push([q.x, H(q.x, q.z), q.z, q.yaw, 1.6, .55, .25, '#6d6a63']);
  });
  for (const rows of squares(stands)) near(many(group, crate, new THREE.MeshStandardMaterial({ roughness: .9 }), rows), rows, 450);

  // the walls that hold what a tank might spill
  for (const line of d.bunds) for (const q of stretches(line)) {
    wall(q.ax - q.rx * .2, q.az - q.rz * .2, q.bx - q.rx * .2, q.bz - q.rz * .2, -.2, 1.5, c.bund); wall(q.ax + q.rx * .2, q.az + q.rz * .2, q.bx + q.rx * .2, q.bz + q.rz * .2, -.2, 1.5, c.bund);
    band(q, -.2, .2, 1.5, c.bund);
  }
  s.lay(group, flat);

  const masts = d.masts.map(([x, z]) => [x, H(x, z), z, hash(x, z) * Math.PI, 1, 1, 1]);
  for (const rows of squares(masts)) many(group, mast(), solid, rows);

  // what waits on the quays: the lots are grids of places, one digit each
  const park = (lots, geo, paint, far, plain) => {
    const rows = [];
    for (const [ang, pu, pv, fx, fz, nv, nu, taken, up] of lots) {
      const u = [Math.cos(ang), Math.sin(ang)], n = [-u[1], u[0]], yaw = Math.atan2(n[0], n[1]);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = +taken[j * nu + i]; if (!k) continue;
        const x = fx + u[0] * i * pu + n[0] * j * pv, z = fz + u[1] * i * pu + n[1] * j * pv;
        rows.push([x, H(x, z) + .16 + +up[j * nu + i], z, yaw + (hash(x, z) < .5 ? 0 : Math.PI), 1, 1, 1, paint(k, x, z)]);
      }
    }
    if (!plain) { for (const list of squares(rows)) near(many(group, geo, painted, list), list, far); return; }
    // whole only close by; farther off a plain box stands for each
    for (const list of bySquare(rows, LOT).values()) { near(many(group, geo, painted, list), list, CLOSE, 0, LOT); near(many(group, plain, painted, list), list, far, CLOSE, LOT); }
  };
  // the box of a car far off: ten triangles, darker above where the glass would be
  const lump = new THREE.BoxGeometry(1.8, 1.15, 4.2).translate(0, .75, 0), index = [...lump.index.array]; index.splice(18, 6); lump.setIndex(index);
  park(d.cars, car(), k => PAINT[k - 1], MOBILE ? 550 : 1100, tint(lump, '#d4d4d4'));
  park(d.trailers, trailer(), (k, x, z) => hash(x, z) < .8 ? '#e2e3e1' : ['#8e3b30', '#2f5b86', '#3d6b45'][Math.floor(hash(z, x) * 3)], MOBILE ? 700 : 1500);
}
