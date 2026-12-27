/* The 12 m and the articulated 18 m city bus, drawn here from common low-floor dimensions: node tools/models/bus.mjs
   Writes public/models/cityBus.json and bendy.json in the same form as convert.mjs. Ahead is -z, the ground is y = 0, lengths are metres.
   The doors, windscreen, stripes, destination board and plates are fitted on top by src/busKit.js. */
import * as T from 'three';
import {write} from './shapes.mjs';

const FINE = 4000, R = .48, AXLES = [-3.333, 3.01], ARCH = .58, SIDE = 1.28, GLASS = 10.2 / 255;
const paint = { color: '#ffffff', paint: 1, rough: .3, metal: .1 };
const white = { color: '#e6e7e2', rough: .4 }, black = { color: '#15181b', rough: .35 };
const dark = { color: '#26292c', rough: .8 }, grey = { color: '#8b9093', rough: .55, metal: .2 };
const glass = { color: '#10161a', rough: GLASS }, rubber = { color: '#1d1e20', rough: .85 };
const alloy = { color: '#b4b8ba', rough: .35, metal: .55 };
const head = { color: '#e4e8e6', rough: .12, metal: .3, lamp: 1 }, tail = { color: '#8a1210', rough: .15, lamp: 2 };
const amber = { color: '#d98a18', rough: .2 };

function build(lod) {
  const parts = [], add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
  const box = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), m);
  // A side outline carried across the width, with softened edges.
  const slab = (shape, half, soft, m) => add(new T.ExtrudeGeometry(shape, {
    depth: 2 * (half - soft), bevelThickness: soft, bevelSize: soft, bevelOffset: -soft,
    bevelSegments: [2, 1, 1][lod], curveSegments: [8, 5, 3][lod] })
    .translate(0, 0, soft - half).rotateY(-Math.PI / 2), m); // shape x becomes z
  const arches = s => {
    for (const z of AXLES) {
      const low = .34, dz = Math.sqrt(ARCH ** 2 - (R - low) ** 2), a = Math.asin((low - R) / ARCH);
      s.lineTo(z - dz, low);
      s.absarc(z, R, ARCH, Math.PI - a, a, true);
    }
  };
  // Painted lower body, up to the sill of the windows.
  const skirt = new T.Shape();
  skirt.moveTo(-5.92, .34);
  arches(skirt);
  skirt.lineTo(5.92, .34); skirt.lineTo(5.92, 1.3); skirt.lineTo(-5.92, 1.3);
  slab(skirt, SIDE, .045, paint);
  // Dark window storey, set a little in, and the white roof that closes it.
  const storey = new T.Shape();
  storey.moveTo(-5.913, 1.28); storey.lineTo(5.91, 1.28); storey.lineTo(5.9, 2.76); storey.lineTo(-5.913, 2.76);
  slab(storey, SIDE - .015, .03, black);
  const roof = new T.Shape();
  roof.moveTo(-5.915, 2.74); roof.lineTo(5.92, 2.74);
  roof.quadraticCurveTo(5.92, 3.08, 5.66, 3.08); roof.lineTo(-5.55, 3.08);
  roof.quadraticCurveTo(-5.9, 3.06, -5.915, 2.74);
  slab(roof, SIDE, .1, white);
  // Side windows between the pillars.
  for (const s of [-1, 1]) {
    // The kerb side leaves room for the two doors; the other is glazed all along.
    for (const [a, b] of s > 0 ? [[-4.3, -1.1], [.35, 5.5]] : [[-5.55, -4.3], [-4.3, -1.1], [-1.1, .35], [.35, 5.5]]) {
      const n = Math.round((b - a) / 1.3), w = (b - a) / n;
      for (let i = 0; i < n; i++) box(.02, 1.28, w - .09, s * (SIDE - .008), 1.99, a + (i + .5) * w, glass);
    }
    box(.02, 1.28, .16, s * (SIDE - .008), 1.99, -5.72, glass);
    box(.02, .09, 11.3, s * SIDE, .42, .05, dark); // rubbing strip
    for (const z of [-5.55, -2.3, 1.1, 5.5]) box(.014, .07, .14, s * (SIDE + .004), .72, z, amber);
    // Mirrors on their arms, ahead of the front corners.
    box(.3, .05, .05, s * 1.34, 2.72, -5.9, black);
    box(.05, .34, .05, s * 1.47, 2.57, -5.99, black);
    box(.12, .42, .16, s * 1.49, 2.22, -6.02, black);
    // Lamps: two in front, a column behind.
    box(.36, .14, .05, s * .88, .72, -5.925, head);
    box(.1, .06, .052, s * 1.06, .86, -5.925, amber);
    box(.12, .3, .05, s * 1.1, 1.13, 5.93, tail);
    box(.12, .12, .05, s * 1.1, .86, 5.93, amber);
  }
  box(2.24, 1.5, .02, 0, 1.94, -5.912, black); // windscreen surround
  box(2.56, .2, .16, 0, .44, -5.91, dark);
  box(2.56, .2, .16, 0, .44, 5.9, dark);
  box(2.05, .72, .03, 0, 2.2, 5.915, glass);
  box(1.6, .5, .02, 0, .9, 5.925, dark); // engine hatch
  // Equipment on the roof.
  box(2.05, .22, 2.7, 0, 3.19, -2.6, grey);
  box(1.9, .24, 3.4, 0, 3.2, 1.55, white);
  box(1.6, .14, .9, 0, 3.14, 4.6, grey);
  if (lod < 2) for (const z of [-3.3, -2.6, -1.9]) box(1.5, .025, .42, 0, 3.308, z, dark);
  // The wells behind the arches, then the wheels.
  for (const z of AXLES) box(1.9, .76, 1.22, 0, .74, z, dark);
  const round = [24, 16, 12][lod];
  const disc = (r, width, x, z, m) => add(new T.CylinderGeometry(r, r, width, round).rotateZ(Math.PI / 2).translate(x, R, z), m);
  for (const z of AXLES) for (const s of [-1, 1]) {
    disc(R, .3, s * 1.1, z, rubber);
    disc(.29, .03, s * 1.256, z, alloy);
    disc(.11, .06, s * 1.262, z, grey);
    if (lod === 0) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      box(.012, .07, .07, s * 1.274, R + .2 * Math.sin(a), z + .2 * Math.cos(a), dark);
    }
  }
  return parts;
}

