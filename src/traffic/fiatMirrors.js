import { THREE, merge, tint, rod } from '../shared/util.js';
import { MIRROR } from '../shared/measures.js';
/* The model of the Fiat is drawn without mirrors. The real car has small round ones, chromed, on a thin stalk. */
export function roundMirrors(geo, { dress, join }, fine = true) {
  const g = geo.clone(), n = fine ? 32 : 12; const chrome = [], glass = [];
  for (const s of [-1, 1]) {
    const [x, y, z] = MIRROR.at, put = q => q.rotateY(-s * MIRROR.turn).translate(s * x, y, z), r = MIRROR.r;
    chrome.push(put(tint(new THREE.SphereGeometry(r + .003, n, fine ? 10 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, .5), '#dfe2e1')), put(tint(new THREE.TorusGeometry(r, .0042, fine ? 8 : 4, n), '#dfe2e1')));
    chrome.push(rod([s * .556, .852, z - .006], [s * .574, .862, z - .006], .011, '#dfe2e1', .0085, fine ? 14 : 5), rod([s * .568, .859, z - .006], [s * .622, .884, z - .01], .0058, '#dfe2e1', .0052, fine ? 10 : 5), rod([s * .62, .883, z - .01], [s * x, y - .025, z - .016], .0052, '#dfe2e1', .0048, fine ? 10 : 5));
    glass.push(put(tint(new THREE.CircleGeometry(r, n).translate(0, 0, .001), '#eef2f3')));
  }
  return join([g, dress(merge(chrome), { metal: 1, rough: .14 }), dress(merge(glass), { metal: 1, rough: .03 })]);
}
