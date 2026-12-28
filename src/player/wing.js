import { THREE, ball, box, merge, rod, tint } from '../shared/propGeometry.js';

const alloy = '#becbd0', ink = '#182835', orange = '#ff5320', sun = '#ffc132', ivory = '#fff6db';
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68, side: THREE.DoubleSide });

function mesh(parts) {
  const shape = new THREE.Mesh(merge(parts), material);
  shape.castShadow = shape.receiveShadow = true;
  return shape;
}

// A swept, cambered sail with stitched colour panels, battens and flying wires.
// The pilot looks down local -Z. Positive bank lowers the right wing.
export function makeWing() {
  const root = new THREE.Group(), rig = [], sail = [], pilot = [];
  const keel = [0, 2.06, -.06], nose = [0, 2.15, -2.05], tail = [0, 1.89, 1.64];
  rig.push(rod(nose, tail, .036, alloy), rod([-.74,.62,-.52], [.74,.62,-.52], .027, ink));
  for (const sign of [-1, 1]) {
    const tip = [sign * 5, 1.96, 1.02], bar = [sign * .74,.62,-.52];
    rig.push(rod(nose, tip, .043, alloy), rod(keel, bar, .026, alloy),
      rod(bar, tip, .007, ink), rod(bar, nose, .006, ink), rod(tail, bar, .006, ink));
    for (let i = 0; i < 16; i++) {
      const strip = (u, t) => [
        sign * 5 * u,
        2.15 - .19 * u - .26 * t + .28 * Math.sin(Math.PI * t) * (1 - .6 * u),
        -2.05 + 3.07 * u + t * (3.44 - 2.58 * u)
      ];
      const a = i / 16, b = (i + 1) / 16;
      for (let k = 0; k < 8; k++) {
        const c = k / 8, d = (k + 1) / 8;
        const vertices = [strip(a,c),strip(b,c),strip(b,d),strip(a,c),strip(b,d),strip(a,d)];
        const panel = new THREE.BufferGeometry();
        panel.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
        panel.computeVertexNormals();
        const color = k === 0 || i >= 14 ? orange : k === 7 || i === 12 ? ink : i < 3 || i > 8 ? sun : ivory;
        sail.push(tint(panel, color));
        if (i % 2 === 0) rig.push(rod(strip(a,c), strip(a,d), .009, '#bdb599', .009, 4));
      }
    }
    const shoulder = [sign * .19, 1.07, -.27], elbow = [sign * .35, .9, -.12], hand = [sign * .39,.62,-.52];
    pilot.push(rod(shoulder, elbow, .083, orange), rod(elbow, hand, .068, ink),
      ball(.072, ...hand, ink), rod([sign*.12,1,.14],[sign*.085,.81,.97],.115,ink,.075),
      rod([0,2.06,0],[sign*.16,1.14,.02],.021,ink));
  }
  pilot.push(ball(.23,0,1.04,-.04,ink,1,.91,2.1), ball(.19,0,1.08,-.28,orange,1.2,1,1.34),
    ball(.16,0,1.23,-.56,ivory,1,1,1.1), ball(.13,0,1.21,-.63,ink,1.1,.69,1),
    rod([0,.98,.15],[0,.8,1.2],.205,'#234158',.068));
  const fabric = mesh(sail), harness = mesh(pilot);
  fabric.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const position = fabric.geometry.attributes.position, rest = position.array.slice();
  root.add(fabric, mesh(rig), harness);
  root.pose = (p, dt) => {
    harness.visible = !!p.flight;
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(p.pitch, -p.yaw, -p.lean, 'YXZ');
    root.time = (root.time ?? 0) + dt;
    for (let i = 1; i < rest.length; i += 3) {
      const x = rest[i-1], z = rest[i+1];
      if (z > 1) position.array[i] = rest[i] + .017 * (z - 1) * Math.sin(8*x + 15*root.time);
    }
    position.needsUpdate = true;
  };
  return root;
}

/** A thin terrace caps the building, including the two with curved roofs. */
export function addTerrace(scene, roof) {
  const r = roof.radius;
  const parts = [tint(new THREE.CylinderGeometry(r,r-.25,.55,64).translate(0,-.275,0), '#677783')];
  for (const radius of [r-.65, 2.1]) {
    parts.push(tint(new THREE.RingGeometry(radius-.15,radius,64).rotateX(-Math.PI/2).translate(0,.018,0), ivory));
  }
  for (let i = 0; i < 32; i++) {
    parts.push(box(.14,.02,.4,0,.012,r-1,i%4 ? ivory : sun).rotateY(i*Math.PI/16));
  }
  for (const side of [-1,1]) {
    parts.push(rod([0,.04,-4.1],[side*1.35,.04,-2.8],.12,sun,.12,4));
  }
  const deck = mesh(parts);
  deck.position.set(roof.x,roof.y,roof.z);
  deck.rotation.y = -roof.yaw;
  scene.add(deck);
}
