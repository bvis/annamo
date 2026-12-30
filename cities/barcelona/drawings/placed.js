import { THREE, merge, tint } from '../../../src/shared/util.js';
import { Monument } from '../../../src/landmarks/models.js';
import { H } from '../../../src/shared/land.js';
import { PLACES } from './placedPlan.js';
import * as plan from './placedPlan.js';

/** These stand over the harbour, at the height of the quay rather than of the bed below. */
const QUAY = 2.45, LEVEL = { rambla_de_mar: QUAY, maremagnum: QUAY };
/** Piles under the wooden walk, from the deck down into the water. */
const PILES = [[1534, 696], [1534, 707], [1545, 685], [1545, 696], [1545, 707], [1556, 674], [1556, 696], [1567, 707], [1578, 707], [1589, 718], [1589, 729], [1589, 740], [1600, 718], [1600, 729], [1600, 740], [1611, 729], [1611, 740], [1611, 751], [1622, 751], [1633, 751], [1644, 762], [1655, 762], [1655, 773], [1677, 784], [1688, 784], [1699, 795], [1710, 795], [1710, 806], [1721, 806], [1732, 806], [1732, 817], [1743, 817], [1754, 817], [1765, 828], [1776, 828], [1776, 839], [1787, 839], [1787, 850], [1798, 839], [1798, 850], [1798, 861], [1809, 861]];
function piles(scene) {
  const m = new THREE.Mesh(merge(PILES.map(([x, z]) => tint(new THREE.CylinderGeometry(.35, .35, QUAY + 4, 8).translate(x, (QUAY - 4) / 2 - .3, z), '#6f6a61'))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
  m.userData.loose = true; scene.add(m);
}
/** Each stands on the ground at its own middle. The fine shape is fetched when one comes near. */
export function placed(scene) {
  for (const [name, [x, z, reach]] of Object.entries(PLACES)) {
    const o = new Monument(name, reach, x, LEVEL[name] ?? H(x, z), z);
    o.userData.loose = true; scene.add(o); o.updateMatrixWorld(true);
  }
  piles(scene);
}
export const PIECE = { skyline: placed, walls: plan.WALLS, taken: plan.taken };
