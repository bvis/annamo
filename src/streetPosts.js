import { THREE, merge, rod, box, ball, tint } from './util.js';
import { along, fence, unpack } from './postPlaces.js';
import { PROPS } from '#city/scenery';
import { scuff } from './grime.js';
/* Bollards, bike lane separators and the fences of dog areas, from the city's inventories or OpenStreetMap (tools/street_posts.py). */
const turned = (profile, color, n = 12) => tint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n), color);
const iron = '#24282a', steel = '#aeb4b6', stone = '#a59d8e';

/** In the order of BOLLARD in tools/street_posts.py. Every post reaches a little into the ground, for slopes. */
export const bollards = () => [
  // Barcelona 92: a black tube, one metre by 95 mm, with a stainless ring
  merge([turned([[.062, -.1], [.062, .02], [.048, .05], [.048, .84]], iron), turned([[.0505, .84], [.0505, .9]], steel), turned([[.048, .9], [.048, .965], [.04, .99], [.02, 1], [0, 1.002]], iron)]),
  turned([[.05, -.1], [.05, .97], [.043, .99], [0, 1]], steel),
  // cast iron, on a foot and with a knob
  turned([[.105, -.1], [.105, .1], [.085, .13], [.075, .2], [.062, .24], [.052, .66], [.07, .69], [.07, .73], [.05, .76], [.066, .81], [.062, .86], [.035, .9], [0, .91]], iron),
  merge([turned([[.075, -.1], [.075, .06], [.06, .08], [.06, .74]], '#33393b'), turned([[.071, .74], [.071, .8], [.06, .83], [.03, .855], [0, .86]], '#33393b')]),
  merge([ball(.235, 0, .24, 0, stone, 1, 1, 1, 14), rod([0, -.1, 0], [0, .04, 0], .17, stone, .15, 12)]),
  merge([box(.3, .5, .3, 0, .2, 0, stone), tint(new THREE.CylinderGeometry(.17, .2121, .05, 4).rotateY(Math.PI / 4).translate(0, .475, 0), '#b3ab9c')]),
  turned([[.135, -.1], [.135, .07], [.11, .11], [.088, .16], [.075, .3], [.068, .72], [.09, .745], [.09, .785], [.068, .81], [.075, .85], [.055, .89], [0, .905]], iron),
];
/** Half a drop of recycled plastic on the asphalt: long side along z. Stripes go across it. */
function hump(w, h, l, stripes, blunt = 2) {
  const p = [], c = [], index = [], N = 12, R = 8, black = new THREE.Color('#1c1d1f'), white = new THREE.Color('#e6e6e0');
  for (let i = 0; i <= N; i++) {
    const t = i / N * 2 - 1, k = Math.pow(Math.max(0, 1 - Math.abs(t) ** (blunt * 2)), 1 / blunt), on = Math.floor((t + 1) / 2 * stripes) % 2, col = on ? white : black;
    for (let j = 0; j <= R; j++) { const a = j / R * Math.PI; p.push(Math.cos(a) * w / 2 * k, Math.sin(a) ** .7 * h * k, t * l / 2); c.push(col.r, col.g, col.b); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** In the order of SEPARATOR in tools/street_posts.py. The first follows the maker's sheet: 82 by 21 by 13 cm. */
export const separators = () => [
  hump(.21, .13, .82, 7), hump(.16, .1, 1.2, 3, 3),
  merge([turned([[.2, 0], [.19, .035], [.13, .065]], '#1c1d1f', 14), turned([[.13, .065], [.06, .085], [0, .09]], '#e6e6e0', 14)]),
  hump(.3, .12, .6, 5, 1.6),
];
// One metre of fence, drawn out to the length of its stretch.
const panel = () => merge([rod([-.5, -.25, 0], [-.5, 1.12, 0], .045, '#7d5d40', .045, 7), ...[.3, .98].map(y => box(1, .075, .035, 0, y, 0, '#8a6847')), ...[.14, .46, .62, .8].map(y => box(1, .008, .008, 0, y, 0, '#50605a')), ...Array.from({ length: 6 }, (_, i) => box(.008, .86, .008, -.42 + i * .168, .55, 0, '#50605a'))]);
const board = () => merge([rod([0, -.2, 0], [0, 1.95, 0], .03, '#7c8583'), box(.46, .6, .025, 0, 1.62, .035, '#2f6d4c'), box(.4, .035, .004, 0, 1.83, .05, '#eef0e8'),
  // the outline of a dog, in a few pieces
  ...[[.2, .085, 0, 1.6], [.03, .1, -.08, 1.51], [.03, .1, .07, 1.51], [.05, .1, .1, 1.66], [.085, .055, .13, 1.7], [.02, .09, -.105, 1.67]].map(([w, h, x, y]) => box(w, h, .004, x, y, .05, '#eef0e8'))]);

let kit = null;
const makeKit = () => {
  const metal = scuff(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: .25 })), dull = scuff(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
  return {
    posts: (PROPS.bollards ?? bollards)().map((g, i) => [g, i === 4 || i === 5 ? dull : metal, { cell: 100, far: 105 }]),
    seps: separators().map(g => [g, dull, { cell: 100, far: 80, shadow: false }]),
    panel: [panel(), dull, { cell: 100, far: 120 }], board: [board(), dull, { far: 110 }],
  };
};
/** Stands them in one tile. */
export function* setPosts(t) {
  const { posts, seps, dogs } = t.W; if (!posts.length && !seps.length && !dogs.length) return;
  kit ??= makeKit(); const y = (x, z) => t.height(x, z);
  for (const row of posts) t.many(kit.posts[row[0]], unpack(row, 2).map(([x, z]) => [x, y(x, z), z, 0, 1])); yield;
  for (const row of seps) t.many(kit.seps[row[0]], unpack(row, 3).map(([x, z, a]) => [x, y(x, z), z, a, 1])); yield;
  const panels = [], boards = [];
  for (const ring of dogs) { const { rails, gate } = fence(ring); for (const r of rails) { const { x, z, yaw, l } = along(r); panels.push([x, y(x, z), z, yaw, [l, 1, 1]]); } boards.push([gate.x, y(gate.x, gate.z), gate.z, gate.yaw, 1]); }
  t.many(kit.panel, panels); t.many(kit.board, boards); t.W.posts = t.W.seps = null; yield;
}
