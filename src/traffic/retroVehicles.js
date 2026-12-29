/* Vehicles for the 1990s look: each a handful of flat pieces, after the models they stand in for. The sizes, the wheels
   and the places where one sits are theirs, so everything that drives them works as before. The front looks to -z. */
import { THREE, merge, tint, box, rod } from '../shared/util.js';
import { axes as AXLES } from './rolling.js';
import { PLATES } from './carSeats.js';

const DARK = '#17181a', GLAZE = '#1d2c38', TRIM = '#2a2d31', HUB = '#a7abae';
const HEAD = '#f4f1dc', TAIL = '#c4161c';

/** A side view drawn out to a width; `pts` are [along, height]. */
export const prism = (pts, width, color) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: width, bevelEnabled: false });
  return tint(g.translate(0, 0, -width / 2).rotateY(-Math.PI / 2), color);
};
/** An eight-cornered wheel and its hub, all of it within `r` of its axle so that it turns as one. */
const wheel = (x, y, z, r, wide) => {
  const side = Math.sign(x) || 1, round = g => g.rotateZ(Math.PI / 2).translate(x, y, z);
  return [tint(round(new THREE.CylinderGeometry(r, r, wide, 8)), DARK),
    tint(round(new THREE.CylinderGeometry(r * .55, r * .55, .02, 6)).translate(side * wide / 2, 0, 0), HUB)];
};

/** The parts of a vehicle by what they are made of. */
function maker({ dress, join }) {
  const parts = { paint: [], fix: [], glass: [], white: [], red: [] };
  return Object.assign(parts, { done(glassRough = .22) {
    const all = [];
    for (const g of parts.glass) all.push(dress(g, { rough: glassRough }));
    for (const g of parts.paint) all.push(dress(g, { paint: 1, rough: .3, metal: .1 }));
    for (const g of parts.fix) all.push(dress(g, { rough: .5 }));
    for (const g of parts.white) all.push(dress(g, { rough: .2, lamp: 1 }));
    for (const g of parts.red) all.push(dress(g, { rough: .2, lamp: 2 }));
    return join(all);
  } });
}

const SHAPES = {
  sedan: { hood: 1.1, belt: .93, tail: .55 }, quatre: { hood: .7, belt: .89, tail: .45 }, alto: { hood: .7, tail: .1 }, fiat5: { hood: .6, tail: .15, open: true },
  deux: { hood: .9, tail: .3 }, q3: { belt: .95, tail: .2 }, tesla: { belt: 1, tail: .2 }, kombi: { hood: .3, belt: 1, tail: .05 },
  van: { hood: .8, belt: 1.05, tail: .1, van: true }, highVan: { hood: .93, belt: 1.28, tail: .12, van: true }, coupe: { hood: 1.25, belt: .87, tail: .58 },
  estate: { hood: 1.02, belt: .89, tail: .14 }, city: { hood: .95, belt: .95, tail: .14 }, saloon: { hood: 1.25, belt: .92, tail: .55 },
  wagon: { hood: 1.25, belt: .92, tail: .12 }, mpv: { hood: .75, belt: 1.02, tail: .14 }
};

function car(name, { l, h, w }, tools) {
  const { hood = .95, tail = .35, belt = .88, van = false, open = false } = SHAPES[name];
  const m = maker(tools), W = Math.min(w, 1.95) - .1, a = -l / 2, e = l / 2, B = belt + .05, x = W / 2;
  const nose = [[a - .02, .58], [a + .12, belt - .16], [a + hood, B]];
  if (open) { // one sits in this one and looks out, so nothing may lie across the cabin
    m.paint.push(prism([[a, .25], [-.66, .25], [-.66, B], ...nose.toReversed()], W, '#fff'), prism([[1.1, .25], [e, .25], [e + .02, .62], [e, B], [1.1, B]], W, '#fff'));
    for (const s of [-1, 1]) m.paint.push(box(.07, B - .25, 1.76, s * (x - .035), (B + .25) / 2, .22, '#fff'));
  } else m.paint.push(prism([[a, .25], [e, .25], [e + .02, .62], [e, B], ...nose.toReversed()], W, '#fff'));
  // the greenhouse: foot and top of the windscreen, top and foot of the rear window
  const f0 = a + hood - .1, f1 = a + hood + (van ? .4 : .65), r1 = e - tail - (van ? 0 : .38), r0 = e - (van ? .03 : Math.max(.04, tail - .3)), top = h - .07;
  m.glass.push(prism([[f0, B], [f1, top], [r1, top], [r0, B]], W - .16, GLAZE));
  m.paint.push(prism([[f1 - .05, top], [f1 + .08, h + .02], [r1 - .08, h + .02], [r1 + .05, top]], W - .14, '#fff'));
  const mid = (f1 + r1) / 2;
  for (const s of [-1, 1]) {
    const X = s * (W / 2 - .085);
    for (const [from, to] of [[f0, f1], [mid, mid], [r0, r1]]) m.paint.push(rod([X, B, from], [X, top + .02, to], .04, '#fff', .04, 4));
    m.fix.push(box(.14, .1, .08, s * (x + .06), B + .08, f0 + .12, TRIM));
    m.white.push(box(.32, .13, .04, s * (x - .24), .66, a - .01, HEAD));
    m.red.push(box(.2, .16, .04, s * (x - .16), .76, e + .02, TAIL));
    const [[fy, fz], [ry, rz]] = AXLES[name];
    for (const [y, z] of [[fy, fz], [ry, rz]]) m.fix.push(...wheel(s * (x - .08), y, z, y, .2));
  }
  if (van) m.paint.push(box(W - .12, top - B, r0 - (a + hood + 1.15), 0, (top + B) / 2, (r0 + a + hood + 1.15) / 2, '#fff'));
  m.fix.push(box(W - .2, .16, .08, 0, .38, a, TRIM), box(W - .2, .16, .08, 0, .38, e, TRIM));
  return m.done(name === 'fiat5' ? tools.glass : .22); // seen through from inside
}

