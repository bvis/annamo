/* The two vans, sculpted here from common panel van dimensions: node tools/models/vans.mjs (needs `meshoptimizer`)
   Writes public/models/van.json (a low roof with side windows) and highVan.json (a tall box, windows at the cab only).
   Ahead is -z, the ground is y = 0, lengths are metres. Axles match src/traffic/rolling.js. */
import * as T from 'three';
import {write} from './shapes.mjs';
import {clamp, meet, polygon, roundRect, sculpt, slope, soften} from './sculpt.mjs';

const paint = {color: '#ffffff', paint: 1, rough: .28, metal: .12};
const black = {color: '#111316', rough: .3}, dark = {color: '#24272a', rough: .75}, well = {color: '#0b0c0d', rough: .95};
const glass = {color: '#10161a', rough: 10.2 / 255}, rubber = {color: '#161718', rough: .9};
const alloy = {color: '#c3c7c9', rough: .3, metal: .7}, grey = {color: '#6d7276', rough: .5, metal: .4};
const chrome = {color: '#d5d9dc', rough: .14, metal: .9};
const head = {color: '#e4e8e6', rough: .08, metal: .45, lamp: 1}, tail = {color: '#8a1210', rough: .12, lamp: 2};
const amber = {color: '#d98a18', rough: .15}, mesh = {color: '#08090a', rough: .5, lamp: 6};

/* `nose` is the outline from the foot of the front to the back of the roof, as [along, up]; `screen` the foot and top of
   the windscreen; `panes` the side windows; `lean` how far the sides above the belt come in for each metre up. */
const VANS = {
  van: {
    half: .965, length: 5.08, axles: [-1.52, 1.52], r: .344, mirror: 1.19, lamp: .86, lean: .12,
    nose: [[-2.46, .3], [-2.54, .46], [-2.54, .8], [-2.44, .99], [-1.74, 1.18], [-.92, 1.91], [-.55, 1.99], [2.4, 2.0], [2.53, 1.82], [2.54, .5], [2.46, .3]],
    screen: [1.215, 1.85], cab: -.3,
    panes: [[[-1.5, 1.24], [-.88, 1.79], [-.36, 1.82], [-.36, 1.24]],
      [[-.22, 1.24], [-.22, 1.82], [1.02, 1.82], [1.02, 1.24]], [[1.14, 1.24], [1.14, 1.82], [2.3, 1.8], [2.32, 1.24]]],
  },
  highVan: {
    half: 1.0, length: 5.95, axles: [-1.914, 1.747], r: .4, mirror: 1.16, lamp: .94, lean: .05,
    nose: [[-2.88, .34], [-2.97, .52], [-2.97, .96], [-2.86, 1.16], [-2.28, 1.34], [-1.66, 2.3], [-1.2, 2.6], [2.86, 2.62], [2.975, 2.46], [2.975, .52], [2.9, .34]],
    screen: [1.43, 2.24], cab: -.72,
    panes: [[[-2.06, 1.39], [-1.57, 2.14], [-.9, 2.17], [-.9, 1.39]]],
  },
};

