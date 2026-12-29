import { THREE } from '../shared/util.js';
/* A small folding camera drone, half as big again as a real one so that it can be seen. It looks to -z. */

const flat = (color, roughness = .5, metalness = .1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

export function makeDroneModel() {
  const root = new THREE.Group(), body = new THREE.Group(), props = [];
  root.add(body);
  const shell = flat(0x8d949b, .42, .35), dark = flat(0x1c1f23, .6), glass = flat(0x0a1016, .08, .8);
  const blade = new THREE.MeshStandardMaterial({ color: 0x15171a, transparent: true, opacity: .75 });
  const blur = new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  const lamp = color => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 2.5 });
  const front = lamp(0x24ff6a), rear = lamp(0xff2a1f);
  function add(geometry, material, x, y, z, parent = body) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = !material.transparent;
    parent.add(m);
    return m;
  }
  add(new THREE.CapsuleGeometry(.075, .19, 4, 10).rotateX(Math.PI / 2), shell, 0, 0, 0).scale.set(1.15, .72, 1);
  add(new THREE.BoxGeometry(.11, .03, .16), dark, 0, .052, .03); // the battery
  add(new THREE.SphereGeometry(.042, 12, 9), dark, 0, -.045, -.17); // the camera on its gimbal
  add(new THREE.CylinderGeometry(.022, .022, .024, 12).rotateX(Math.PI / 2), glass, 0, -.045, -.212);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = sx * .245, z = sz * .22;
    const arm = add(new THREE.BoxGeometry(.035, .022, .28), shell, sx * .15, .005, sz * .135);
    arm.rotation.y = Math.atan2(sx * .19, sz * .17);
    add(new THREE.CylinderGeometry(.03, .034, .06, 10), dark, x, .022, z);
    add(new THREE.BoxGeometry(.02, .09, .02), dark, x, -.045, z); // a leg
    add(new THREE.SphereGeometry(.014, 8, 6), sz < 0 ? front : rear, x, -.005, z + sz * .032);
    const prop = new THREE.Group();
    prop.position.set(x, .062, z);
    body.add(prop);
    add(new THREE.BoxGeometry(.25, .004, .024), blade, 0, 0, 0, prop);
    add(new THREE.CircleGeometry(.128, 20).rotateX(-Math.PI / 2), blur, 0, 0, 0, prop);
    props.push([prop, sx * sz]);
  }
  root.scale.setScalar(1.5);
  root.rotation.order = 'YXZ';
  let turned = 0, time = 0;
  return {
    root,
    pose(me, dt) {
      time += dt;
      turned += dt * 47;
      for (const [prop, way] of props) prop.rotation.y = turned * way;
      root.position.set(me.x, me.y, me.z);
      root.rotation.set(-me.pitch, -me.yaw, -me.lean);
      // It never hangs quite still.
      body.position.y = me.h > .2 ? Math.sin(time * 2.3) * .012 : 0;
    }
  };
}
