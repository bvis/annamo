import { THREE, hash } from '../shared/util.js';
import { Kit } from './light.js';
import { ESC, PIT } from './plan.js';
import { boreOf, tubeOf } from './ends.js';
import { Board } from './signs.js';
import { basic } from './surfaces.js';
import { arch } from './tracks.js';
/* What of a station moves or changes while one is there: tunnel, boards with the next trains, gates, escalators, and who waits. */
const D = [1, -1], PI = Math.PI;
/** Ten metres of tunnel, laid again and again beside whoever rides through. `cap` closes the tunnels while nobody does. */
export function tunnels(group, p, cap) {
  const B = boreOf(p), lamp = { along: 'x', a: 3.5, b: 6.5, y: 2.2, power: 2.2 }, T = new Kit().under([{ ...lamp, c: B - .9 }, { ...lamp, c: .9 - B }], .16), bore = basic(null), bulb = basic(null);
  T.sweep(bore, tubeOf(p), 0, 10, { to: [0, 0], color: '#8a8274', step: 1 }); T.sheet(bore, [0, -PIT - .2, -B], [10, 0, 0], [0, 0, 2 * B], { to: [0, 9, 0], color: '#2a2622' });
  for (const s of D) { T.block(bulb, 4.7, 2.2, s * (B - .06) - .04, 5.3, 2.32, s * (B - .06) + .04, { glow: 2.2, step: 9 }); for (const y of [1.05, 1.2, 1.35]) T.block(bore, 0, y, s * (B - .05) - .03, 10, y + .05, s * (B - .05) + .03, { color: '#3d3a36', step: 2 }); }
  const pieces = T.meshes().map(m => { const i = new THREE.InstancedMesh(m.geometry, m.material, 40); i.count = 0; i.frustumCulled = false; group.add(i); return i; }), spot = new THREE.Matrix4(), e = p.half + 44;
  /** x: where somebody rides, or null when nobody does. Fills the dark beyond this station with tunnel. */
  return function dig(x) {
    cap.visible = x === null; let n = 0;
    if (x !== null) for (let k = Math.floor(x / 10) - 14; k < x / 10 + 14; k++) {
      const at = k * 10; if (at + 10 > -e && at < e) continue;
      for (const t of pieces) t.setMatrixAt(n, spot.makeTranslation(at, 0, 0)); n++;
    }
    for (const t of pieces) { t.count = n; t.instanceMatrix.needsUpdate = true; }
  };
}
/** The displays over the platforms and in the halls, one for each direction. */
export function hangBoards({ group, p, spec, V, W }) {
  const { line, half, wall, far, top } = p, boards = [0, 1].map(i => new Board(line.ways[i].stops.at(-1)[0], line)), shown = boards.map(b => { const m = new THREE.MeshBasicMaterial({ map: b.map }); m.color.setScalar(1.25); return m; });
  const plate = new THREE.PlaneGeometry(1.5, .44), body = new THREE.BoxGeometry(.1, .52, 1.6), black = new THREE.MeshBasicMaterial({ color: '#0d0f0e' }), rod = new THREE.BoxGeometry(.03, 1, .03);
  /** `up` is the height of what it hangs from. */
  const hang = (i, x, y, z, up) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.add(new THREE.Mesh(body, black));
    for (const s of D) {
      const f = new THREE.Mesh(plate, shown[i]); f.position.x = s * .055; f.rotation.y = s * PI / 2; g.add(f);
      if (up > y + .3) { const r = new THREE.Mesh(rod, black); r.scale.y = up - y - .26; r.position.set(0, (up - y + .26) / 2, s * .6); g.add(r); }
    }
    group.add(g);
  };
  // beyond the beam with the tubes, so that nothing of them is hidden behind it
  const { y = 3.08, off = 2.72 } = spec.board ?? {}, roof = arch(V, W, wall - (spec.board?.off ?? 2.0)) - .06;
  D.forEach((d, i) => { for (const x of spec.boards ?? [-half * .5, half * .18, half * .8]) hang(i, x, y, d * (wall - off), roof); });
  for (const e of D) D.forEach((d, i) => hang(i, e * (far + .11), top + 2.1, d * .95, 0));
  return boards;
}
/** The arms of the turnstiles and the bars of the swinging gates. */
export function hangGates(group, { blocks, top }) {
  const bars = basic(null), axis = new THREE.Vector3(0, -1, 1).normalize(), arm = turnstile(bars, axis), wing = swingGate(bars), gates = [];
  for (const e of D) {
    const l = blocks.filter(b => b.gate === e);
    for (let i = 0; i + 1 < l.length; i++) {
      const wide = i >= l.length / 2, x = (l[i].x0 + l[i].x1) / 2, m = new THREE.Mesh(wide ? wing : arm, bars); group.add(m);
      if (wide) m.position.set(x + e * .72, top, (l[i].z0 + l[i].z1) / 2 + .07); else m.position.set(x, top + .84, l[i].z1 + .03);
      gates.push({ x, z: (l[i].z1 + l[i + 1].z0) / 2, open: 0, turn(k) { if (wide) m.rotation.y = -e * 1.45 * k; else m.setRotationFromAxisAngle(axis, k * 2 * PI / 3); } });
    }
  }
  return gates;
}
function turnstile(bars, axis) {
  const K = new Kit().under([], 1); for (let i = 0; i < 3; i++) { const q = new THREE.Vector3(0, 0, .5).applyAxisAngle(axis, i * 2 * PI / 3); K.tube(bars, [[0, 0, 0], q.toArray()], .019, { sides: 8, color: '#9da3a6' }); }
  return K.drum(bars, [0, 0, 0], .05, .1, 'z', { sides: 12, color: '#5e6467' }).meshes()[0].geometry;
}
function swingGate(bars) {
  const K = new Kit().under([], 1).tube(bars, [[0, .3, 0], [0, .95, 0], [0, .95, .74], [0, .92, .83], [0, .86, .85], [0, .76, .8], [0, .42, .14], [0, .36, 0]], .019, { sides: 8, color: '#9da3a6' });
  for (const y of [.36, .86]) K.drum(bars, [0, y, 0], .032, .09, 'y', { sides: 10, color: '#6f7578' });
  return K.meshes()[0].geometry;
}
/** Moves the steps of the escalators to where they are `t` seconds on. */
export const roller = belts => t => { for (const { go, w, h } of belts) { const k = t * ESC.speed / Math.abs(w) % 1; go.position.set(w * k, h * k, 0); } };
/** Who waits here, some on the benches. */
export function waiting({ p: { things, half, edge, wall }, spec, style }) {
  const people = [], facing = d => d > 0 ? 0 : PI;
  for (const { kind, x, d } of things) if (kind === 'bench' && !spec.lean) for (let i = 0; i < 3; i++) if (hash(x * 10, d, i) < .3) people.push({ x: x - .65 + i * .65, z: d * (wall - .46 - (style?.seat ?? 0)), yaw: facing(d), sits: true, seed: hash(x * 10, i, 77 + d) });
  for (let i = 0; i < 26; i++) {
    const d = i & 1 ? 1 : -1, x = -half * .9 + half * 1.8 * hash(i, 91); if (people.some(q => !q.sits && q.z * d > 0 && Math.abs(q.x - x) < 1)) continue;
    people.push({ x, z: d * (edge + 1 + 1.3 * hash(i, 92)), yaw: facing(d) + (hash(i, 93) - .5) * 1.6, seed: hash(i, 94), reads: hash(i, 95) < .5 });
  }
  return people;
}
