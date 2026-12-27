import { THREE, merge, tint, rod } from './util.js';
import { shell, SKULL as C, SHELL as R } from './measures.js';
/* An open-face helmet, made to measure for the rider's head. Metres from the joint at the base of the skull; ahead is -z. */
function skin(U, V, size, color) {
  const p = [], ix = []; for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) p.push(...shell((i / U * 2 - 1) * Math.PI, Math.max(.002, j / V), size));
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * U + i, b = j * U + (i + 1) % U; if (size === 1) ix.push(a, b, a + U, b, b + U, a + U); else ix.push(a, a + U, b, b, a + U, b + U); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return tint(g, color);
}
export function helmet({ fine = true, color = '#ece4d0', stripe = '#5f8f86' } = {}) {
  const U = fine ? 88 : 26, V = fine ? 20 : 6, parts = [skin(U, V, 1, color), skin(fine ? 44 : 20, V >> 1, .935, '#24211f')];
  const loop = Array.from({ length: fine ? 64 : 24 }, (_, i, l = fine ? 64 : 24) => new THREE.Vector3(...shell((i / l * 2 - 1) * Math.PI, 1, .968)));
  parts.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), fine ? 128 : 26, .0062, fine ? 8 : 4, true), '#1d1c1b'));
  // two bands from the brow over the crown to the neck
  if (fine) for (const s of [-1, 1]) {
    const p = [], ix = [], n = 40; for (let i = 0; i <= n; i++) { const f = i / n * 2 - 1, a = f < 0 ? 0 : Math.PI, [, y, z] = shell(a, Math.max(.002, Math.abs(f)), 1.004); for (const w of [.007, .021]) { const drop = 1 - Math.sqrt(1 - (w / R[0]) ** 2); p.push(s * w, y - drop * (y - C[1]), z - drop * (z - C[2])); } if (i < n) { const b = i * 2; ix.push(...(s > 0 ? [b, b + 1, b + 2, b + 1, b + 3, b + 2] : [b, b + 2, b + 1, b + 1, b + 2, b + 3])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); parts.push(tint(g, stripe));
  }
  if (fine) {
    const strap = new THREE.CatmullRomCurve3([[-.108, .012, -.045], [-.088, -.012, -.062], [-.045, -.034, -.084], [0, -.04, -.09], [.045, -.034, -.084], [.088, -.012, -.062], [.108, .012, -.045]].map(v => new THREE.Vector3(...v)));
    parts.push(tint(new THREE.TubeGeometry(strap, 40, .0052, 6), '#1d1c1b'));
    for (const s of [-1, 1]) { const [x, y, z] = shell(s * 1.62, .8, 1); parts.push(rod([x - s * .003, y, z], [x + s * .004, y, z], .0085, '#b9bcbb', .0075, 18)); }
  }
  return merge(parts);
}
