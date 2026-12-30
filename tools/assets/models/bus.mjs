/* The 12 m and the articulated 18 m city bus, sculpted here from common low-floor dimensions: node tools/assets/models/bus.mjs
   (needs `meshoptimizer`). Writes public/models/cityBus.json and bendy.json in the same form as convert.mjs. Ahead is -z,
   the ground is y = 0, lengths are metres. The doors, windscreen, stripes, destination board and plates are fitted on top
   by src/traffic/busKit.js, so the front, the back and the sides stay flat where those lie. */
import * as T from 'three';
import {write} from './shapes.mjs';
import {meet, polygon, roundRect, sculpt} from './sculpt.mjs';

const R = .48, ARCH = .58, GLASS = 10.2 / 255;
const paint = {color: '#ffffff', paint: 1, rough: .28, metal: .12};
const white = {color: '#e6e7e2', rough: .35}, black = {color: '#15181b', rough: .3};
const dark = {color: '#26292c', rough: .75}, well = {color: '#0b0c0d', rough: .95}, grey = {color: '#8b9093', rough: .5, metal: .25};
const glass = {color: '#10161a', rough: GLASS}, rubber = {color: '#161718', rough: .9};
const alloy = {color: '#c3c7c9', rough: .3, metal: .7};
const head = {color: '#e4e8e6', rough: .08, metal: .45, lamp: 1}, tail = {color: '#8a1210', rough: .12, lamp: 2};
const amber = {color: '#d98a18', rough: .15};

/* A stretch of body from z = a to z = b. `ahead` and `behind` round its ends: [corner seen from above, corner of the roof
   seen from the side]; `axles` are [along, height of the middle] of the wheels. */
function body({a, b, half, sill, roof, axles, ahead, behind, side, budgets}) {
  // Upright ends, with the roof turned over into them on a quarter circle.
  const turn = (at, way, r) => Array.from({length: 7}, (_, i) => {
    const t = i / 6 * Math.PI / 2;
    return [at + way * r * (1 - Math.cos(t)), roof - r * (1 - Math.sin(t))];
  });
  const outline = polygon([[a + .03, .34], [a, .39], ...turn(a, 1, ahead[1]), ...turn(b, -1, behind[1]).reverse(), [b, .39], [b - .03, .34]]);
  const fromAxle = (y, z) => Math.min(...axles.map(([at, h]) => y < h ? Math.abs(z - at) : Math.hypot(y - h, z - at)));
  const field = (x, y, z) => {
    const X = Math.abs(x);
    const plan = z < (a + b) / 2 ? meet(X - half, a - z, ahead[0]) : meet(X - half, z - b, behind[0]);
    const whole = meet(outline(z, y + .045 * (X / half) ** 2), plan, y > roof - .5 ? .16 : .045);
    return meet(whole, -Math.max(fromAxle(y, z) - ARCH, half - .38 - X), .02);
  };

  // The panes between their pillars; `side` gives the glazed stretches of each side.
  const bottom = sill + .07, top = roof - .45;
  const panes = s => side(s).flatMap(([from, to]) => {
    const n = Math.max(1, Math.round((to - from) / 1.3)), w = (to - from) / n;
    return Array.from({length: n}, (_, i) => [from + (i + .5) * w, w / 2 - .045]);
  });
  const lists = {'-1': panes(-1), 1: panes(1)};
  const beside = (p, n) => Math.max((.6 - Math.abs(n[0])) * .5,
    Math.min(...lists[p[0] > 0 ? 1 : -1].map(([at, w]) => roundRect(p[2] - at, p[1] - (bottom + top) / 2, w, (top - bottom) / 2, .09))));
  const make = draw => sculpt(field, [-half - .08, .26, a - .08], [half + .08, roof + .09, b + .08], paint, draw, .028);
  const under = p => fromAxle(p[1], p[2]) - ARCH - .07;
  const regions = [
    {make: black, where: p => Math.max(sill - p[1], p[1] - roof + .28)}, // the dark storey of the windows, its top under the roof
    {make: white, where: p => roof - .34 - p[1]},
    {make: dark, where: p => p[1] - .5},
    {make: dark, where: under},
    {make: well, where: p => Math.max(fromAxle(p[1], p[2]) - ARCH - .014, half - .39 - Math.abs(p[0]))},
    {make: glass, where: beside},
  ];
  return {field, fromAxle, regions, make, bottom, top, budgets};
}

