import { THREE, box, merge } from '../shared/util.js';
import { NEAR } from './courier.js';
/* What the courier mode puts into the street: the parcel behind the rider, and the sign over the door to go to. */
const CARD = '#b98a55', TAPE = '#d9c193', RED = '#d8232a', DARK = '#26282b';
let kit = null;
const material = () => kit ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
/** A parcel with tape around it, standing on y = 0. */
const carton = s => [box(.4 * s, .3 * s, .34 * s, 0, .15 * s, 0, CARD), box(.07 * s, .304 * s, .344 * s, 0, .15 * s, 0, TAPE), box(.15 * s, .005, .1 * s, .1 * s, .3025 * s, .08 * s, '#f4f1ea')];
const solid = g => { const m = new THREE.Mesh(g, material()); m.castShadow = m.receiveShadow = true; return m; };

/** Where it rides, seen from the ground under the rider, z to the back: over the rear wheel, or on the shoulders. In the car it is on the back seat. */
const SEAT = { bike: [0, .755, .6], scooter: [0, .8, .72], foot: [0, 1.08, .27] };
export function makeLoad(root) {
  let load = null; const turn = new THREE.Euler(0, 0, 0, 'YXZ');
  return { update(me, on, first) {
    const at = on && !first && SEAT[me.travel]; if (load) load.visible = !!at; if (!at) return;
    if (!load) { load = new THREE.Group(); root.add(load); load.box = solid(merge(carton(1))); load.rack = solid(merge([box(.3, .03, .4, 0, -.015, 0, DARK)])); load.pack = solid(merge([box(.4, .42, .27, 0, .21, 0, RED), box(.36, .03, .23, 0, .43, 0, DARK), box(.24, .1, .005, 0, .27, .137, '#f4f1ea')])); load.add(load.box, load.rack, load.pack); }
    const foot = me.travel === 'foot'; load.box.visible = load.rack.visible = !foot; load.pack.visible = foot;
    load.position.set(...at).applyEuler(turn.set(foot ? 0 : (me.tilt ?? 0) + (me.pitch ?? 0), -me.yaw - (me.travel === 'scooter' ? me.slip ?? 0 : 0), foot ? 0 : -me.lean)).add(me); load.rotation.copy(turn);
    if (foot) load.position.y += Math.sin((me.stride ?? 0) * 4 * Math.PI) * Math.min(.03, Math.abs(me.v) * .01);
  } };
}

/** The door to go to: a ring on the ground, a pale column to be seen down the street, and a parcel turning in it. */
export function makeDoor(scene) {
  let g = null; const glow = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
  function make() {
    g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 48).rotateX(-Math.PI / 2), glow({ color: '#ffd23f', opacity: .95 }));
    const tall = 16, tube = new THREE.CylinderGeometry(1.5, 1.5, tall, 32, 8, true).translate(0, tall / 2, 0), p = tube.attributes.position, c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) c.set([1, .82, .25, .5 * (1 - p.getY(i) / tall) ** 1.6], i * 4);
    tube.setAttribute('color', new THREE.BufferAttribute(c, 4)); const beam = new THREE.Mesh(tube, glow({ vertexColors: true }));
    ring.position.y = .06; g.box = solid(merge(carton(2.2))); g.ring = ring; g.add(ring, beam, g.box); scene.add(g);
  }
  return { get group() { return g; }, update(door, ground, me, T) {
    const on = door && Math.hypot(door.x - me.x, door.z - me.z) < 600; if (!on) { if (g) g.visible = false; return; }
    if (!g) make(); g.visible = true; g.position.set(door.x, ground(door.x, door.z), door.z); g.box.position.y = 2.1 + Math.sin(T * 1.7) * .12; g.box.rotation.y = T * .9;
    const near = Math.hypot(door.x - me.x, door.z - me.z) < NEAR; g.ring.scale.setScalar(near ? 1.15 + Math.sin(T * 6) * .08 : 1);
  } };
}
