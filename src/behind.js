import * as THREE from 'three';
/* In a street the houses hide most of the town, yet every tree, car and shop sign behind them was handed to the graphics card. Before a
   picture is drawn, looks go out from the eye all across the view, and each notes how far off and how high the house fronts are that it
   meets. What stands wholly behind and below them is left out of that picture. The reflections look out the same way, from where they are
   taken. Shadows are drawn as ever: what one cannot see may still throw a shadow into the street. Nothing is remembered from the picture before, so nothing comes late round a corner. */
const FULL = Math.PI * 2, RAYS = 2048, STEP = FULL / RAYS; // so many looks all round: one is about as wide as a dot and a half on a phone
const DEEP = 6; // so many fronts are kept along one look
const REACH = 170, STRIDE = 8; // metres: how far off a front still counts, and how far one rides before they are picked anew
const HAIR = .003; // what is hidden must stay this much below the edge of the roof: a dot or two
const dist = new Float32Array(RAYS * DEEP), top = new Float32Array(RAYS * DEEP), foot = new Float32Array(RAYS * DEEP), kept = new Uint8Array(RAYS);
const wrap = a => a > Math.PI ? a - FULL : a <= -Math.PI ? a + FULL : a;
/** Numbers to one front: from x, z to x, z, its roof, its foot, and the way it faces. */
const FRONT = 8;

export class Behind {
  /** Off: everything in view is drawn, as before. */
  on = true;
  /** Off: the same for the reflections alone. */
  mirrors = true;
  skipped = 0;
  #fronts = new Map(); #near = []; #at = null; #active = false; #first = null;
  #x = 0; #y = 0; #z = 0; #mid = 0; #from = 0; #to = -1; #view = new THREE.Vector3(); #turn = new THREE.Quaternion();
  sin = new Float32Array(RAYS); cos = new Float32Array(RAYS);

