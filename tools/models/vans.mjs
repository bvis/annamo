/* The two vans, drawn here from common panel van dimensions: node tools/models/vans.mjs
   Writes public/models/van.json (a low roof with side windows) and highVan.json (a tall closed box).
   Ahead is -z, the ground is y = 0, lengths are metres. Axles match src/rolling.js. */
import * as T from 'three';
import {write} from './shapes.mjs';

const paint = { color: '#ffffff', paint: 1, rough: .3, metal: .1 };
const black = { color: '#15181b', rough: .35 }, dark = { color: '#26292c', rough: .8 };
const glass = { color: '#10161a', rough: 10.2 / 255 }, rubber = { color: '#1d1e20', rough: .85 };
const alloy = { color: '#b4b8ba', rough: .35, metal: .55 }, grey = { color: '#8b9093', rough: .55, metal: .2 };
const head = { color: '#e4e8e6', rough: .12, metal: .3, lamp: 1 }, tail = { color: '#8a1210', rough: .15, lamp: 2 };
const amber = { color: '#d98a18', rough: .2 };

/* `nose` is the outline from the foot of the front to the back of the roof, as [along, up]; `screen` the two ends of the
   windscreen on it; `panes` the side windows. */
const VANS = {
  van: {
    half: .965, length: 5.08, axles: [-1.52, 1.52], r: .344, mirror: 1.19, lamp: .8,
    nose: [[-2.5, .3], [-2.52, .78], [-2.36, .98], [-1.72, 1.17], [-.92, 1.9], [-.66, 1.99], [2.4, 1.99], [2.5, 1.86]],
    screen: [[-1.67, 1.215], [-.96, 1.864]],
    panes: [[[-1.45, 1.22], [-.86, 1.77], [-.34, 1.8], [-.34, 1.22]],
      [[-.22, 1.22], [-.22, 1.8], [1.0, 1.8], [1.0, 1.22]], [[1.12, 1.22], [1.12, 1.8], [2.3, 1.78], [2.3, 1.22]]],
  },
  highVan: {
    half: 1.0, length: 5.95, axles: [-1.914, 1.747], r: .4, mirror: 1.16, lamp: .9,
    nose: [[-2.93, .34], [-2.95, .92], [-2.82, 1.14], [-2.28, 1.34], [-1.66, 2.3], [-1.3, 2.56], [-.9, 2.6], [2.85, 2.6], [2.94, 2.48]],
    screen: [[-2.22, 1.433], [-1.7, 2.238]],
    panes: [[[-2.0, 1.38], [-1.54, 2.13], [-.9, 2.16], [-.9, 1.38]]],
  },
};

const draw = q => lod => {
  const parts = [], add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
  const box = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), m);
  const end = q.length / 2, { half, r } = q, arch = r + .09;
  const slab = (shape, h, soft, m, x = 0) => add(new T.ExtrudeGeometry(shape, {
    depth: 2 * (h - soft), bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft,
    bevelSegments: [2, 1, 1][lod], curveSegments: [8, 5, 3][lod] })
    .translate(0, 0, soft - h).rotateY(-Math.PI / 2).translate(x, 0, 0), m); // shape x becomes z

  const body = new T.Shape(), [first, ...rest] = q.nose;
  body.moveTo(...first);
  for (const point of rest) body.lineTo(...point);
  const low = first[1], tailZ = end - .04;
  body.lineTo(tailZ, low);
  for (const z of [...q.axles].reverse()) {
    const dz = Math.sqrt(arch ** 2 - (r - low) ** 2), a = Math.asin((low - r) / arch);
    body.lineTo(z + dz, low);
    body.absarc(z, r, arch, a, Math.PI - a, false);
  }
  slab(body, half, .07, paint);

  for (const s of [-1, 1]) {
    for (const pane of q.panes) {
      const shape = new T.Shape(pane.map(p => new T.Vector2(...p)));
      slab(shape, .006, 0, glass, s * (half + .002));
    }
    // A rubbing strip, door gaps and the sliding door's rail.
    box(.02, .1, q.axles[1] - q.axles[0] - 2 * arch, s * half, .56, (q.axles[0] + q.axles[1]) / 2, dark);
    const gap = q.panes[0].at(-1)[0] + .06;
    if (lod < 2) for (const z of [gap, gap + 1.25]) box(.008, q.panes[0].at(-1)[1] - .55, .012, s * (half + .001), (q.panes[0].at(-1)[1] + .55) / 2, z, black);
    // Mirrors.
    box(q.mirror - half, .05, .06, s * (q.mirror + half) / 2, 1.28, q.panes[0][0][0] + .05, black);
    box(.11, .34, .17, s * q.mirror, 1.38, q.panes[0][0][0] + .02, black);
    // Lamps.
    box(.4, .15, .1, s * (half - .27), q.lamp, -end + .05, head);
    box(.09, .08, .1, s * (half - .05), q.lamp, -end + .08, amber);
    box(.1, .5, .05, s * (half - .09), 1.05, tailZ - .005, tail);
    box(.1, .1, .05, s * (half - .09), .74, tailZ - .005, amber);
  }
  box(.82, .17, .08, 0, q.lamp, -end + .05, black); // grille
  box(2 * half - .04, .3, .16, 0, .42, -end + .08, dark); // bumpers
  box(2 * half - .04, .22, .14, 0, .42, end - .07, dark);

  // Windscreen, laid on the slope of the nose.
  const [[z0, y0], [z1, y1]] = q.screen, along = Math.hypot(z1 - z0, y1 - y0), pitch = Math.atan2(z1 - z0, y1 - y0);
  const out = [-Math.cos(pitch) * .012, Math.sin(pitch) * .012]; // along, up
  add(new T.BoxGeometry(2 * half - .22, along, .012).rotateX(pitch).translate(0, (y0 + y1) / 2 + out[1], (z0 + z1) / 2 + out[0]), glass);
  // Rear doors: a gap between them, and a window in each on the low van.
  box(.012, q.nose.at(-1)[1] - .7, .01, 0, (q.nose.at(-1)[1] + .5) / 2, tailZ, black);
  if (q.panes.length > 1) for (const s of [-1, 1]) box(half - .22, .48, .01, s * half * .46, 1.52, tailZ, glass);

  const round = [24, 16, 12][lod];
  const disc = (radius, width, x, z, m) => add(new T.CylinderGeometry(radius, radius, width, round).rotateZ(Math.PI / 2).translate(x, r, z), m);
  for (const z of q.axles) {
    box(2 * half - .6, arch * 1.5, arch * 2.1, 0, r + arch * .45, z, dark); // the well
    for (const s of [-1, 1]) {
      disc(r, .23, s * (half - .1), z, rubber);
      disc(r * .62, .02, s * (half + .02), z, alloy);
      disc(r * .2, .03, s * (half + .028), z, grey);
      if (lod === 0) for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * .4;
        box(.008, r * .14, r * .14, s * (half + .033), r + r * .42 * Math.sin(a), z + r * .42 * Math.cos(a), dark);
      }
    }
  }
  return parts;
};

for (const [name, q] of Object.entries(VANS)) write(name, draw(q), 4000);
