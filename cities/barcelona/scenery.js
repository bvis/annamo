/* What is drawn by hand for Barcelona, by the names the game asks for. A city without any of it starts from src/plainScenery.js. */
import { buildBasilica } from '../../src/sagrada.js';
import { buildSantAntoni } from '../../src/santantoni.js';
import { buildMonumental } from '../../src/monumental.js';
import { ICONS } from '../../src/icons.js';
import { skyline as towers } from '../../src/landmarks/skyline.js';
import { sepulvedaStreet } from '../../src/landmarks/sepulvedaStreet.js';
import { collserola } from '../../src/landmarks/collserola.js';
import { talaia, avio, wheel, coaster } from '../../src/landmarks/tibidabo.js';
import { torreBaro } from '../../src/landmarks/torrebaro.js';
import { bare, RIDE_WALLS } from '../../src/landmarks/ridgePlan.js';
import * as flights from '../../src/landmarks/steps.js';
import { SAGRADA } from './facts.js';

export { LANDMARKS, SPARE } from './landmarks.js';
export { ride as moving } from '../../src/landmarks/teleferic.js';
export const steps = flights.steps, taken = (x, z) => flights.taken(x, z) || bare(x, z), WALLS = [...flights.WALLS, ...RIDE_WALLS];
export { covered } from '../../src/landmarks/ridgePlan.js';
export { plan, setSeafront, seafront, onWall, reef } from '../../src/landmarks/seafrontPlan.js';
export { buildSeafront, seaside } from '../../src/landmarks/seafront.js';
export { gone } from '../../src/landmarks/skylinePlan.js';
export { glories as park, inPark, spots } from '../../src/landmarks/gloriesPark.js';

/** Houses drawn by hand: the map's own outline stays solid, the drawing takes its place. */
export const SPOTS = [
  { x: 91, z: 379.7, build: buildSantAntoni, at: [0, 0] },
  { x: 565 + SAGRADA[0], z: 385 + SAGRADA[1], roof: h => h >= 27 ? 22 : Math.abs(h - 7.8) < .2 ? 17.6 : h, build: buildMonumental, mapped: true }, ...ICONS, talaia, avio, wheel, coaster, torreBaro,
];
export const TEMPLE = { build: buildBasilica, at: SAGRADA };
/** Street furniture in shapes other than the shared ones. */
export const PROPS = {};
/** Aranya as in src/swinger.js. */
export const SWINGER = null;
/** Street furniture of single tiles. `stand` gives a group in the city's own metres. */
export function* street(t, stand) {
  if (t.i !== -1 || t.j !== 0) return;
  const g = stand(0); sepulvedaStreet(g, (x, z) => t.height(x - t.ox, z - t.oz)); g.updateMatrixWorld(true); yield 1;
}
/** What can be made out from all over town. */
export function skyline(scene) {
  towers(scene);
  collserola(scene);
}
