import { THREE, canvas, hash, merge, box, ball, rod, tint } from '../shared/util.js';
import { tex } from '../buildings/textures.js';
import { gritAt } from '../buildings/grime.js';
/* Trash bags, cardboard boxes, fast-food leftovers and scraps of paper, left along
   walls and round the bins. None of it is solid and none of it stands in a lane. */
const red = '#b51f16', gold = '#f5b915', kraft = '#a98257';

// A letter M of two round arches, on a face that looks along +z.
function arches(w, h, y, z) {
  const bars = [];
  for (const s of [-1, 1]) {
    let was = [s * w / 2, y, z];
    for (let i = 1; i <= 8; i++) {
      const a = Math.PI * i / 8, p = [s * w / 4 + s * Math.cos(a) * w / 4, y + Math.sin(a) ** .55 * h, z];
      bars.push(rod(was, p, w * .085, gold, w * .085, 4)); was = p;
    }
  }
  return merge(bars);
}
function lumpy(r, sx, sy, sz, color, seed) {
  const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = .8 + .34 * hash(Math.round(p.getX(i) * 90), Math.round(p.getY(i) * 90 + p.getZ(i) * 700), seed);
    p.setXYZ(i, p.getX(i) * k * sx, Math.max(-r * .55, p.getY(i) * k) * sy + r * .55 * sy, p.getZ(i) * k * sz);
  }
  g.computeVertexNormals(); return tint(g, color);
}
function kit() {
  const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, flatShading: true }), card = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const bag = (color, seed) => merge([lumpy(.27, 1, 1.05, .92, color, seed), rod([0, .46, 0], [.04, .57, .01], .06, color, .025, 6), ball(.035, .045, .58, .01, color)]);
  const carton = () => merge([box(.5, .36, .38, 0, .18, 0, kraft), box(.09, .005, .39, 0, .363, 0, '#c9a978'),
    box(.5, .012, .19, 0, .4, -.26, '#b99469').rotateX(.12), box(.12, .08, .004, -.11, .2, .192, '#e4ded0')]);
  const flat = () => merge([box(.72, .025, .46, 0, .013, 0, kraft), box(.3, .02, .46, .5, .012, .02, '#94714a'), box(.7, .003, .07, 0, .028, 0, '#c9a978')]);
  const fries = () => merge([box(.1, .11, .055, 0, .055, 0, red), box(.11, .045, .012, 0, .12, -.03, red), arches(.07, .055, .03, .029),
    ...[0, 1, 2, 3, 4, 5].map(i => box(.011, .085, .011, -.036 + i * .0145, .125 + .018 * hash(i, 5), -.008 + .016 * hash(i, 6), '#e9b84a'))]);
  const paperBag = () => {
    const g = new THREE.CylinderGeometry(.135, .165, .28, 4, 3).rotateY(Math.PI / 4).scale(1, 1, .66).translate(0, .14, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > .2) { // the top, rolled shut and crushed
      const k = hash(Math.round(p.getX(i) * 300), Math.round(p.getY(i) * 300), 4);
      p.setXYZ(i, p.getX(i) * (.8 + .3 * k), p.getY(i) - .035 * k, p.getZ(i) * .35);
    }
    g.computeVertexNormals(); return merge([tint(g, '#c09a6c'), arches(.14, .1, .06, .1)]);
  };
  const cup = () => merge([tint(new THREE.CylinderGeometry(.047, .034, .14, 12).translate(0, .07, 0), '#ece9e2'),
    tint(new THREE.CylinderGeometry(.05, .05, .016, 12).translate(0, .148, 0), '#d8d8d4'), rod([0, .15, 0], [.04, .25, 0], .005, red, .005, 5), arches(.052, .044, .05, .045)]);
  const burger = () => merge([box(.115, .055, .11, 0, .028, 0, '#cf9a3e'), box(.115, .008, .11, 0, .062, -.012, '#d8a548').rotateX(-.12), arches(.06, .034, .012, .057)]);
  // scraps lying flat: receipts, napkins, wrappers, a leaflet
  const c = canvas(512, 128), g = c.getContext('2d');
  ['#e8e5dc', '#d9a62e', '#c9c6c0', '#8fa4b8'].forEach((col, k) => {
    g.save(); g.translate(k * 128 + 64, 64); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = 26 + 34 * hash(k, i, 2); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * (k === 2 ? .45 : .8)); }
    g.closePath(); g.fill(); g.clip();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-60, -40 + i * 15 + 14 * hash(k, i, 3)); g.lineTo(60, -40 + i * 15 + 14 * hash(k, i, 4)); g.stroke(); }
    if (k === 1) { g.strokeStyle = red; g.lineWidth = 7; g.strokeRect(-70, -8, 140, 16); }
    g.restore();
  });
  const paper = new THREE.MeshStandardMaterial({ map: tex(c, { rep: false }), alphaTest: .4, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const scrap = k => { const q = new THREE.PlaneGeometry(.2, .2).rotateX(-Math.PI / 2), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / 4); return [q, paper, { far: 45, cell: 64, shadow: false }]; };
  const big = { far: 90, cell: 100 }, small = { far: 40, cell: 64, shadow: false };
  return {
    big: [[bag('#1b1c1f', 1), plastic, big], [bag('#2a2d30', 2), plastic, big], [bag('#c9ccc8', 3), plastic, big], [carton(), card, big], [flat(), card, big]],
    food: [[fries(), card, small], [paperBag(), card, small], [cup(), card, small], [burger(), card, small]],
    scraps: [0, 1, 2, 3].map(scrap),
  };
}
let ware;
export function* strew(t) {
  ware ??= kit();
  const rows = Object.fromEntries(Object.entries(ware).map(([k, v]) => [k, v.map(() => [])]));
  const inside = (x, z) => x >= 0 && z >= 0 && x < 400 && z < 400;
  // `tip`: scale, or three of them
  const put = (kind, i, x, z, yaw, tip = 1) => { if (inside(x, z)) rows[kind][i].push([x, t.height(x, z) + .004, z, yaw, tip]); };
  const pick = (kind, r) => Math.floor(r * ware[kind].length) % ware[kind].length;
  const scatter = (x, z, seed, n, spread) => {
    for (let i = 0; i < n; i++) put('scraps', pick('scraps', hash(seed, i, 1)), x + (hash(seed, i, 2) - .5) * spread, z + (hash(seed, i, 3) - .5) * spread, hash(seed, i, 4) * 6.28, .5 + hash(seed, i, 5) * .8);
  };
  const meal = (x, z, seed) => {
    for (let i = 0; i < 3; i++) if (i === 0 || hash(seed, i, 61) < .6) put('food', (pick('food', hash(seed, 62)) + i) % 4, x + (hash(seed, i, 63) - .5) * .7, z + (hash(seed, i, 64) - .5) * .5, hash(seed, i, 65) * 6.28);
  };
  // along the foot of the walls
  for (const unit of t.W.units) for (const [x, z, X, Z, lo, kind] of unit.walls) {
    if (kind || lo > .1) continue;
    const l = Math.hypot(X - x, Z - z); if (l < 2) continue;
    const dx = (X - x) / l, dz = (Z - z) / l, g = gritAt((x + X) / 2 + t.ox, (z + Z) / 2 + t.oz), seed = Math.floor(hash(x, z, 7) * 1e6);
    const at = (d, off) => [x + dx * d + dz * off, z + dz * d - dx * off];
    for (let n = 0; n < l * g * .7; n++) {
      const [a, b] = at(hash(seed, n, 11) * l, .08 + hash(seed, n, 12) * .45);
      put('scraps', pick('scraps', hash(seed, n, 13)), a, b, hash(seed, n, 14) * 6.28, .4 + hash(seed, n, 15) * .7);
    }
    const yaw = Math.atan2(dz, -dx);
    if (hash(seed, 21) < .06 * g * g) { // a few bags, sometimes with a box
      const d = .7 + hash(seed, 22) * (l - 1.4), n = 1 + Math.floor(hash(seed, 23) * 3);
      for (let i = 0; i < n; i++) { const [a, b] = at(d + (i - 1) * .42, .3 + hash(seed, i, 24) * .1); put('big', pick('big', hash(seed, i, 25) * .59), a, b, hash(seed, i, 26) * 6.28, .8 + hash(seed, i, 27) * .35); }
      if (hash(seed, 28) < .5) { const [a, b] = at(d + .85, .3); put('big', 3 + (hash(seed, 29) < .5 ? 1 : 0), a, b, yaw + (hash(seed, 30) - .5) * .5); }
    } else if (hash(seed, 31) < .035 * g) { const [a, b] = at(.5 + hash(seed, 32) * (l - 1), .28); put('big', 3 + (hash(seed, 33) < .55 ? 1 : 0), a, b, yaw + (hash(seed, 34) - .5) * .4); }
    if (hash(seed, 41) < .05 * g) meal(...at(.5 + hash(seed, 42) * (l - 1), .25), seed);
  }
  yield;
  // round the containers and the litter baskets
  const T = t.W.things;
  for (const [x, z, a] of T.bins) {
    const g = gritAt(x + t.ox, z + t.oz), seed = Math.floor(hash(x, z, 8) * 1e6), c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    for (const side of [-1, 1]) {
      if (hash(seed, side, 51) > .3 * g) continue;
      const i = pick('big', hash(seed, side, 52)); put('big', i, ...at(side * (1 + (i === 4 ? .25 : 0)), (hash(seed, side, 53) - .5) * .5), hash(seed, side, 54) * 6.28);
    }
    scatter(...at(0, .75), seed, Math.round(5 * g), 1.6);
  }
  for (const [x, z] of T.basket) {
    const g = gritAt(x + t.ox, z + t.oz), seed = Math.floor(hash(x, z, 9) * 1e6);
    if (hash(seed, 71) < .45 * g) meal(x + .45, z + .2, seed);
    scatter(x, z, seed, Math.round(5 * g), 1.4);
  }
  for (const [k, lists] of Object.entries(rows)) lists.forEach((list, i) => t.many(ware[k][i], list));
  yield;
}
