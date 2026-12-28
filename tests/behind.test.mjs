import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Behind, behind, hideAll, hideMoving, hideStill } from '../src/render/behind.js';

// The eye stands at the origin, 1.4 m up, and looks along -z like a rider. A front 40 m long and 15 m high stands 20 m ahead, facing it.
const eye = (y = 1.4, look = -1) => { const c = new THREE.PerspectiveCamera(60, .6, .2, 5000); c.position.set(0, y, 0); c.lookAt(0, y, look); c.updateMatrixWorld(); return c; };
const front = (z = -20, roof = 15, foot = -Infinity, n = 1, half = 20) => [-half, z, half, z, roof, foot, 0, n];
const street = (rows, cam = eye(), ground) => { const b = new Behind(); b.stand('a', rows); b.begin(cam, ground); return b; };
const frustum = cam => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

test('A house hides what is low behind it, but not what is before it or rises above it', () => {
  const b = street([front()]);
  assert.ok(b.box(-2, 0, -40, 2, 5, -36));
  assert.ok(!b.box(-2, 0, -15, 2, 5, -12));
  assert.ok(!b.box(-2, 0, -21, 2, 5, -19), 'it stands in the wall');
  // The roof cuts the view at 13.6 m over 20 m: 25.8 m high at 36 m.
  assert.ok(b.box(-2, 0, -40, 2, 24, -36)); assert.ok(!b.box(-2, 0, -40, 2, 28, -36));
});

test('A gap between two houses is looked through', () => {
  const b = street([[-20, -20, -1, -20, 15, -Infinity, 0, 1], [1, -20, 20, -20, 15, -Infinity, 0, 1]]);
  assert.ok(!b.box(-1, 0, -60, 1, 2, -58));
  assert.ok(!b.box(-9, 0, -60, 9, 2, -58), 'only its middle shows');
  assert.ok(b.box(-9, 0, -60, -6, 2, -58));
});

test('Two houses that share a corner leave no gap', () => {
  const b = street([[-20, -20, 0, -20, 15, -Infinity, 0, 1], [0, -20, 20, -20, 15, -Infinity, 0, 1]]);
  assert.ok(b.box(-2, 0, -40, 2, 5, -36));
});

test('Of a low house and a high one behind it both count', () => {
  const b = street([front(-20, 4), front(-50, 40)]);
  assert.ok(b.box(-2, 0, -30, 2, 3, -28)); assert.ok(!b.box(-2, 0, -30, 2, 9, -28)); assert.ok(b.box(-2, 0, -70, 2, 20, -66));
});

test('A front hides nothing from behind, from under the ground, or once its square is gone', () => {
  const far = [-2, 0, -40, 2, 5, -36];
  assert.ok(!street([front(-20, 15, -Infinity, -1)]).box(...far));
  const b = new Behind(); b.stand('a', [front()]); b.begin(eye(-6), 0);
  assert.ok(!b.asks({}));
  b.begin(eye()); assert.ok(b.box(...far));
  b.drop('a'); b.begin(eye()); assert.ok(!b.asks({}));
});

test('Where a road runs under the houses one looks in below their foot', () => {
  const b = street([front(-20, 15, 0)]);
  assert.ok(b.box(-2, 0, -40, 2, 5, -36)); assert.ok(!b.box(-2, -8, -40, 2, -4, -36));
});

test('It works in every direction, and looking straight down nothing is left out', () => {
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8 + .1, s = Math.sin(a), c = Math.cos(a), cam = eye(); cam.lookAt(s, 1.4, c); cam.updateMatrixWorld();
    const at = (r, l) => [s * r + c * l, c * r - s * l], b = street([[...at(20, -20), ...at(20, 20), 15, -Infinity, -s, -c]], cam), [x, z] = at(40, 0), [X, Z] = at(12, 0);
    assert.ok(b.box(x - 2, 0, z - 2, x + 2, 5, z + 2)); assert.ok(!b.box(X - 2, 0, Z - 2, X + 2, 5, Z + 2));
  }
  const down = eye(60); down.lookAt(0, 0, -1); down.updateMatrixWorld();
  const b = street([front()], down); assert.ok(!b.asks({}));
});