function coach(flex, tools) {
  const m = maker(tools), w = flex ? 1.245 : 1.291, roof = flex ? 3 : 3.08, sill = 1.22, head = roof - .36;
  // the long one is built about its second section, and bends between these places
  const shift = flex ? 3 : 0, parts = flex ? [[-5.98, -2.5], [-2.5, 1], [1, 2.76], [2.76, 3.5], [3.5, 4.31], [4.31, 8], [8, 11.9]] : [[-5.98, 5.99]];
  for (const [a, b] of parts) {
    const joint = a >= 2.7 && b <= 4.4, z = (a + b) / 2 - shift, len = b - a, color = joint ? DARK : '#fff', list = joint ? m.fix : m.paint;
    list.push(box(2 * w - .03, sill - .3, len, 0, (sill + .3) / 2, z, color), box(2 * w - .03, roof - head, len, 0, (roof + head) / 2, z, color));
    for (const s of [-1, 1]) {
      (joint ? m.fix : m.glass).push(box(.02, head - sill, len, s * (w - .02), (head + sill) / 2, z, joint ? DARK : GLAZE));
      if (!joint) for (let k = 1.5; k < len - .5; k += 1.5) m.paint.push(box(.04, head - sill, .1, s * (w - .012), (head + sill) / 2, a + k - shift, '#fff'));
    }
  }
  const front = -5.98 - shift, rear = (flex ? 11.9 : 5.99) - shift;
  m.glass.push(box(2 * w - .12, head - sill + .35, .02, 0, (head + sill - .35) / 2, front + .02, GLAZE));
  m.paint.push(box(2 * w - .03, head - sill, .06, 0, (head + sill) / 2, rear - .03, '#fff'));
  for (const s of [-1, 1]) {
    m.white.push(box(.3, .14, .04, s * (w - .3), .68, front, HEAD));
    m.red.push(box(.16, .3, .04, s * (w - .22), .85, rear, TAIL));
    for (const [y, z] of AXLES[flex ? 'bendy' : 'bus']) m.fix.push(...wheel(s * (w - .15), y, z - shift, y, .3));
  }
  return m.done(tools.glass); // the riders show through
}

/* The motorbikes: two wheels, which the game turns by themselves, and the rest. */
function motorbike(name, naked, tools) {
  const [[fy, fz], [ry, rz]] = AXLES[name];
  const one = (y, z, wide) => { const m = maker(tools); m.fix.push(...wheel(.001, y, z, y, wide)); return m.done(); };
  const m = maker(tools);
  m.paint.push(prism([[-.42, .62], [-.2, .98], [.08, .96], [.2, .76], [.02, .45], [-.3, .45]], .28, '#fff'), // tank and flank
    prism([[.45, .72], [.82, .9], [.78, .97], [.4, .84]], .22, '#fff')); // tail
  if (!naked) m.paint.push(prism([[-.78, .66], [-.55, 1.08], [-.35, 1], [-.22, .4], [-.5, .35]], .42, '#fff'));
  m.fix.push(prism([[-.3, .25], [.2, .25], [.28, .55], [-.3, .55]], .24, TRIM), prism([[.1, .76], [.5, .72], [.5, .82], [.12, .84]], .2, DARK),
    rod([0, fy, fz], [0, 1, -.42], .045, TRIM, .045, 4), rod([0, ry, rz], [0, .5, .1], .05, TRIM, .05, 4), rod([-.33, naked ? 1.01 : .99, -.36], [.33, naked ? 1.01 : .99, -.36], .022, DARK, .022, 4));
  m.white.push(box(.18, .13, .07, 0, .92, naked ? -.52 : -.66, HEAD));
  m.red.push(box(.13, .07, .04, 0, .9, .83, TAIL));
  return [one(fy, fz, .11), one(ry, rz, .15), m.done()];
}