function van(q) {
  const {half, r, axles} = q, end = q.length / 2, arch = r + .075, belt = q.screen[0];
  const side = polygon(soften(q.nose, 3, .16));
  const fromAxle = (y, z) => Math.min(...axles.map(a => y < r ? Math.abs(z - a) : Math.hypot(y - r, z - a)));
  const field = (x, y, z) => {
    const X = Math.abs(x), k = (X / half) ** 2;
    // Seen from above the front is a broad curve and the roof a little crowned.
    const outline = side(z - (z < 0 ? .13 * k * k + .05 * k : -.025 * k), y + .035 * k);
    const near = fromAxle(y, z);
    let wide = half - q.lean * Math.max(0, y - belt) - .12 * Math.max(0, .62 - y) ** 1.5
      + .022 * Math.exp(-(((near - arch - .035) / .045) ** 2)) // lips over the wheels
      - .011 * Math.exp(-(((y - belt + .2) / .028) ** 2)); // a crease below the windows
    // The corners, seen from above: round at the nose, tight at the back.
    const plan = z < 0 ? meet(X - wide, -end - .01 - z, .42) : meet(X - wide, z - end - .01, .14);
    const body = meet(outline, plan, y > belt ? .17 : .09);
    const cut = Math.max(near - arch, half - .36 - X);
    return meet(body, -cut, .02);
  };

  const panes = q.panes.map(p => polygon(soften(p, 3, .14)));
  const beside = (p, n) => Math.max(Math.min(...panes.map(f => f(p[2], p[1]))), (.6 - Math.abs(n[0])) * .5);
  const windscreen = (p, n) => Math.max(
    roundRect(p[0], p[1] - (q.screen[0] + q.screen[1]) / 2, half - .13 - (p[1] - q.screen[0]) * q.lean, (q.screen[1] - q.screen[0]) / 2, .14),
    (.3 + n[2]) * .5, p[2] - q.cab - .2);
  const behind = (p, n) => q.panes.length > 1
    ? Math.max(roundRect(Math.abs(p[0]) - half * .43, p[1] - 1.52, half * .33, .24, .07), (.7 - n[2]) * .5) : 1;
  const onFront = (p, n) => Math.max((.25 + n[2]) * .5, p[2] + end - .7);
  const onBack = (p, n) => Math.max((.55 - n[2]) * .5, end - .5 - p[2]);
  const lampAt = (p, n) => Math.max(roundRect(Math.abs(p[0]) - half + .27, p[1] - q.lamp - .25 * (Math.abs(p[0]) - half + .27), .17, .072, .055), onFront(p, n));
  const tailAt = (p, n) => Math.max(roundRect(Math.abs(p[0]) - half + .13, p[1] - 1.02, .062, .29, .045), onBack(p, n));
  const grilleAt = (p, n) => Math.max(roundRect(p[0], p[1] - q.lamp + .04, .43 + (p[1] - q.lamp) * .3, .115, .05), onFront(p, n));
  const bumper = p => Math.max(p[1] - .6, Math.min(p[2] + end - .42, end - .3 - p[2]));
  const under = p => fromAxle(p[1], p[2]) - arch - .075;

  const body = sculpt(field, [-half - .08, .2, -end - .1], [half + .08, Math.max(...q.nose.map(p => p[1])) + .08, end + .1], paint, [
    {make: dark, where: p => Math.min(p[1] - .43, bumper(p))},
    {make: dark, where: under},
    {make: well, where: p => Math.max(fromAxle(p[1], p[2]) - arch - .014, half - .37 - Math.abs(p[0]))},
    {make: black, where: (p, n) => beside(p, n) - .035},
    {make: glass, where: beside},
    {make: black, where: (p, n) => windscreen(p, n) - .04},
    {make: glass, where: windscreen},
    {make: black, where: (p, n) => behind(p, n) - .03},
    {make: glass, where: behind},
    {make: black, where: (p, n) => Math.min(lampAt(p, n) - .022, tailAt(p, n) - .018, grilleAt(p, n) - .022)},
    {make: head, where: (p, n) => Math.max(lampAt(p, n), half - .37 - Math.abs(p[0]) + (p[1] - q.lamp) * .4)},
    {make: amber, where: (p, n) => Math.max(lampAt(p, n), Math.abs(p[0]) - half + .37 - (p[1] - q.lamp) * .4)},
    {make: tail, where: tailAt},
    {make: amber, where: (p, n) => Math.max(tailAt(p, n), Math.abs(p[1] - .87) - .06)},
    {make: mesh, where: grilleAt},
    {make: chrome, where: (p, n) => Math.max(Math.hypot(p[0], p[1] - q.lamp + .02) - .065, onFront(p, n))},
  ]);

  // Where the surface is, coming in from one side, from ahead or from behind.
  const reach = (axis, from, to, at) => {
    let a = from, b = to;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2, p = [...at]; p[axis] = m;
      if (field(...p) > 0) a = m; else b = m;
    }
    const p = [...at]; p[axis] = a;
    return p;
  };
  // A thin strip lying on the surface: door gaps, the sliding door's rail, wipers.
  const strip = (points, axis, from, width) => {
    const at = [], way = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .09);
      for (let j = i ? 1 : 0; j <= steps; j++) at.push([a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps]);
    }
    for (let i = 0; i < at.length; i++) {
      const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      way.push([-(b[1] - a[1]) / l * width / 2, (b[0] - a[0]) / l * width / 2]);
    }
    const [u, v] = [[2, 1], [0, 2], [0, 1]][axis];
    const spot = (s, t) => {
      const p = [0, 0, 0];
      p[u] = at[s][0] + way[s][0] * t; p[v] = at[s][1] + way[s][1] * t;
      const hit = reach(axis, from, axis === 0 ? 0 : axis === 2 ? 0 : from, p), n = slope(field, hit);
      return {p: hit.map((x, d) => x + n[d] * .004), n};
    };
    const P = [], N = [];
    for (let s = 0; s + 1 < at.length; s++) {
      const [a, b, c, d] = [spot(s, -1), spot(s, 1), spot(s + 1, -1), spot(s + 1, 1)];
      const face = new T.Vector3(...b.p).sub(new T.Vector3(...a.p)).cross(new T.Vector3(...c.p).sub(new T.Vector3(...a.p)));
      const order = face.dot(new T.Vector3(...a.n)) > 0 ? [a, b, c, c, b, d] : [a, c, b, c, d, b];
      for (const k of order) { P.push(...k.p); N.push(...k.n); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    return g;
  };

  return lod => {
    const parts = body([7600, 2100, 900][lod]);
    const add = (g, m) => parts.push([g.index ? g.toNonIndexed() : g, m]);
    const round = [28, 16, 12][lod];
    const top = q.panes[0].at(-1)[0] + .07, rail = q.panes.length > 1 ? 1.02 : q.panes[0].at(-1)[0] + 1.35;
    for (const s of [-1, 1]) {
      if (lod < 2) {
        const gap = points => add(strip(points, 0, s * (half + .2), .011), black);
        const a = axles[0];
        gap([[a + arch + .09, .46], [a + arch + .05, r + .12], [a + .25, r + arch + .09], [a - .02, 1.02], [q.panes[0][0][0] - .06, q.panes[0][0][1] - .04]]); // front door, round the wheel
        gap([[top, q.panes[0][2][1] + .05], [top, .46], [axles[0] + arch + .09, .46]]);
        gap([[top + rail + .15, q.panes[0][2][1] + .05], [top + rail + .15, .46], [top, .46]]); // sliding door
        add(strip([[top + .12, 1.1], [Math.min(top + rail + 1.0, axles[1] + .5), 1.1]], 0, s * (half + .2), .03), dark);
        for (const z of [-.62, top + .14]) add(strip([[z, 1.04], [z + .15, 1.04]], 0, s * (half + .2), .04), black); // handles
      }
      // Mirrors: a rounded housing on a short arm, its glass looking back.
      const z = q.panes[0][0][0] + .05, x = s * (q.mirror - .02);
      const shell = new T.SphereGeometry(1, [16, 10, 8][lod], [12, 8, 6][lod]), at = shell.attributes.position;
      const soft = (v, k) => Math.sign(v) * Math.abs(v) ** k;
      for (let i = 0; i < at.count; i++) at.setXYZ(i, soft(at.getX(i), .65) * .075, soft(at.getY(i), .5) * .17, soft(at.getZ(i), .65) * .085);
      shell.computeVertexNormals();
      add(shell.translate(x, 1.4, z), black);
      add(new T.PlaneGeometry(.11, .27).translate(x, 1.4, z + .086), chrome);
      add(new T.CylinderGeometry(.024, .03, q.mirror - half + .02, 8).rotateZ(Math.PI / 2).translate(s * (q.mirror + half - .09) / 2, 1.3, z), black);
    }
    // Windscreen wipers, and the gap between the back doors.
    if (lod === 0) for (const [a, b] of [[-.62, .0], [.02, .62]]) add(strip([[a, q.screen[0] + .05], [b, q.screen[0] + .15]], 2, -end - .3, .022), black);
    if (lod < 2) {
      add(strip([[0, .62], [0, q.nose.at(-3)[1] - .12]], 2, end + .3, .012), black);
      for (const s of [-1, 1]) add(strip([[s * .07, 1.12], [s * .07, 1.24]], 2, end + .3, .03), black);
    }

    // Wheels: a tyre with rounded shoulders, a dished steel wheel and its slots.
    const lathe = (profile, x, z, s, m) => add(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), round)
      .rotateZ(-s * Math.PI / 2).translate(x, r, z), m);
    const flat = (g, x, y, z, s, m) => add(g.rotateY(s * Math.PI / 2).translate(x, y, z), m);
    for (const z of axles) for (const s of [-1, 1]) {
      const out = s * (half - .1), R = r * .68;
      // [out from the axle, along it from the middle of the tyre]
      lathe(lod < 2
        ? [[R * .9, -.11], [r - .06, -.115], [r - .02, -.1], [r, -.07], [r, .07], [r - .02, .1], [r - .06, .115], [R + .015, .11], [R, .09]]
        : [[R, -.11], [r - .02, -.1], [r, -.06], [r, .06], [r - .02, .1], [R, .1]], out, z, s, rubber);
      lathe(lod < 2 ? [[R, .09], [R * .96, .108], [R * .84, .1], [R * .7, .075], [R * .36, .09], [R * .3, .12], [.001, .128]] : [[R, .09], [R * .6, .08], [.001, .12]], out, z, s, alloy);
      if (lod === 0) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, slot = new T.CircleGeometry(R * .11, 10).scale(.75, 1.1, 1).rotateZ(a - Math.PI / 2);
        flat(slot, out + s * .093, r + R * .55 * Math.sin(a), z - s * R * .55 * Math.cos(a), s, well);
      }
      if (lod === 0) for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        flat(new T.CircleGeometry(.012, 6), out + s * .133, r + R * .2 * Math.sin(a), z + R * .2 * Math.cos(a), s, grey);
      }
    }
    return parts;
  };
}

for (const [name, q] of Object.entries(VANS)) write(name, van(q), 4000);