test('What is called hidden never shows: looks at random points of random boxes', () => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; let hidden = 0;
  for (let round = 0; round < 40; round++) {
    const rows = Array.from({ length: 12 }, () => { const a = (rnd() - .5) * 1.6, r = 8 + rnd() * 60, x = Math.sin(a) * r, z = -Math.cos(a) * r, t = rnd() * 7, l = 3 + rnd() * 14, dx = Math.cos(t) * l, dz = Math.sin(t) * l; let nx = -dz / l, nz = dx / l; if (-x * nx - z * nz < 0) { nx = -nx; nz = -nz; } return [x, z, x + dx, z + dz, 3 + rnd() * 20, -Infinity, nx, nz]; });
    const b = street(rows);
    for (let i = 0; i < 60; i++) {
      const a = (rnd() - .5) * .5, r = 12 + rnd() * 90, x = Math.sin(a) * r, z = -Math.cos(a) * r, w = .5 + rnd() * 3, h = .5 + rnd() * 6; if (!b.box(x - w, 0, z - w, x + w, h, z + w)) continue; hidden++;
      for (let q = 0; q < 30; q++) {
        const X = x + (rnd() * 2 - 1) * w, Y = rnd() * h, Z = z + (rnd() * 2 - 1) * w, cam = eye(), v = new THREE.Vector3(X, Y, Z).project(cam); if (Math.abs(v.x) > 1) continue;
        const stopped = rows.some(([x0, z0, x1, z1, top]) => { const dx = x1 - x0, dz = z1 - z0, den = X * dz - Z * dx, t = (x0 * dz - z0 * dx) / den, u = (x0 * Z - z0 * X) / den; return t > 0 && t < 1 && u >= -.02 && u <= 1.02 && 1.4 + (Y - 1.4) * t <= top; });
        assert.ok(stopped, `${X}, ${Y}, ${Z}`);
      }
    }
  }
  assert.ok(hidden > 100, `${hidden} hidden`);
});

test('Only the picture leaves things out: a shadow of what is hidden still falls into the street', () => {
  const cam = eye(), mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); mesh.position.set(0, 1, -40); mesh.updateMatrixWorld(); hideStill(mesh);
  const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1, 4), new THREE.MeshBasicMaterial(), 2); cars.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -40)); cars.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, -50)); hideMoving(cars);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial()), g = new THREE.Group().add(halo); for (const _ of hideAll(g));
  assert.ok(!Object.hasOwn(halo, 'intersectsFrustum'));
  behind.stand('test', [front()]);
  const own = frustum(cam), shade = frustum(cam);
  behind.begin(cam);
  assert.ok(!mesh.intersectsFrustum(own)); assert.ok(!cars.intersectsFrustum(own)); assert.equal(behind.skipped, 2);
  assert.ok(mesh.intersectsFrustum(shade)); assert.ok(cars.intersectsFrustum(shade));
  cars.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -10)); assert.ok(cars.intersectsFrustum(own), 'one came round the corner');
  behind.end(); assert.ok(mesh.intersectsFrustum(own));
  behind.on = false; behind.begin(cam); assert.ok(mesh.intersectsFrustum(own)); behind.on = true; behind.end(); behind.drop('test');
});

test('The four sides of a reflection leave out what is hidden from there, the views up and down nothing', () => {
  const cube = new THREE.CubeCamera(.4, 5200, new THREE.WebGLCubeRenderTarget(8)); cube.coordinateSystem = THREE.WebGLCoordinateSystem; cube.updateCoordinateSystem(); cube.position.set(0, 1.4, 0); cube.updateMatrixWorld(true);
  const at = (x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.updateMatrixWorld(); hideStill(m); return m; };
  const low = at(0, 1, -40), tall = at(0, 60, -40), open = at(0, 1, 40); behind.stand('test', [front()]);
  const seen = m => cube.children.filter(c => { const f = frustum(c); behind.begin(c); const yes = m.intersectsFrustum(f); behind.end(); return yes; }).length;
  assert.equal(seen(low), 0); assert.ok(seen(tall) > 0); assert.equal(seen(open), 1);
  const up = cube.children.filter(c => { behind.begin(c); const yes = behind.asks(frustum(c)); behind.end(); return !yes; }); assert.equal(up.length, 2);
  behind.drop('test');
});
