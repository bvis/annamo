/* Everyday private cars of our own design, sculpted here: node tools/assets/models/cars.mjs
   Writes public/models/{city,saloon,wagon,mpv}.json: a small hatchback, a saloon, an estate car and a people carrier.
   No maker's design is copied. Ahead is -z, the ground is y = 0, lengths are metres. Axles match src/traffic/rolling.js
   and the plates src/traffic/carSeats.js. */
import * as T from 'three';
import {write} from './shapes.mjs';
import {clamp, polygon, roundRect, sculpt, soften, strip} from './sculpt.mjs';

const paint = {color: '#ffffff', paint: 1, rough: .26, metal: .14};
const black = {color: '#111316', rough: .3}, dark = {color: '#222528', rough: .7}, well = {color: '#0b0c0d', rough: .95};
const glass = {color: '#10161a', rough: 10.2 / 255}, rubber = {color: '#161718', rough: .9};
const alloy = {color: '#c3c7c9', rough: .28, metal: .75}, chrome = {color: '#d5d9dc', rough: .14, metal: .9};
const head = {color: '#e4e8e6', rough: .08, metal: .45, lamp: 1}, tail = {color: '#8a1210', rough: .12, lamp: 2};
const amber = {color: '#d98a18', rough: .15}, mesh = {color: '#08090a', rough: .5, lamp: 6};

/* `shape` is the outline seen from the side, from under the nose over the roof to under the tail, as [along, up].
   `screen` and `back` are the foot and top of the windscreen and of the rear window, as [along, up]. `dlo` is the outline
   of the side windows and `pillars` where it is divided. `doors` are the places of the gaps between them.
   `lamps` are [half width, half height, height] in front and behind; `spokes` of each wheel. */
const CARS = {
  city: {
    half: .875, axles: [-1.25, 1.3], r: .31, belt: .93, lean: .27, spokes: 5,
    shape: [[-1.9, .2], [-2, .27], [-2.035, .42], [-2.03, .63], [-1.95, .74], [-1.6, .86], [-.98, 1], [-.24, 1.43], [.2, 1.48],
      [1, 1.46], [1.55, 1.37], [1.9, 1.05], [2.02, .88], [2.035, .6], [2, .3], [1.9, .2]],
    screen: [[-.98, 1], [-.24, 1.43]], back: [[1.94, 1.01], [1.57, 1.36]],
    dlo: [[-.62, 1.0], [-.04, 1.32], [.2, 1.355], [.98, 1.34], [1.36, 1.25], [1.48, 1.07]], pillars: [.3, 1.14],
    doors: [-.82, .28, 1.1], lamps: [[.15, .06, .7], [.075, .16, .86]], grille: [.3, .06, .62],
  },
  saloon: {
    half: .905, axles: [-1.38, 1.34], r: .325, belt: .91, lean: .27, spokes: 10,
    shape: [[-2.17, .2], [-2.28, .27], [-2.315, .42], [-2.31, .62], [-2.22, .73], [-1.75, .85], [-1, .97], [-.2, 1.42], [.28, 1.46],
      [.9, 1.42], [1.56, 1.13], [1.72, 1.08], [2.24, 1.04], [2.31, .92], [2.315, .55], [2.28, .3], [2.18, .2]],
    screen: [[-1, .97], [-.2, 1.42]], back: [[1.66, 1.09], [.98, 1.4]],
    dlo: [[-.65, .99], [-.02, 1.32], [.28, 1.34], [.82, 1.31], [1.26, 1.11], [1.3, 1.04]], pillars: [.22, .98],
    doors: [-.86, .2, 1.02], lamps: [[.19, .05, .7], [.2, .065, .91]], grille: [.36, .075, .62],
  },
  wagon: {
    half: .905, axles: [-1.4, 1.36], r: .325, belt: .91, lean: .25, spokes: 7,
    shape: [[-2.19, .2], [-2.3, .27], [-2.335, .42], [-2.33, .62], [-2.24, .73], [-1.77, .85], [-1.02, .97], [-.22, 1.43], [.28, 1.48],
      [1.4, 1.475], [1.98, 1.42], [2.2, 1.2], [2.31, .95], [2.34, .6], [2.3, .3], [2.2, .2]],
    screen: [[-1.02, .97], [-.22, 1.43]], back: [[2.25, 1.09], [2.03, 1.39]],
    dlo: [[-.67, .99], [-.03, 1.33], [.28, 1.355], [1.6, 1.345], [1.86, 1.29], [1.98, 1.1]], pillars: [.22, 1.26],
    doors: [-.88, .2, 1.1], lamps: [[.18, .055, .7], [.075, .17, .92]], grille: [.34, .07, .62],
  },
  mpv: {
    half: .915, axles: [-1.36, 1.38], r: .325, belt: 1.0, lean: .2, spokes: 6,
    shape: [[-2.05, .22], [-2.16, .3], [-2.19, .45], [-2.185, .68], [-2.08, .81], [-1.5, 1.04], [-.46, 1.6], [.05, 1.68],
      [1.3, 1.67], [1.88, 1.55], [2.1, 1.12], [2.18, .9], [2.19, .55], [2.15, .3], [2.05, .22]],
    screen: [[-1.5, 1.04], [-.46, 1.6]], back: [[2.11, 1.13], [1.9, 1.52]],
    dlo: [[-.98, 1.1], [-.25, 1.49], [.05, 1.54], [1.28, 1.53], [1.72, 1.44], [1.84, 1.16]], pillars: [-.62, .3, 1.28],
    doors: [-.72, .28, 1.2], lamps: [[.14, .07, .76], [.07, .2, 1.0]], grille: [.3, .055, .66],
  },
};

