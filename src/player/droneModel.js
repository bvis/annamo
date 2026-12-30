import { THREE } from '../shared/util.js';
/* A small folding camera drone of the under-250-gram kind, after the DJI Mini 2 and without its marks: a pale grey shell
   with a pointed brow,
   front arms from the shoulders with legs under their motors, rear arms from low on the tail, and a camera on a gimbal under
   the nose. Measured in metres of the real one, then drawn BIG times as large so that it can be seen. It looks to -z. */

const BIG = 3.4;
const paint = (color, roughness = .5, metalness = .1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** A closed skin over rounded cross-sections along z: [z, half width, top, bottom]. `boxy` 2 is an ellipse, more is squarer. */
function loft(sections, boxy = 3.4, around = 28) {
  const points = [], faces = [], bend = v => Math.sign(v) * Math.abs(v) ** (2 / boxy);
  const rows = [sections[0], ...sections, sections.at(-1)];
  rows.forEach(([z, wide, top, bottom], i) => {
    const end = i === 0 || i === rows.length - 1, mid = (top + bottom) / 2, high = (top - bottom) / 2;
    for (let k = 0; k < around; k++) {
      const a = k / around * Math.PI * 2;
      points.push(end ? 0 : wide * bend(Math.cos(a)), mid + (end ? 0 : high * bend(Math.sin(a))), z);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < around; k++) {
    const a = i * around + k, b = i * around + (k + 1) % around;
    faces.push(a, b, a + around, b, b + around, a + around);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

/** A rounded bar from `a` to `b`, `wide` by `high` at its start and tapering to `end` of that. */
function bar(a, b, wide, high, end = .8) {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), long = way.length();
  const cut = (z, k) => [z, wide / 2 * k, high / 2 * k, -high / 2 * k];
  const g = loft([cut(0, .9), cut(long * .08, 1), cut(long * .92, end), cut(long, end * .9)], 3, 14);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way.normalize()));
  return g.translate(from.x, from.y, from.z);
}

/** One blade of a propeller between `from` and `to` along x, twisted: steep at the root and flat at the tip. */
function blade(from, to) {
  const root = .004, tip = .062, wide = x => .0062 * Math.sin(Math.PI * Math.min(.97, .12 + .85 * (x - root) / (tip - root))) ** .6;
  const s = new THREE.Shape(), at = i => Math.max(root, from) + (to - Math.max(root, from)) * i / 8;
  s.moveTo(at(0), -wide(at(0)) * 1.15);
  for (let i = 1; i <= 8; i++) s.lineTo(at(i), -wide(at(i)) * 1.15);
  for (let i = 8; i >= 0; i--) s.lineTo(at(i), wide(at(i)) * .7);
  const g = new THREE.ExtrudeGeometry(s, { depth: .0009, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = .36 - .26 * Math.min(1, x / tip);
    p.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
}

export function makeDroneModel() {
  const root = new THREE.Group(), body = new THREE.Group(), props = [];
  root.add(body);
  const shell = paint(0xd6d8da, .5, .08), trim = paint(0x9a9fa4, .5, .25), dark = paint(0x25282c, .55),
    black = paint(0x0b0c0e, .35, .2), metal = paint(0xc9ccd0, .28, .85), copper = paint(0x8a5a36, .4, .7);
  const glass = paint(0x0b1622, .05, .9);
  const wing = new THREE.MeshStandardMaterial({ color: 0x2e3135, roughness: .45, transparent: true, opacity: .9, side: THREE.DoubleSide });
  const tipped = new THREE.MeshStandardMaterial({ color: 0xe8a030, roughness: .5, side: THREE.DoubleSide });
  const faint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const blur = faint(0x3a3f45, .1), tips = faint(0xe8a030, .14);
  const lamp = color => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 2.5 });
  const green = lamp(0x24ff6a), red = lamp(0xff2a1f);
  function add(geometry, material, x = 0, y = 0, z = 0, parent = body) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = !material.transparent;
    parent.add(m);
    return m;
  }
  const box = (w, h, d, material, x, y, z) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z);
  const disc = (r, h, material, x, y, z, r2 = r) => add(new THREE.CylinderGeometry(r, r2, h, 20), material, x, y, z);

  // The shell: a broad flat back that overhangs, a brow that comes to a point over the camera, and a grey belly.
  add(loft([[-.076, .006, .012, .006], [-.069, .022, .019, -.001], [-.056, .034, .024, -.006], [-.03, .037, .026, -.008],
    [.035, .035, .025, -.008], [.06, .031, .022, -.007], [.072, .024, .017, -.005]], 5), shell);
  add(loft([[-.064, .018, .001, -.012], [-.048, .028, -.003, -.017], [.045, .028, -.003, -.017], [.066, .020, -.002, -.012]], 4), trim);
  for (const side of [-1, 1]) box(.02, .0035, .003, black, side * .02, .006, -.0665).rotation.y = side * .6; // the slits in the brow
  // the battery's lid on the back, its button and four charge lights
  add(loft([[-.012, .018, .0266, .022], [-.006, .022, .0272, .022], [.05, .021, .0252, .019], [.058, .017, .023, .017]], 5), shell);
  box(.044, .0007, .0012, dark, 0, .0268, -.0125);
  disc(.0042, .0016, trim, 0, .0266, .034);
  for (let i = 0; i < 4; i++) box(.0028, .001, .0028, black, -.0075 + i * .005, .0265, .044);
  // vents along the flanks, the port and the light at the tail, and the two eyes underneath
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) box(.001, .006, .0028, dark, side * .0368, .006, .006 + i * .006);
  box(.018, .006, .002, black, 0, .006, .0722);
  box(.012, .0022, .0015, lamp(0x6dffb0), 0, .0005, .0722);
  for (const z of [-.006, .022]) disc(.0055, .002, black, 0, -.0174, z);

  // The arms and their motors. The front pair sits high and stands on legs; the rear pair comes from low down.
  for (const side of [-1, 1]) for (const front of [true, false]) {
    const hinge = front ? [side * .034, .012, -.036] : [side * .032, -.004, .042];
    const motor = front ? [side * .088, .015, -.068] : [side * .084, -.001, .072];
    add(bar(hinge, motor, front ? .019 : .017, front ? .009 : .0085, .7), shell);
    disc(.0062, front ? .012 : .010, trim, hinge[0], hinge[1], hinge[2]);
    const [x, y, z] = motor;
    disc(.0098, .008, shell, x, y, z, .0085); // the arm's end
    disc(.0088, .002, copper, x, y + .005, z); // the windings seen under the bell
    disc(.0092, .0075, dark, x, y + .0095, z);
    disc(.0045, .0022, copper, x, y + .0143, z);
    if (front) { // the legs: flat white fins that splay a little
      add(bar([x, y - .002, z], [x + side * .004, -.033, z + .002], .016, .016, .45), shell);
      box(.007, .004, .008, dark, x + side * .004, -.033, z + .002);
    } else box(.007, .004, .010, dark, x, y - .0055, z);
    add(new THREE.SphereGeometry(.0026, 10, 8), front ? green : red, x, y - .001, z + (front ? -.0095 : .0095));

    const prop = new THREE.Group();
    prop.position.set(x, y + .0162, z);
    body.add(prop);
    const one = blade(0, .053), end = blade(.053, .062);
    for (const turn of [0, Math.PI]) {
      add(one, wing, 0, 0, 0, prop).rotation.y = turn;
      add(end, tipped, 0, 0, 0, prop).rotation.y = turn;
    }
    add(new THREE.CylinderGeometry(.0042, .0046, .003, 14), metal, 0, 0, 0, prop);
    add(new THREE.CircleGeometry(.061, 40).rotateX(-Math.PI / 2), blur, 0, 0, 0, prop);
    add(new THREE.RingGeometry(.058, .061, 40).rotateX(-Math.PI / 2), tips, 0, .0002, 0, prop);
    const way = side * (front ? 1 : -1);
    if (way < 0) prop.scale.z = -1; // its blades lean the other way
    props.push([prop, way, front ? side * .7 : -side * .7]);
  }

  // The camera under the nose: a yoke round its right side, the rounded head and a lens in a metal ring.
  disc(.006, .004, dark, 0, -.0115, -.058);
  box(.026, .0035, .007, dark, .009, -.0125, -.0615);
  box(.0035, .019, .007, dark, .0207, -.021, -.0655);
  disc(.006, .004, trim, .0192, -.022, -.068).rotation.z = Math.PI / 2;
  add(loft([[-.081, .015, -.0115, -.0315], [-.078, .017, -.0105, -.0325], [-.064, .017, -.0105, -.0325], [-.06, .014, -.013, -.030]], 4.5), dark);
  add(new THREE.CylinderGeometry(.0078, .0082, .004, 24).rotateX(Math.PI / 2), black, 0, -.0215, -.0825);
  add(new THREE.TorusGeometry(.0068, .0011, 8, 28), metal, 0, -.0215, -.0846);
  add(new THREE.SphereGeometry(.0058, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, .45), glass, 0, -.0215, -.0844);

  body.scale.setScalar(BIG);
  root.rotation.order = 'YXZ';
  let turned = 0, time = 0;
  return {
    root,
    pose(me, dt) {
      time += dt;
      turned += dt * 47;
      for (const [prop, way, start] of props) prop.rotation.y = start + turned * way;
      root.position.set(me.x, me.y, me.z);
      root.rotation.set(-me.pitch, -me.yaw, -me.lean);
      // It never hangs quite still.
      body.position.y = me.h > .2 ? Math.sin(time * 2.3) * .012 : 0;
    }
  };
}