  /** The fronts of a square of the city: rows of [x, z, x, z, roof, foot, nx, nz], in metres. `foot` is -Infinity where nobody can look in under a house. */
  stand(key, rows) { this.#fronts.set(key, Float32Array.from(rows.flat())); this.#at = null; }
  drop(key) { if (this.#fronts.delete(key)) this.#at = null; }

  #pick() {
    const x = this.#x, z = this.#z, r = REACH + STRIDE; this.#at = [x, z]; this.#near.length = 0;
    for (const F of this.#fronts.values()) for (let i = 0; i < F.length; i += FRONT) {
      const dx = F[i + 2] - F[i], dz = F[i + 3] - F[i + 1], t = Math.min(1, Math.max(0, ((x - F[i]) * dx + (z - F[i + 1]) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(F[i] + dx * t - x, F[i + 1] + dz * t - z) < r) this.#near.push(F.subarray(i, i + FRONT));
    }
  }

  /** Looks out from the camera. Until `end`, the first frustum that asks is the picture's own; the others belong to shadows. */
  begin(cam, ground = -Infinity) {
    this.#active = false; this.#first = null; this.skipped = 0;
    if (!this.on || !this.#fronts.size) return;
    cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; this.#x = e[12]; this.#y = e[13]; this.#z = e[14];
    if (this.#y < ground - .5) return; // in a cutting or a tunnel one may look under the houses
    const v = this.#view, h = Math.abs(Math.tan(cam.fov * Math.PI / 360)) / cam.zoom, w = h * cam.aspect;
    // Straight up or down in the picture: then it holds every direction of the compass.
    this.#turn.setFromRotationMatrix(cam.matrixWorld).invert(); v.set(0, 1, 0).applyQuaternion(this.#turn);
    if (Math.abs(v.x) <= w * Math.abs(v.z) && Math.abs(v.y) <= h * Math.abs(v.z)) return;
    this.#turn.invert(); v.set(0, 0, -1).applyQuaternion(this.#turn); this.#mid = Math.atan2(v.x, v.z);
    let a = 0, b = 0;
    for (const s of [-1, 1]) for (const t of [-1, 1]) { v.set(s * w, t * h, -1).applyQuaternion(this.#turn); const q = wrap(Math.atan2(v.x, v.z) - this.#mid); a = Math.min(a, q); b = Math.max(b, q); }
    if (b - a > 3) return;
    this.#from = Math.floor(a / STEP) - 2; this.#to = Math.ceil(b / STEP) + 2;
    const n = this.#to - this.#from + 1;
    for (let k = 0; k < n; k++) { const q = this.#mid + (this.#from + k + .5) * STEP; this.sin[k] = Math.sin(q); this.cos[k] = Math.cos(q); kept[k] = 0; }
    if (!this.#at || Math.hypot(this.#x - this.#at[0], this.#z - this.#at[1]) > STRIDE) this.#pick();
    for (const F of this.#near) this.#front(F);
    this.#active = true;
  }
  end() { this.#active = false; }

  /** The first and last look between two angles, counted from the middle of the view, as far as they lie in it: `i` to `j`. */
  #span(a, b, pad) {
    // The far side of the compass can be reached the other way round.
    for (const s of [0, -FULL, FULL]) {
      const i = Math.max(this.#from, Math.ceil((a + s) / STEP - .5) - pad), j = Math.min(this.#to, Math.floor((b + s) / STEP - .5) + pad);
      if (i <= j) { this.i = i - this.#from; this.j = j - this.#from; return true; }
    }
    return false;
  }

  #front(F) {
    const nx = F[6], nz = F[7], ax = F[0] - this.#x, az = F[1] - this.#z, off = ax * nx + az * nz;
    if (off > -.05) return; // seen from behind a front is not there
    const a = wrap(Math.atan2(ax, az) - this.#mid), d = wrap(Math.atan2(F[2] - this.#x, F[3] - this.#z) - this.#mid - a);
    if (!this.#span(Math.min(a, a + d), Math.max(a, a + d), 0)) return;
    for (let k = this.i; k <= this.j; k++) {
      const far = off / (this.sin[k] * nx + this.cos[k] * nz); if (!(far > .5)) continue;
      this.#keep(k, far, (F[4] - this.#y) / far - HAIR, F[5] === -Infinity ? -Infinity : (F[5] - this.#y) / far + HAIR);
    }
  }
  #keep(k, d, t, f) {
    let n = kept[k], at = k * DEEP, far = -1;
    for (let i = at; i < at + n; i++) { if (dist[i] <= d && top[i] >= t && foot[i] <= f) return; if (far < 0 || dist[i] > dist[far]) far = i; }
    if (n < DEEP) { far = at + n; kept[k]++; } else if (dist[far] <= d) return;
    dist[far] = d; top[far] = t; foot[far] = f;
  }

  /** Whether houses hide all of a box. */
  box(x0, y0, z0, x1, y1, z1) {
    const X = this.#x, Y = this.#y, Z = this.#z, m = .1 + .004 * Math.hypot((x0 + x1) / 2 - X, (z0 + z1) / 2 - Z);
    x0 -= X + m; x1 -= X - m; z0 -= Z + m; z1 -= Z - m; y0 -= Y; y1 -= Y;
    if (x0 <= 0 && x1 >= 0 && z0 <= 0 && z1 >= 0) return false;
    const c = wrap(Math.atan2(x0 + x1, z0 + z1) - this.#mid); let a = 0, b = 0;
    for (let i = 0; i < 4; i++) { const q = wrap(wrap(Math.atan2(i & 1 ? x1 : x0, i & 2 ? z1 : z0) - this.#mid) - c); if (q < a) a = q; if (q > b) b = q; }
    if (!this.#span(c + a, c + b, 1)) return true; // beside the picture
    look: for (let k = this.i; k <= this.j; k++) {
      const s = 1 / (this.sin[k] || 1e-9), t = 1 / (this.cos[k] || 1e-9), p = x0 * s, q = x1 * s, u = z0 * t, v = z1 * t;
      const near = Math.max(Math.min(p, q), Math.min(u, v)), far = Math.min(Math.max(p, q), Math.max(u, v)); if (near > far || far < 0) continue;
      const hi = y1 / (y1 > 0 ? near : far), lo = y0 / (y0 < 0 ? near : far);
      for (let i = k * DEEP, e = i + kept[k]; i < e; i++) if (dist[i] < near && top[i] >= hi && foot[i] <= lo) continue look;
      return false;
    }
    return true;
  }
  ball(x, y, z, r) { return this.box(x - r, y - r, z - r, x + r, y + r, z + r); }

  /** Is this the picture itself that asks? */
  asks(frustum) { return this.#active && (this.#first ??= frustum) === frustum; }
}
export const behind = new Behind();

const box = new THREE.Box3(), ball = new THREE.Sphere(), M = new THREE.Matrix4();
const MOVES = 1; // metres: leaves, flags and the like reach this far beyond their shape
/** A thing that stays where it is. */
export function hideStill(mesh) {
  const g = mesh.geometry, own = mesh.intersectsFrustum, one = !mesh.isInstancedMesh; box.makeEmpty();
  let balls = null;
  if (one) { if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld); }
  else {
    if (!g.boundingSphere) g.computeBoundingSphere();
    balls = new Float32Array(mesh.count * 4);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, M); ball.copy(g.boundingSphere).applyMatrix4(M).applyMatrix4(mesh.matrixWorld); const { x, y, z } = ball.center, r = ball.radius + MOVES;
      balls.set([x, y, z, r], i * 4); box.min.min(new THREE.Vector3(x - r, y - r, z - r)); box.max.max(new THREE.Vector3(x + r, y + r, z + r));
    }
  }
  if (box.isEmpty()) return;
  if (one) box.expandByScalar(MOVES);
  const { min: a, max: b } = box.clone(), was = mesh.matrixWorld.elements.slice(), n = mesh.count;
  mesh.intersectsFrustum = function (frustum) {
    if (!own.call(this, frustum)) return false;
    if (!behind.asks(frustum)) return true;
    const e = this.matrixWorld.elements; for (const i of [0, 2, 5, 12, 13, 14]) if (e[i] !== was[i]) return true; // it has moved after all
    let hidden = behind.box(a.x, a.y, a.z, b.x, b.y, b.z);
    if (!hidden && balls && this.count === n) { hidden = true; for (let i = 0; i < balls.length; i += 4) if (!behind.ball(balls[i], balls[i + 1], balls[i + 2], balls[i + 3])) { hidden = false; break; } }
    if (hidden) behind.skipped++;
    return !hidden;
  };
}
/** People and vehicles: a batch whose copies are elsewhere in every picture. Shadows and reflections draw it whole, as they did. */
export function hideMoving(mesh, margin = .5) {
  const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const reach = g.boundingSphere.center.length() + g.boundingSphere.radius + margin;
  mesh.frustumCulled = true;
  mesh.intersectsFrustum = function (frustum) {
    if (!behind.asks(frustum)) return true;
    const p = this.matrixWorld.elements, a = this.instanceMatrix.array;
    for (let i = 0; i < this.count * 16; i += 16) if (!behind.ball(a[i + 12] + p[12], a[i + 13] + p[13], a[i + 14] + p[14], reach)) return true;
    behind.skipped++; return false;
  };
}
/** All that stands in a finished square, a little at a time. */
export function* hideAll(group) {
  // The halos of the lamps are set in place by their shader: their shape does not say where they are.
  const placed = o => !o.geometry.isInstancedBufferGeometry && !o.material.isShaderMaterial;
  const all = []; let n = 0; group.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.frustumCulled && o.geometry.attributes.position && placed(o)) all.push(o); });
  for (const o of all) { n += o.isInstancedMesh ? o.count * 8 : o.geometry.boundingBox ? 50 : o.geometry.attributes.position.count; hideStill(o); if (n > 15000) { n = 0; yield; } }
}
