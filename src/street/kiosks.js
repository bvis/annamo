import { WORDS } from '#city/facts';
import {cityHour,kioskOpen} from '../buildings/business.js';
import { THREE, box, rod, ball, merge, tint, canvas } from '../shared/util.js';
import { lit } from '../nature/nature.js';
import { HALF, spot, walls } from './kioskPlaces.js';
/* The kiosks of the Rambla and of many a corner: newspapers and magazines in a steel box with its shutters up, and flowers in rows of buckets
   under a canopy. Shapes and covers are made up, after the kind that stands in the city. */
const STEEL = '#39423f', DARK = '#1b2020', PALE = '#aeb3ab', [L, D] = HALF, side = f => [-1, 1].flatMap(f);
const COVERS = ['#c8372d', '#f2efe6', '#1f4e79', '#e9b824', '#2d6a4f', '#d9658b', '#141619', '#6fb3c8', '#ef7d32', '#7a4a8c', '#ede3c8', '#3b3f8f'];
/** Covers on the left three quarters of the sheet, the two signs on the right. */
function sheet() {
  const c = canvas(1024, 512), g = c.getContext('2d'); let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; g.fillStyle = '#20262a'; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) {
    const x = i * 69.8 + 4, y = j * 102.4 + 4, w = 62, h = 94, paper = rnd() < .22, a = COVERS[rnd() * COVERS.length | 0], b = COVERS[rnd() * COVERS.length | 0];
    g.fillStyle = paper ? '#ebe8df' : a; g.fillRect(x, y, w, h); g.fillStyle = paper ? '#22262a' : rnd() < .5 ? '#fff' : b; g.fillRect(x + 4, y + 5, w * (.55 + rnd() * .33), 11);
    if (paper) { g.fillStyle = '#7c7f7f'; g.fillRect(x + 5, y + 22, w - 10, 28); g.fillStyle = '#a5a49d'; for (let k = 0; k < 7; k++) g.fillRect(x + 5 + (k % 2) * 27, y + 56 + (k >> 1) * 9, 24, 4); }
    else { // somebody from the shoulders up, or a landscape
      const X = x + w * (.42 + rnd() * .16);
      if (rnd() < .68) { g.fillStyle = COVERS[rnd() * COVERS.length | 0]; g.fillRect(X - 19, y + 62, 38, 32); g.fillStyle = rnd() < .5 ? '#2a1c14' : '#8a5a2e'; g.fillRect(X - 11, y + 24, 22, 32); g.fillStyle = rnd() < .5 ? '#e3bd9b' : '#9c6a48'; g.fillRect(X - 7, y + 30, 14, 20); g.fillRect(X - 4, y + 48, 8, 16); }
      else { g.fillStyle = '#a9cfdd'; g.fillRect(x + 4, y + 24, w - 8, 34); g.fillStyle = b; g.beginPath(); g.moveTo(x + 4, y + 66); g.lineTo(x + w * .4, y + 34); g.lineTo(x + w - 4, y + 66); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 3; k++) g.fillRect(x + 5, y + 68 + k * 8, 14 + rnd() * 22, 3.5); }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [y, back, ink, text] of [[0, '#2c3633', '#f3efe2', WORDS.press], [128, '#2f5a43', '#f7f2e2', WORDS.flowers]]) { g.fillStyle = back; g.fillRect(768, y, 256, 128); g.fillStyle = ink; g.font = '700 50px Georgia, serif'; g.fillText(text, 896, y + 66); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A piece of the sheet, u and v from its top left corner, on a panel that looks to +z. */
const print = (w, h, [u0, v0, u1, v1]) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, 1 - (uv.getY(i) ? v0 : v1)); return g.toNonIndexed(); };
const covers = (i, j, n, m) => [i * 69.8 / 1024, j * .2, (i + n) * 69.8 / 1024, (j + m) * .2], PREMSA = [.76, .02, .99, .23], FLORS = [.76, .27, .99, .48];