/* The scooter in the parts of the real model: the bar and fork which steer, the stand, and the body. */
function scooter(tools) {
  const bar = maker(tools), body = maker(tools), stand = maker(tools);
  bar.paint.push(prism([[-.87, .36], [-.83, .47], [-.66, .53], [-.49, .45], [-.47, .37], [-.66, .44]], .2, '#fff'), // front mudguard
    rod([0, .42, -.6], [0, .9, -.33], .07, '#fff', .055, 4), prism([[-.4, .86], [-.36, .96], [-.25, .95], [-.23, .89]], .15, '#fff')); // neck and headset
  bar.fix.push(rod([-.29, .938, -.27], [.29, .938, -.27], .016, HUB, .016, 4),
    ...[-1, 1].map(s => rod([s * .25, .938, -.25], [s * .355, .938, -.24], .025, DARK, .025, 4)));
  bar.white.push(box(.13, .09, .04, 0, .925, -.43, HEAD));
  body.paint.push(prism([[-.52, .2], [-.42, .2], [-.26, .82], [-.34, .84]], .46, '#fff'), // legshield
    box(.4, .06, .46, 0, .2, -.21, '#fff'), // floor
    prism([[-.02, .2], [.2, .2], [.3, .46], [.76, .46], [.9, .46], [.8, .66], [.05, .64]], .34, '#fff'));
  for (const s of [-1, 1]) body.paint.push(prism([[.28, .46], [.36, .34], [.76, .34], [.88, .48], [.74, .62], [.34, .6]], .12, '#fff').translate(s * .2, 0, 0)); // the cowls
  body.fix.push(prism([[.04, .64], [.56, .66], [.54, .75], [.3, .74], [.08, .71]], .24, DARK), box(.34, .03, .4, 0, .24, -.21, TRIM));
  body.red.push(box(.1, .09, .04, 0, .56, .89, TAIL));
  for (const s of [-1, 1]) stand.fix.push(rod([s * .08, .2, .05], [s * .17, .01, .1], .016, TRIM, .016, 4));
  return [null, null, bar.done(), stand.done(), body.done()];
}

/** Puts plain vehicles in the place of every loaded model. */
export function blockify(MODELS, tools) {
  for (const name in PLATES) delete PLATES[name]; // they were measured on the real bodies
  const make = {
    cityBus: m => [coach(false, tools)], bendy: m => [coach(true, tools)], vrx: () => motorbike('vrx', false, tools), roadster: () => motorbike('roadster', true, tools), vespa: () => scooter(tools)
  };
  for (const [name, model] of Object.entries(MODELS)) {
    if (!make[name] && !SHAPES[name]) continue;
    const parts = make[name] ? make[name](model) : [car(name, model, tools)];
    // Every distance its own copy: some are moved in place.
    model.lods = model.lods.map(() => parts.map(g => g?.clone() ?? null));
  }
}

/* The tram's three kinds of section. `pane` says what a face is, as in the real model: 0 plain, 1 glass, 2 painted in the
   livery, 3 a lamp. */
function section(list) {
  const geos = list.map(([g, pane]) => {
    g = g.index ? g.toNonIndexed() : g;
    g.setAttribute('pane', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(pane), 1));
    return g;
  });
  const g = merge(geos);
  g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
function tramSection(part) {
  const cab = part === 'cab', a = cab ? -3.4 : part === 'door' ? -2.83 : -2.09, e = cab ? 5.03 : -a, list = [];
  const low = cab ? [[-3.25, .15], [e, .15], [e, 1.25], [a, 1.25], [a, .8]] : [[a, .15], [e, .15], [e, 1.25], [a, 1.25]];
  const band = cab ? [[-3.38, 1.25], [e, 1.25], [e, 2.6], [-2.7, 2.6]] : [[a, 1.25], [e, 1.25], [e, 2.6], [a, 2.6]];
  const top = cab ? [[-2.7, 2.6], [e, 2.6], [e, 3.2], [-2.1, 3.2], [-2.55, 2.95]] : [[a, 2.6], [e, 2.6], [e, 3.2], [a, 3.2]];
  list.push([prism(low, 2.58, '#fff'), 2], [prism(band, 2.5, GLAZE), 1], [prism(top, 2.58, '#fff'), 2], [box(2.6, .3, e - a - .5, 0, .28, (a + e) / 2 + (cab ? .15 : 0), TRIM), 0]);
  for (let z = (cab ? -1.6 : a + .1); z <= e; z += part === 'mid' ? 1.95 : 1.8) list.push([box(2.56, 1.35, .12, 0, 1.925, Math.min(z, e - .06), '#fff'), 2]);
  if (cab) for (const s of [-1, 1]) list.push([box(.3, .09, .06, s * .65, .98, a, '#ffffff'), 3], [box(.3, .08, .06, s * .65, .88, a, '#d10000'), 3]);
  if (part === 'mid') list.push([rod([0, 3.2, .7], [0, 4.3, -.4], .05, TRIM, .05, 4), 0], [rod([0, 4.3, -.4], [0, 5.25, .4], .04, TRIM, .04, 4), 0], [box(1.7, .05, .12, 0, 5.27, .4, TRIM), 0]);
  return section(list);
}
/** As the loaded tram: each part near and far. */
export function retroTram() {
  return Object.fromEntries(['cab', 'door', 'mid'].map(part => { const g = tramSection(part); return [part, [g, g]]; }));
}
