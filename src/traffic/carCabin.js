import { noSnow } from '../shared/snowCover.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, canvas, merge, tint, rod, box } from '../shared/util.js';
import { carPaint, GLASS } from './fleet.js';
import { mirrors } from '../player/cockpit.js';
import { carGearRpm } from '../player/travel.js';
import { MIRROR } from '../shared/measures.js';
/* The inside of the little Fiat. Its own body, without the panes, makes the pillars, the roof and the hood; the rest is a few plain shapes.
   Metres from the middle of the car on the ground; ahead is -z, the driver sits on the left. */
export const EYE = [-.3, 1.13, .12];
const WHEEL = [-.3, .865, -.27], DIAL = [-.3, .915, -.5], TURNS = 5.2;

/** The body as an index without the faces of its windows. */
export function openWindows(geo) {
  const mt = geo.attributes.mt, ix = geo.index.array, keep = [], pane = Math.round(GLASS * 255);
  const glass = i => { const [p, r, m, l] = [mt.array[i * 4], mt.array[i * 4 + 1], mt.array[i * 4 + 2], mt.array[i * 4 + 3]]; return Math.abs(r - pane) <= 1 && p + m + l < 6; };
  for (let i = 0; i < ix.length; i += 3) if (!(glass(ix[i]) && glass(ix[i + 1]) && glass(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (!['axle', 'spin', 'lock'].includes(k)) g.setAttribute(k, geo.attributes[k]);
  g.setIndex(keep); return g;
}
const soft = (w, h, d, r, x, y, z, color, tilt = 0) => tint(new RoundedBoxGeometry(w, h, d, 3, r).rotateX(tilt).translate(x, y, z), color);

export function carCabin(body, paint, probe, hi) {
  const root = new THREE.Group(), add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const coat = carPaint({ hi }); coat.userData.uPaint.value.setRGB(...paint); const shell = add(openWindows(body), coat); shell.castShadow = true;
  const trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), lacquer = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }), chrome = new THREE.MeshStandardMaterial({ color: '#d6d9d8', metalness: 1, roughness: .2 });
  const red = '#' + new THREE.Color().setRGB(...paint).getHexString(), seat = '#7d2a20', dark = '#1b1a19', cream = '#cfc4ad';
  // floor, seats, the lower halves of the doors, the shelf under the dash and the lining of the roof
  const L = [box(1.16, .02, 2.1, 0, .3, .2, '#26231f'), box(1.16, .34, .03, 0, .5, -.68, dark), soft(1.12, .035, .2, .015, 0, .7, -.56, dark), box(1.02, .012, .98, 0, 1.31, .16, cream)];
  for (const s of [-1, 1]) {
    L.push(soft(.44, .13, .46, .05, s * .29, .5, .28, seat), soft(.44, .5, .11, .05, s * .29, .77, .56, seat, .2), box(.02, .44, 1.05, s * .605, .55, .02, seat), box(.03, .025, 1.05, s * .588, .776, .02, dark));
    L.push(soft(.075, .014, .2, .006, s * .29, 1.262, -.33, cream, .22)); // sun visors, folded up
  }
  L.push(soft(1.1, .42, .12, .05, 0, .72, 1.02, seat, .16));
  L.push(rod([0, .32, .02], [0, .52, -.03], .008, '#a9aba8'), tint(new THREE.SphereGeometry(.024, 14, 10).translate(0, .535, -.033), dark)); // the gear lever stands still
  add(merge(L), trim);
  // the dash is painted steel, as on the real car, with one round instrument before the driver
  add(merge([soft(1.14, .13, .1, .035, 0, .845, -.6, red), soft(1.14, .035, .13, .016, 0, .915, -.64, dark)]), lacquer);
  add(merge([tint(new THREE.CylinderGeometry(.088, .078, .11, 36).rotateX(Math.PI / 2 - .3).translate(DIAL[0], DIAL[1], DIAL[2] - .054), dark), soft(.1, .018, .012, .005, .1, .86, -.548, dark), soft(.028, .028, .02, .008, -.08, .85, -.548, dark), soft(.028, .028, .02, .008, -.035, .85, -.548, dark)]), trim);
  const rim = add(new THREE.TorusGeometry(.085, .005, 8, 44), chrome); rim.position.set(...DIAL); rim.rotation.x = -.3;
  const page = canvas(320), g = page.getContext('2d'), map = new THREE.CanvasTexture(page); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const dial = add(new THREE.CircleGeometry(.083, 44), new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .34, roughness: .35 })); dial.position.set(DIAL[0], DIAL[1] + .003, DIAL[2] + .0045); dial.rotation.x = -.3;
  // the wheel: a thin rim, two spokes and the horn in the middle; the column carries the stalks
  const column = new THREE.Group(), wheel = new THREE.Group(); column.position.set(...WHEEL); column.rotation.x = -.46; root.add(column); column.add(wheel);
  add(merge([tint(new THREE.TorusGeometry(.182, .0115, 12, 56), dark), tint(new THREE.CylinderGeometry(.033, .038, .03, 26).rotateX(Math.PI / 2), dark), ...[-1, 1].map(s => tint(new RoundedBoxGeometry(.155, .022, .008, 2, .003).rotateZ(s * .2).translate(s * .1, -.015, -.003), '#55534f'))]), lacquer, wheel);
  add(new THREE.CylinderGeometry(.019, .019, .008, 22).rotateX(Math.PI / 2).translate(0, 0, .017), chrome, wheel);
  add(merge([tint(new THREE.CylinderGeometry(.021, .026, .27, 14).rotateX(Math.PI / 2).translate(0, 0, -.15), dark), rod([0, 0, -.06], [-.15, .035, -.05], .005, dark), rod([0, 0, -.075], [-.14, -.045, -.07], .005, dark)]), trim, column);
  // mirrors: one on the windshield frame, one on the driver's door
  const glass = mirrors(probe), inside = new THREE.Group(); inside.position.set(.02, 1.205, -.42); inside.rotation.set(.1, -.42, 0, 'YXZ'); root.add(inside);
  add(merge([soft(.205, .062, .018, .009, 0, 0, -.011, dark), rod([0, .015, -.02], [.02, .065, -.05], .006, '#8e8f8c')]), trim, inside); add(new THREE.PlaneGeometry(.19, .05), glass, inside);
  const door = add(new THREE.CircleGeometry(MIRROR.r - .003, 32).translate(0, 0, .003), glass); door.position.set(-MIRROR.at[0], MIRROR.at[1], MIRROR.at[2]); door.rotation.y = MIRROR.turn;

  const face = canvas(320), f = face.getContext('2d'), angle = v => (.75 + 1.5 * Math.min(140, v) / 140) * Math.PI; f.translate(160, 160);
  f.fillStyle = '#ece6d4'; f.beginPath(); f.arc(0, 0, 160, 0, 7); f.fill(); f.strokeStyle = f.fillStyle = '#23211e'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = '700 25px system-ui,sans-serif';
  for (let v = 0; v <= 140; v += 5) { const a = angle(v), c = Math.cos(a), s = Math.sin(a), big = v % 20 === 0; f.lineWidth = big ? 5 : 2.5; f.beginPath(); f.moveTo(c * 150, s * 150); f.lineTo(c * (big ? 130 : 139), s * (big ? 130 : 139)); f.stroke(); if (big) f.fillText(v, c * 107, s * 107); }
  f.font = '600 17px system-ui,sans-serif'; f.fillText('km/h', 0, -44);
  root.traverse(o => { if (o.material && o.material !== coat) noSnow(o.material); });
  let last = '', turn = 0;
  return { root, update(me, dt = 0) {
    turn += (me.steer - turn) * (dt ? 1 - Math.exp(-dt * 16) : 1); wheel.rotation.z = -turn * TURNS;
    const v = Math.abs(me.v) * 3.6, gear = me.v < -.1 ? 'R' : Math.abs(me.v) < .1 ? 'N' : String(carGearRpm(me.v).gear), key = Math.round(v * 2) + gear + (me.braking ? '!' : ''); if (key === last) return; last = key;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(face, 0, 0); g.translate(160, 160);
    g.fillStyle = '#23211e'; g.beginPath(); g.roundRect(-46, 52, 92, 52, 9); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd98a'; g.font = '800 40px system-ui,sans-serif'; g.fillText(Math.round(v), -11, 80); g.fillStyle = '#8fe0b4'; g.font = '800 30px system-ui,sans-serif'; g.fillText(gear, 32, 80);
    g.fillStyle = me.braking ? '#e0261b' : '#b9b19c'; g.beginPath(); g.arc(0, 128, 8, 0, 7); g.fill();
    g.save(); g.rotate(angle(v)); g.fillStyle = '#c8261d'; g.beginPath(); g.moveTo(-24, -5); g.lineTo(122, -1.6); g.lineTo(122, 1.6); g.lineTo(-24, 5); g.fill(); g.restore(); g.fillStyle = '#23211e'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
    map.needsUpdate = true;
  } };
}