function press() {
  const parts = [box(2 * L, .12, 2 * D, 0, .06, 0, DARK), box(2 * L, 2.3, .07, 0, 1.27, -D + .035, STEEL), box(2 * L, .06, 2 * D - .1, 0, .14, 0, '#6d6458'),
    // the lid: a dark band with a pale rim, wider than the body
    box(2 * L + .34, .3, 2 * D + .3, 0, 2.55, .03, STEEL), box(2 * L + .44, .055, 2 * D + .4, 0, 2.72, .03, PALE), box(2 * L - .3, .12, 2 * D - .4, 0, 2.8, 0, STEEL),
    box(1.5, .92, .5, .45, .6, D - .27, STEEL), box(1.62, .05, .62, .45, 1.08, D - .27, PALE), box(1.3, .05, .3, .45, 2.05, -.72, PALE), box(1.3, .05, .3, .45, 1.62, -.72, PALE),
    ...side(s => [box(.07, 2.3, 2 * D, s * (L - .035), 1.27, 0, STEEL), box(.09, 2.3, .09, s * (L - .04), 1.27, D - .045, PALE),
      box(.86, 1.9, .05, 0, 0, 0, STEEL).rotateY(s * .62).translate(s * (L + .31), 1.42, D + .23)]), // the shutters stand open
    box(.05, 2.2, .3, -.42, 1.2, D - .2, STEEL), rod([0, 2.36, D + .15], [0, 2.3, D + .95], .015, PALE), // a wall between counter and racks
    ...[-1.5, 1.5].map(x => rod([x, 2.42, D + .1], [x, 2.26, D + .92], .016, PALE)), box(2 * L + .1, .025, .86, 0, 0, 0, '#8d2f2a').rotateX(.19).translate(0, 2.36, D + .5),
    // the turning stand with postcards, and papers in piles on the counter
    rod([-1.95, 0, D + .95], [-1.95, 1.75, D + .95], .02, PALE), rod([-1.95, 0, D + .95], [-1.95, .05, D + .95], .2, DARK, .16, 10), ...[-.1, .32, .74].map((x, i) => box(.3, .05 + i * .02, .24, x, 1.13, D - .24, i % 2 ? '#e9e6dc' : '#dcd8cc'))];
  const cards = [0, 1, 2, 3].map(k => print(.3, .98, covers(k * 2, 1, 2, 4)).translate(0, 0, .15).rotateY(k * Math.PI / 2 + .4).translate(-1.95, 1.18, D + .95));
  const prints = [print(1.12, 1.62, covers(0, 0, 5, 5)).rotateX(-.09).translate(-1.02, 1.2, D - .1), print(1.4, .42, covers(5, 1, 6, 1)).rotateX(-.14).translate(.45, .72, D + .02), print(1.3, .36, covers(3, 2, 5, 1)).translate(.45, 1.83, -.7),
    ...side(s => [print(.76, 1.72, covers(s < 0 ? 0 : 5, 0, 3, 5)).translate(0, 0, .04).rotateY(s * .62).translate(s * (L + .31), 1.42, D + .23), print(1.72, 1.5, covers(s < 0 ? 5 : 0, 0, 6, 4)).rotateY(s * Math.PI / 2).translate(s * (L + .01), 1.4, 0)]),
    print(1.2, .27, PREMSA).translate(0, 2.55, D + .185), print(1.2, .27, PREMSA).rotateY(Math.PI).translate(0, 2.55, -D - .125), ...cards];
  return [merge(parts), merge(prints), box(2.7, .035, .1, 0, 2.38, .35, '#fff')];
}
const BLOOMS = [['#c9252d', '#e2474c'], ['#f4c531', '#ffdc5e'], ['#e58bb0', '#f7b9cf'], ['#f6f1e7', '#ffffff'], ['#8b5fb0', '#b48ad0'], ['#ee7b30', '#ffa35c'], ['#d43f79', '#ec6a9c'], ['#5d7fd0', '#8fa9e6']];
function flowers() {
  let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, bloom = (r, x, y, z, c) => tint(new THREE.IcosahedronGeometry(r, 0).rotateY(rnd() * 6).translate(x, y, z), c);
  const parts = [box(2 * L, .1, 2 * D, 0, .05, 0, '#777a74'), box(2 * L, 2.35, .06, 0, 1.25, -D + .03, '#41574b'), box(2 * L + .3, .07, 2 * D + .9, 0, 2.6, .32, '#c9ccc3'), box(2 * L + .34, .24, .04, 0, 2.55, D + .77, '#2f5a43'), box(2 * L + .34, .24, .04, 0, 2.55, -D - .12, '#2f5a43'),
    ...side(s => [rod([s * (L - .06), 0, D - .06], [s * (L - .06), 2.6, D - .06], .035, '#41574b'), rod([s * (L - .06), 0, -D + .06], [s * (L - .06), 2.6, -D + .06], .035, '#41574b'), box(.04, .24, 2 * D + .9, s * (L + .16), 2.55, .32, '#2f5a43'), box(.05, 1.1, 1.2, s * (L - .03), .6, -.4, '#41574b')])];
  // three steps of buckets, one color a row and column, the tallest at the back
  for (let j = 0; j < 3; j++) {
    const z = D - .1 - j * .52, y = .12 + j * .34; if (j) parts.push(box(2 * L - .3, .05, .48, 0, y - .03, z, '#5c4a38'), box(2 * L - .3, y - .1, .04, 0, (y - .1) / 2 + .05, z + .22, '#5c4a38'));
    for (let i = 0; i < 8; i++) {
      const x = -L + .36 + i * .385, [a, b] = BLOOMS[(i * 3 + j * 5) % 8], high = .5 + rnd() * .14; parts.push(rod([x, y, z], [x, y + .27, z], .1, i % 3 ? '#23282a' : '#7c8a88', .135, 7), tint(new THREE.ConeGeometry(.17, .34, 6).rotateX(Math.PI).translate(x, y + .36, z), i % 2 ? '#3f6b35' : '#527f41'));
      for (let k = 0; k < 8; k++) { const t = k * 2.4, r = .035 + .15 * Math.sqrt(k / 8); parts.push(bloom(.055 + rnd() * .03, x + r * Math.cos(t), y + high + (.03 - r * .35), z + r * Math.sin(t), k % 3 ? a : b)); }
    }
  }
  // potted plants at the foot, and bunches that hang from the canopy
  for (let i = 0; i < 6; i++) { const x = -L + .3 + i * .42, z = D + .42 + (i % 2) * .16; parts.push(rod([x, 0, z], [x, .2, z], .09, '#a5583a', .12, 7), ball(.19, x, .34, z, i % 2 ? '#3d6d38' : '#5b8a48', 1, .9, 1, 6)); for (let k = 0; k < 5; k++) parts.push(bloom(.04, x + .15 * Math.cos(k * 1.3), .42 + .04 * (k % 2), z + .15 * Math.sin(k * 1.3), BLOOMS[(i + 2) % 8][k % 2])); }
  return [merge(parts), merge([print(1.2, .22, FLORS).translate(0, 2.55, D + .8), print(1.2, .22, FLORS).rotateY(Math.PI).translate(0, 2.55, -D - .15)]), box(2.6, .035, .1, 0, 2.54, .3, '#fff')];
}
let ware = null, shut;
function timed(t,part,rows,open){
  if(!rows.length) return;
  t.many(part,rows);
  const show=t.ups.pop();
  t.ups.push((x,z)=>show(kioskOpen(cityHour.value)===open?x:Infinity,z));
}
export function setKiosks(t) {
  const rows = t.W.things.kiosk; if (!rows?.length) return;
  if (!ware) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .08, side: THREE.DoubleSide }), p = new THREE.MeshStandardMaterial({ map: sheet(), roughness: .5, side: THREE.DoubleSide }); ware = [press, flowers].map(f => { const [a, b, c] = f(); return [[a, m, { far: 330 }], [b, p, { far: 210, shadow: false }], [c, lit.bulb, { far: 330, shadow: false }]]; }); }
  shut??=[merge([
    box(3.4,2.52,2.04,0,1.26,0,'#444a46'),
    box(3.78,.23,2.42,0,2.59,0,'#293632'),
    ...Array.from({length:22},(_,i)=>box(3.23,.091,.045,0,.19+i*.103,1.03,'#777872')),
    box(.24,.09,.08,0,.18,1.06,'#363431')
  ]),ware[0][0][1],{far:330}];
  timed(t,shut,rows.map(([x,z,a])=>[x,t.height(x,z),z,-a,1]),false);
  ware.forEach((parts, kind) => { const l = rows.filter(r => r[3] === kind).map(r => [r[0], t.height(r[0], r[1]), r[1], -r[2], 1]); for (const p of parts) timed(t,p,l,true); });
  for (const r of rows) {
    for (const w of walls(r, t.ox, t.oz)) t.solid.push(w);
    // people who walk by stop to look, as at a shop window
    const [nx, nz] = [Math.sin(-r[2]), Math.cos(-r[2])]; for (const u of [-1.25, 1.2]) { const [x, z] = spot(r, u, r[3] ? HALF[1] + .75 : HALF[1] + .1); t.panes.push({ x: x + t.ox, z: z + t.oz, nx, nz, kiosk:true }); }
  }
}
