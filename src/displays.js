import {cityHour,moment,inhabited} from './business.js';
import { THREE } from './util.js';
import { roomSheet } from './interiors.js';

// The pictures behind every shop window: the rooms, the same rooms without what
// stands in front, and how near each point is (see shopRooms.js, tools/shop_rooms.py).
// Homes and offices have a sheet of their own (see homeRooms.js, tools/home_rooms.py).
let occupants, sheets = null, homes = null;
const load = new THREE.TextureLoader(), get = n => load.loadAsync('./' + n + '.webp');
const measure = t => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
export const loadDisplays = (native=false) => Promise.all([loadShops(native), loadHomes(native), get('roomPeople').then(t=>{
  t.colorSpace=THREE.SRGBColorSpace; occupants=t;
}).catch(()=>{})]);
async function loadShops(native) {
  try {
    const [rooms, behind, depth] = await Promise.all(['shopRooms', 'shopBehind', 'shopDepth'].map(get));
    for (const t of [rooms, behind]) t.colorSpace = THREE.SRGBColorSpace;
    measure(depth).format = native ? THREE.RGBAFormat : THREE.RGFormat;
    sheets = [rooms, behind, depth];
  } catch { sheets = null; } // the drawn rooms of interiors.js stand in
}
async function loadHomes(native) {
  try {
    const [rooms, depth] = await Promise.all(['homeRooms', 'homeDepth'].map(get));
    rooms.colorSpace = THREE.SRGBColorSpace; measure(depth).format = native ? THREE.RGBAFormat : THREE.RGFormat;
    homes = [rooms, depth];
  } catch { homes = null; }
}
/** Whether photographs stand behind the windows upstairs. Without those of the shops the drawn rooms are needed anyway. */
export const hasHomes = () => !!(sheets && homes);
function daily(shader){
  Object.assign(shader.uniforms,{uCityHour:cityHour,uMoment:moment,uPeople:{value:occupants??null},uBusy:occupants?inhabited:{value:0}});
}
export const showHomes = shader => { daily(shader); if (hasHomes()) ['uHomes', 'uHomesDepth'].forEach((n, i) => { shader.uniforms[n] = { value: homes[i] }; }); else shader.uniforms.uRooms = { value: roomSheet() }; };
export const hasDisplays = () => !!sheets;
export const showRooms = shader => { daily(shader); ['uDisplay', 'uDisplayBehind', 'uDisplayDepth'].forEach((n, i) => { shader.uniforms[n] = { value: sheets?.[i] ?? roomSheet() }; }); };