// The 18 m bus. src/busKit.js moves it 3 m back, so that the joint lies at z = 3.535.
function buildBendy(lod) {
  const parts = [], add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
  const box = (w, h, d, x, y, z, m) => add(new T.BoxGeometry(w, h, d).translate(x, y, z - 3), m);
  const half = 1.235, soft = .045;
  const slab = (shape, h, r, m) => add(new T.ExtrudeGeometry(shape, {
    depth: 2 * (h - r), bevelThickness: r, bevelSize: r, bevelOffset: -r,
    bevelSegments: [2, 1, 1][lod], curveSegments: [8, 5, 3][lod] })
    .translate(0, 0, r - h).rotateY(-Math.PI / 2).translate(0, 0, -3), m);
  const [front, mid, rear] = [-3.29, 1.81, 8.58].map(z => z + 0);
  for (const [a, b, axles] of [[-5.92, 2.78, [front, mid]], [4.29, 11.98, [rear]]]) {
    const skirt = new T.Shape();
    skirt.moveTo(a, .34);
    for (const z of axles) {
      const dz = Math.sqrt(ARCH ** 2 - .14 ** 2), t = Math.asin(-.14 / ARCH);
      skirt.lineTo(z - dz, .34);
      skirt.absarc(z, .47, ARCH, Math.PI - t, t, true);
    }
    skirt.lineTo(b, .34); skirt.lineTo(b, 1.24); skirt.lineTo(a, 1.24);
    slab(skirt, half, soft, paint);
    const storey = new T.Shape();
    storey.moveTo(a + .007, 1.22); storey.lineTo(b - .01, 1.22); storey.lineTo(b - .015, 2.66); storey.lineTo(a + .007, 2.66);
    slab(storey, half - .015, .03, black);
    const roof = new T.Shape();
    roof.moveTo(a + .005, 2.64); roof.lineTo(b, 2.64);
    roof.quadraticCurveTo(b, 2.93, b - .25, 2.93); roof.lineTo(a + .35, 2.93);
    roof.quadraticCurveTo(a + .02, 2.91, a + .005, 2.64);
    slab(roof, half, .1, white);
    for (const z of axles) {
      box(1.82, .72, 1.22, 0, .72, z, dark);
      wheels(add, lod, z === front ? .46 : .47, z - 3);
    }
  }
  // Glass: all along the kerbless side, between the doors on the other. The pillars come from busKit.js.
  for (const s of [-1, 1]) for (const [a, b] of s > 0 ? [[-4.25, -.42], [.85, 2.77], [4.3, 6.39], [7.65, 9.52], [10.78, 11.67]] : [[-5.55, 2.77], [4.3, 11.67]])
    box(.02, 1.34, b - a, s * (half - .008), 1.94, (a + b) / 2, glass);
  // The bellows, in narrow folds so that they bend evenly.
  const folds = [10, 8, 6][lod], step = (4.29 - 2.78) / folds;
  for (let i = 0; i < folds; i++) {
    const z = 2.78 + (i + .5) * step, deep = i % 2 ? .05 : 0;
    box(2.4 - 2 * deep, 2.5 - deep, step + .002, 0, 1.65, z, i % 2 ? dark : black);
    box(2.3, .12, step + .002, 0, 2.93, z, dark);
  }
  box(2.14, 1.42, .02, 0, 1.92, -5.915, glass); // windscreen
  box(2.24, .5, .02, 0, 2.6, -5.905, black);
  for (const s of [-1, 1]) {
    box(.34, .14, .05, s * .86, .72, -5.925, head);
    box(.1, .06, .052, s * 1.03, .86, -5.925, amber);
    box(.12, .3, .05, s * 1.06, 1.13, 11.99, tail);
    box(.3, .05, .05, s * 1.3, 2.56, -5.9, black);
    box(.05, .34, .05, s * 1.42, 2.41, -5.99, black);
    box(.1, .4, .16, s * 1.43, 2.08, -6.02, black);
    for (const z of [-5.55, -2.2, 1.1, 5.2, 11.5]) box(.014, .07, .14, s * (half + .004), .72, z, amber);
  }
  box(2.46, .2, .16, 0, .44, -5.91, dark);
  box(2.46, .2, .16, 0, .44, 11.96, dark);
  box(1.95, .68, .03, 0, 2.05, 11.975, glass);
  box(1.55, .5, .02, 0, .86, 11.985, dark);
  box(1.95, .12, 3.4, 0, 2.98, -1.5, grey);
  box(1.8, .13, 2.6, 0, 2.985, 6, white);
  box(1.6, .1, 1.2, 0, 2.97, 10.3, grey);
  return parts;
}

function wheels(add, lod, r, z) {
  const round = [24, 16, 12][lod];
  const disc = (q, width, x, m) => add(new T.CylinderGeometry(q, q, width, round).rotateZ(Math.PI / 2).translate(x, r, z), m);
  for (const s of [-1, 1]) {
    disc(r, .3, s * 1.06, rubber);
    disc(r * .6, .03, s * 1.216, alloy);
    disc(.11, .06, s * 1.222, grey);
    if (lod === 0) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      add(new T.BoxGeometry(.012, .07, .07).translate(s * 1.234, r + .2 * Math.sin(a), z + .2 * Math.cos(a)), dark);
    }
  }
}

write('cityBus', build, FINE);
write('bendy', buildBendy, 3000); // a coarser grid, to reach 9 m either way