const front = n => (.6 + n[2]) * .5, back = n => (.6 - n[2]) * .5;
// Lamps: two in front, a column behind.
const headlamps = (at, x) => [
  {make: black, where: (p, n) => Math.max(roundRect(Math.abs(p[0]) - x, p[1] - .74, .25, .105, .08), front(n), p[2] - at - .5)},
  {make: head, where: (p, n) => Math.max(roundRect(Math.abs(p[0]) - x + .04, p[1] - .74, .17, .068, .06), front(n), p[2] - at - .5)},
  {make: amber, where: (p, n) => Math.max(roundRect(Math.abs(p[0]) - x - .17, p[1] - .74, .04, .068, .035), front(n), p[2] - at - .5)},
];
const tailLamps = (at, x) => [
  {make: tail, where: (p, n) => Math.max(roundRect(Math.abs(p[0]) - x, p[1] - 1.1, .06, .17, .045), back(n), at - .5 - p[2])},
  {make: amber, where: (p, n) => Math.max(roundRect(Math.abs(p[0]) - x, p[1] - .85, .06, .055, .035), back(n), at - .5 - p[2])},
];
const rearWindow = (at, y, w, h) => ({make: glass, where: (p, n) => Math.max(roundRect(p[0], p[1] - y, w, h, .12), back(n), at - .5 - p[2])});
// The engine hatch with its frame, and the bumpers.
const hatch = (at, y, w) => ({make: dark, where: (p, n) => Math.max(roundRect(p[0], p[1] - y, w, .25, .08), back(n), at - .5 - p[2])});

/* Wheels and everything that is not the shell, in one drawing. */
function fittings(parts, lod) {
  const add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
  const box = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), m);
  // A box with rounded edges, for what sits on the roof.
  const pod = (w, h, d, y, z, m) => {
    const r = Math.min(h * .45, .09), s = new T.Shape();
    s.moveTo(-d / 2, -h / 2); s.lineTo(d / 2, -h / 2); s.lineTo(d / 2, h / 2 - r); s.quadraticCurveTo(d / 2, h / 2, d / 2 - r * 2, h / 2);
    s.lineTo(-d / 2 + r * 2, h / 2); s.quadraticCurveTo(-d / 2, h / 2, -d / 2, h / 2 - r);
    add(new T.ExtrudeGeometry(s, {depth: w - 2 * r, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: [3, 2, 1][lod], curveSegments: [6, 3, 2][lod]})
      .translate(0, 0, r - w / 2).rotateY(-Math.PI / 2).translate(0, y, z), m);
  };
  const round = [32, 16, 12][lod];
  const wheel = (z, h, out) => {
    for (const s of [-1, 1]) {
      const r = h, rim = r * .62;
      const lathe = (profile, m) => add(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), round)
        .rotateZ(-s * Math.PI / 2).translate(s * out, h, z), m);
      lathe(lod < 2
        ? [[rim * .9, -.14], [r - .08, -.15], [r - .025, -.13], [r, -.09], [r, .09], [r - .025, .13], [r - .08, .15], [rim + .02, .145], [rim, .12]]
        : [[rim, -.14], [r - .03, -.13], [r, -.08], [r, .08], [r - .03, .13], [rim, .13]], rubber);
      lathe(lod < 2 ? [[rim, .12], [rim * .93, .15], [rim * .8, .135], [rim * .62, .09], [rim * .42, .1], [rim * .34, .16], [rim * .16, .17], [.001, .172]]
        : [[rim, .12], [rim * .6, .1], [.001, .16]], alloy);
      if (lod === 0) for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4;
        add(new T.CircleGeometry(.03, 10).rotateY(s * Math.PI / 2).translate(s * (out + .118), h + rim * .7 * Math.sin(t), z + rim * .7 * Math.cos(t)), well);
      }
    }
  };
  // A mirror on its arm, reaching ahead of a front corner.
  const mirror = (s, x, y, z) => {
    box(.3, .045, .05, s * (x - .16), y + .5, z + .12, black);
    box(.045, .36, .045, s * (x - .03), y + .34, z + .02, black);
    const shell = new T.SphereGeometry(1, [16, 10, 8][lod], [12, 8, 6][lod]), at = shell.attributes.position;
    const soft = (v, k) => Math.sign(v) * Math.abs(v) ** k;
    for (let i = 0; i < at.count; i++) at.setXYZ(i, soft(at.getX(i), .6) * .065, soft(at.getY(i), .45) * .21, soft(at.getZ(i), .6) * .085);
    shell.computeVertexNormals();
    add(shell.translate(s * x, y, z), black);
  };
  return {add, box, pod, wheel, mirror};
}

const AXLES = [[-3.333, R], [3.01, R]];
const rigid = body({a: -5.92, b: 5.92, half: 1.28, sill: 1.28, roof: 3.08, axles: AXLES, ahead: [.2, .36], behind: [.17, .3],
  // The kerb side leaves room for the two doors; the other is glazed all along.
  side: s => [[-5.78, -5.66], ...(s > 0 ? [[-4.3, -1.1], [.35, 5.5]] : [[-5.55, -4.3], [-4.3, -1.1], [-1.1, .35], [.35, 5.5]])]});
