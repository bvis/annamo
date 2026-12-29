/* What is drawn by hand for Barcelona, by the names the game asks for. A city without any of it starts from src/landmarks/plainScenery.js. */
import { buildBasilica } from './drawings/sagrada.js';
import { buildSantAntoni } from './drawings/santantoni.js';
import { buildMonumental } from './drawings/monumental.js';
import { ICONS } from './drawings/icons.js';
import { skyline as towers } from './drawings/skyline.js';
import { sepulvedaStreet } from './drawings/sepulvedaStreet.js';
import { monkey } from './drawings/petroli.js';
import { collserola } from './drawings/collserola.js';
import { talaia, avio, wheel, coaster } from './drawings/tibidabo.js';
import { torreBaro } from './drawings/torrebaro.js';
import { bare, RIDE_WALLS } from './drawings/ridgePlan.js';
import * as flights from './drawings/steps.js';
import { cascade } from './drawings/cascadaWater.js';
import { marketCover } from './drawings/marketCover.js';
import { mercadillo } from './drawings/mercadillo.js';
import { streetPavilion } from './drawings/streetPavilion.js';
import { SOUTH, gorgSouth } from './drawings/gorgSouthStreet.js';
import { BEACH, beach } from './drawings/sand.js';
import { railway, rolling, run } from './drawings/coastRail.js';
import { RAILS } from './drawings/coastRailPlan.js';
import { ride } from './drawings/teleferic.js';
import { placed } from './drawings/placed.js';
import * as plan from './drawings/placedPlan.js';
import { SAGRADA } from './facts.js';

export { LANDMARKS, SPARE } from './landmarks.js';
/** The cabins over the harbor and the trains by the sea. */
export const moving = (t, gone) => { ride(t, gone); run(t, gone); };
export const steps = flights.steps, taken = (x, z) => flights.taken(x, z) || bare(x, z) || plan.taken(x, z), WALLS = [...flights.WALLS, ...RIDE_WALLS, ...plan.WALLS];
export { covered } from './drawings/ridgePlan.js';
export { plan, setSeafront, seafront, onWall, reef } from './drawings/seafrontPlan.js';
export { buildSeafront, seaside } from './drawings/seafront.js';
export { buildHarbor, buildRiver } from './drawings/river.js';
export { gone } from './drawings/skylinePlan.js';
export { glories as park, inPark, spots } from './drawings/gloriesPark.js';

/** Houses drawn by hand: the map's own outline stays solid, the drawing takes its place. */
export const SPOTS = [
  { x: 91, z: 379.7, build: buildSantAntoni, at: [0, 0] },
  { x: 565 + SAGRADA[0], z: 385 + SAGRADA[1], roof: h => h >= 27 ? 22 : Math.abs(h - 7.8) < .2 ? 17.6 : h, build: buildMonumental, mapped: true }, ...ICONS, talaia, avio, wheel, coaster, torreBaro,
];
export const TEMPLE = { build: buildBasilica, at: SAGRADA };
/** The canopies of Sant Antoni market, and the pavilion where Sepúlveda meets Comte d'Urgell. */
export const small = (t, u) => marketCover(t, u) || streetPavilion(t, u);
/** The water of the Cascada. */
export const falls = cascade;
/** Street furniture in shapes other than the shared ones. */
export const PROPS = {};
export { BUS_BADGES } from './drawings/busBadges.js';
/** Windows and front doors are the photographed ones. */
export const WINDOWS = {}, DOORS = {};
/** Aranya as in src/player/swinger.js. */
export const SWINGER = null;
/** The Llangardaixot wears broken tiles, after the lizard on the steps of Park Güell. */
export const LIZARD = { back: '#ffffff', belly: '#f1e6c8', crest: '#e2852b', eye: '#f2c230', tiles: ['#1c7fae', '#2ba39c', '#2ba39c', '#3f9a55', '#1f5f9a', '#e58d2c', '#f0c743', '#f1ead6'], grout: '#d9d2c0', cells: 26, rough: .32 };
/** Street furniture of single tiles. `stand` gives a group in the city's own metres. */
export function* street(t, stand, season) {
  if (SOUTH.has(t.i + '_' + t.j)) { const g = stand(0); gorgSouth(g, t, (x, z) => t.street(x - t.ox, z - t.oz)); g.updateMatrixWorld(true); yield 1; }
  if (RAILS.has(t.i + '_' + t.j)) { const g = stand(0); railway(g, t, (x, z) => t.street(x - t.ox, z - t.oz)); g.updateMatrixWorld(true); yield 1; }
  if (BEACH.has(t.i + '_' + t.j)) { const g = stand(0); beach(g, t, (x, z) => t.street(x - t.ox, z - t.oz), season === 'summer'); g.updateMatrixWorld(true); yield 1; }
  if (t.i === 14 && t.j === -13) { const g = stand(0); mercadillo(g, (x, z) => t.height(x - t.ox, z - t.oz), t.solid); g.updateMatrixWorld(true); yield 1; }
  if (t.i !== -1 || t.j !== 0) return;
  const g = stand(0); sepulvedaStreet(g, (x, z) => t.height(x - t.ox, z - t.oz)); g.updateMatrixWorld(true); yield 1;
}
/** What can be made out from all over town. */
export function skyline(scene) {
  towers(scene);
  monkey(scene);
  rolling(scene);
  collserola(scene);
  placed(scene);
}