// Like sculpt.mjs's meet, but it stays a true distance round the edge, so a car's pillars catch the light smoothly.
const edge = (a, b, r) => Math.min(Math.max(a, b) + r, 0) + Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) - r;

function car(q) {
  const {half, r, axles, belt} = q, arch = r + .055;
  const end = Math.max(...q.shape.map(p => Math.abs(p[0])));
  const side = polygon(soften(q.shape, 3, .17));
  const fromAxle = (y, z) => Math.min(...axles.map(a => y < r ? Math.abs(z - a) : Math.hypot(y - r, z - a)));
  const rise = z => belt + .035 * z / end; // the shoulder climbs a little to the back
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const field = (x, y, z) => {
    const X = Math.abs(x), k = (X / half) ** 2, far = Math.max(0, (Math.abs(z) / end - .55) / .45);
    const outline = side(z - (z < 0 ? .1 * k * k + .06 * k : -.05 * k), y + .05 * k + .02 * k * k);
    const near = fromAxle(y, z), up = y - rise(z);
    const wide = half
      - .085 * far * far // drawn in toward nose and tail
      - .04 * smooth(-.04, .1, up) - q.lean * Math.max(0, up) // the windows stand back from the shoulder and lean in
      - .16 * Math.max(0, .62 - y) ** 2 - .035 * Math.max(0, Math.min(y, rise(z)) - .7)
      + .018 * Math.exp(-(((near - arch - .045) / .06) ** 2)); // over the wheels
    const plan = z < 0 ? edge(X - wide, -end - .002 - z, .5) : edge(X - wide, z - end - .002, .3);
    const body = edge(outline, plan, .085 + .045 * smooth(-.08, .08, up));
    return edge(body, -Math.max(near - arch, half - .34 - X), .018);
  };

  const dlo = polygon(soften(q.dlo, 2, .12));
  const beside = (p, n) => Math.max(dlo(p[2], p[1]), (.55 - Math.abs(n[0])) * .4,
    -Math.min(...q.pillars.map(z => Math.abs(p[2] - z) - .04)));
  // A pane in a sloped face: between the heights of its foot and top, inside the pillars, facing ahead or behind.
  const pane = ([foot, top], way) => (p, n) => {
    const t = clamp((p[1] - foot[1]) / (top[1] - foot[1]), 0, 1), along = foot[0] + (top[0] - foot[0]) * t;
    const margin = half - .21 - q.lean * Math.max(0, p[1] - belt);
    return Math.max(roundRect(p[0], p[1] - (foot[1] + top[1]) / 2, margin, (top[1] - foot[1]) / 2 - .025, .1),
      (.18 - way * n[2]) * .4, Math.abs(p[2] - along) - .34);
  };
  const screen = pane(q.screen, -1), rear = pane(q.back, 1);
  const onFront = (p, n) => Math.max((.15 + n[2]) * .4, p[2] + end - .75);
  const onBack = (p, n) => Math.max((.3 - n[2]) * .4, end - .55 - p[2]);
  const [[hw, hh, hy], [tw, th, ty]] = q.lamps, [gw, gh, gy] = q.grille;
  const lampAt = (p, n) => Math.max(roundRect(Math.abs(p[0]) - half + hw + .11, p[1] - hy - .22 * (Math.abs(p[0]) - half + hw + .11), hw, hh, hh * .8), onFront(p, n));
  const tailAt = (p, n) => Math.max(roundRect(Math.abs(p[0]) - half + tw + .08, p[1] - ty, tw, th, .04), onBack(p, n));
  const grilleAt = (p, n) => Math.max(roundRect(p[0], p[1] - gy, gw + (p[1] - gy) * .5, gh, gh * .7), onFront(p, n));
  const intake = (p, n) => Math.max(roundRect(p[0], p[1] - .36, .48 - (.36 - p[1]) * .6, .06, .045), onFront(p, n));

  const low = Math.min(...q.shape.map(p => p[1])), high = Math.max(...q.shape.map(p => p[1]));
  const body = sculpt(field, [-half - .07, low - .08, -end - .08], [half + .07, high + .08, end + .08], paint, [
    {make: dark, where: p => Math.min(p[1] - .31, Math.max(fromAxle(p[1], p[2]) - arch - .045, p[1] - .46))},
    {make: well, where: p => Math.max(fromAxle(p[1], p[2]) - arch - .012, half - .35 - Math.abs(p[0]))},
    {make: black, where: (p, n) => Math.max(dlo(p[2], p[1]) - .028, (.55 - Math.abs(n[0])) * .4)},
    {make: glass, where: beside},
    {make: black, where: (p, n) => Math.min(screen(p, n), rear(p, n)) - .035},
    {make: glass, where: (p, n) => Math.min(screen(p, n), rear(p, n))},
    {make: black, where: (p, n) => Math.min(lampAt(p, n) - .016, tailAt(p, n) - .014, grilleAt(p, n) - .018, intake(p, n))},
    {make: head, where: (p, n) => Math.max(lampAt(p, n), Math.abs(p[0]) - half + .17)},
    {make: amber, where: (p, n) => Math.max(lampAt(p, n), half - .17 - Math.abs(p[0]))}, // the indicator, at the outer end
    {make: tail, where: tailAt},
    {make: mesh, where: grilleAt},
  ], .02, .3); // round all over: only a real fold keeps its own sides

  const gap = (points, axis, from, width = .01) => strip(field, points, axis, from, width);
  return lod => {
    const parts = body([6400, 1750, 2000][lod]);
    const add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
    const [a, b, c] = q.doors;
    for (const s of [-1, 1]) {
      if (lod < 2) {
        const out = s * (half + .2), line = points => add(gap(points, 0, out), black);
        const sill = .37, shoulder = z => rise(z) - .005;
        line([[a, shoulder(a)], [a - .02, .62], [Math.max(a + .02, axles[0] + arch + .07), sill]]);
        line([[b, shoulder(b)], [b, sill]]);
        line([[c, shoulder(c)], [c + .02, .78], [Math.min(c, axles[1] - arch * .75), .6], [Math.min(c, axles[1] - arch - .06), sill]]);
        line([[Math.min(c, axles[1] - arch - .06), sill], [b, sill], [Math.max(a + .02, axles[0] + arch + .07), sill]]);
        for (const z of [b - .2, c - .2]) add(gap([[z, rise(z) - .14], [z + .13, rise(z) - .14]], 0, out, .032), black); // handles
      }
      // Mirrors at the foot of the windscreen.
      const z = q.dlo[0][0] + .06, y = q.dlo[0][1] + .05, x = s * (half + .085);
      const shell = new T.SphereGeometry(1, [16, 10, 8][lod], [12, 8, 6][lod]), at = shell.attributes.position;
      const soft = (v, k) => Math.sign(v) * Math.abs(v) ** k;
      for (let i = 0; i < at.count; i++) at.setXYZ(i, soft(at.getX(i), .8) * .11, soft(at.getY(i), .7) * .068, soft(at.getZ(i), .8) * .066);
      shell.computeVertexNormals();
      add(shell.translate(x, y, z), paint);
      if (lod < 2) add(new T.PlaneGeometry(.16, .09).translate(x, y, z + .067), chrome);
      add(new T.BoxGeometry(.14, .03, .06).translate(s * (half - .02), y - .05, z), black);
    }
    if (lod === 0) {
      const [z, y] = q.screen[0];
      for (const [u, v] of [[-.55, -.02], [.04, .6]]) add(gap([[u, y + .055], [v, y + .09]], 2, -end - .3, .018), black);
    }

    // Wheels: a tyre with rounded shoulders and a spoked alloy.
    const round = [28, 16, 12][lod];
    for (const z of axles) for (const s of [-1, 1]) {
      const out = s * (half - .095), R = r * .7;
      // [out from the axle, along it from the middle of the tyre]
      const lathe = (profile, m) => add(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), round)
        .rotateZ(-s * Math.PI / 2).translate(out, r, z), m);
      lathe(lod < 2
        ? [[R * .92, -.1], [r - .05, -.105], [r - .015, -.09], [r, -.062], [r, .062], [r - .015, .09], [r - .05, .105], [R + .012, .1], [R, .082]]
        : [[R, -.1], [r - .02, -.09], [r, -.05], [r, .05], [r - .02, .09], [R, .09]], rubber);
      if (lod === 2) { lathe([[R, .09], [R * .6, .085], [.001, .095]], alloy); continue; }
      lathe([[R, .082], [R * .95, .108], [R * .87, .104], [R * .83, .06]], alloy); // the lip of the rim
      lathe([[R * .84, .058], [.001, .06]], well);
      lathe([[R * .24, .06], [R * .23, .104], [R * .1, .113], [.001, .115]], alloy);
      for (let i = 0; i < q.spokes; i++) {
        const half_ = q.spokes > 8 ? .055 : .09, spoke = new T.Shape([[-half_ * .7, R * .2], [half_ * .7, R * .2], [half_, R * .86], [-half_, R * .86]]
          .map(([u, v]) => new T.Vector2(u * R * 2.2, v)));
        add(new T.ExtrudeGeometry(spoke, {depth: .022, bevelEnabled: false}).rotateZ(i * 2 * Math.PI / q.spokes)
          .rotateY(s * Math.PI / 2).translate(out + s * .075, r, z), alloy);
      }
    }
    return parts;
  };
}

for (const [name, q] of Object.entries(CARS)) write(name, car(q), 4000);