const rigidBody = rigid.make([...rigid.regions,
  {make: black, where: (p, n) => Math.max(roundRect(p[0], p[1] - 1.98, 1.13, .73, .16), front(n), p[2] + 5.4)}, // round the windscreen
  ...headlamps(-5.92, .84), ...tailLamps(5.92, 1.08), rearWindow(5.92, 2.2, 1.02, .36), hatch(5.92, .93, .8)]);

function build(lod) {
  const parts = rigidBody([7000, 2400, 900][lod]), {box, pod, wheel, mirror} = fittings(parts, lod);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-5.55, -3.98], [-2.69, 2.36], [3.66, 5.55]]) box(.02, .09, b - a, s * 1.284, .55, (a + b) / 2, dark); // rubbing strip, broken at the wheels
    for (const z of [-5.45, -2.3, 1.1, 5.4]) box(.014, .07, .14, s * 1.286, .72, z, amber);
    mirror(s, 1.48, 2.22, -6.02);
  }
  box(2.3, .2, .16, 0, .44, -5.91, dark); box(2.3, .2, .16, 0, .44, 5.9, dark);
  // Equipment on the roof.
  pod(2.05, .24, 2.7, 3.16, -2.6, grey); pod(1.9, .26, 3.4, 3.17, 1.55, white); pod(1.6, .18, .9, 3.11, 4.6, grey);
  if (lod < 2) for (const z of [-3.3, -2.6, -1.9]) box(1.5, .025, .42, 0, 3.29, z, dark);
  for (const [z, h] of AXLES) wheel(z, h, 1.09);
  return parts;
}

// The 18 m bus. src/traffic/busKit.js moves it 3 m back, so that the joint lies at z = 3.535.
const half = 1.235, sides = [[[-5.55, 2.7], [4.36, 11.67]], [[-5.78, -5.66], [-4.25, -.42], [.85, 2.7], [4.36, 6.39], [7.65, 9.52], [10.78, 11.67]]];
const sections = [
  {a: -5.92, b: 2.78, axles: [[-3.29, .46], [1.81, .47]], ahead: [.2, .34], behind: [.04, .1]},
  {a: 4.29, b: 11.98, axles: [[8.58, .47]], ahead: [.04, .1], behind: [.17, .28]},
].map(q => body({...q, half, sill: 1.22, roof: 2.93, side: s => sides[+(s > 0)].filter(([from]) => from >= q.a - .1 && from < q.b)}));
const [leading, trailing] = [
  sections[0].make([...sections[0].regions,
    {make: black, where: (p, n) => Math.max(roundRect(p[0], p[1] - 1.93, 1.12, .93, .16), front(n), p[2] + 5.4)},
    {make: glass, where: (p, n) => Math.max(roundRect(p[0], p[1] - 1.92, 1.07, .71, .14), front(n), p[2] + 5.4)},
    ...headlamps(-5.92, .82)]),
  sections[1].make([...sections[1].regions, ...tailLamps(11.98, 1.04), rearWindow(11.98, 2.05, .975, .34), hatch(11.98, .9, .775)]),
];

function buildBendy(lod) {
  const parts = [...leading([5200, 1800, 700][lod]), ...trailing([4000, 1400, 550][lod])];
  const {box, pod, wheel, mirror} = fittings(parts, lod);
  // The bellows, in narrow folds so that they bend evenly.
  const folds = [10, 8, 6][lod], step = (4.29 - 2.78) / folds;
  for (let i = 0; i < folds; i++) {
    const z = 2.78 + (i + .5) * step, deep = i % 2 ? .05 : 0;
    box(2.4 - 2 * deep, 2.5 - deep, step + .002, 0, 1.65, z, i % 2 ? dark : black);
    box(2.3, .12, step + .002, 0, 2.89, z, dark);
  }
  for (const s of [-1, 1]) {
    mirror(s, 1.42, 2.08, -6.02);
    for (const z of [-5.45, -2.2, 1.1, 5.2, 11.45]) box(.014, .07, .14, s * (half + .004), .72, z, amber);
  }
  box(2.24, .2, .16, 0, .44, -5.91, dark); box(2.24, .2, .16, 0, .44, 11.96, dark);
  pod(1.95, .14, 3.4, 2.96, -1.5, grey); pod(1.8, .15, 2.6, 2.965, 6, white); pod(1.6, .12, 1.2, 2.95, 10.3, grey);
  for (const section of [[-3.29, .46], [1.81, .47], [8.58, .47]]) wheel(...section, 1.05);
  return parts.map(([g, m]) => [g.translate(0, 0, -3), m]);
}

write('cityBus', build, 4000);
write('bendy', buildBendy, 3000); // a coarser grid, to reach 9 m either way
