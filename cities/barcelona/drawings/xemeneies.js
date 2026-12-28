import { THREE, box, rod, tint, hash, drum, flat } from '../../../src/landmarks/kit.js';
import { DOOR, GATE, HALL, PITS, STAIR, WELL, ground, hallFloor, hollow, spot } from './turbinesPlan.js';
import { TURBINES, XEMENEIES } from './skylinePlan.js';
import { BOILER, WALLED, YARD } from './yardPlan.js';
import { H as land } from '../../../src/shared/land.js';
/* The three chimneys of Sant Adrià: on each an oval boiler house split by a passage that is open to the sea, and the shaft on top.
   Places and outlines from the Catastro, heights from the laser survey: 95 m to the roof, 176 the concrete, 200 the steel, all above the sea. The rest by eye. */
const { YAW, A, B, GAP } = BOILER, ROOF = 90, HIGH = 171, TOP = 195; // x runs along the turbine hall, z to the sea
const CONCRETE = new THREE.Color('#c3b8a4'), DIRT = '#77675a', RUST = '#6e4236', DARK = '#2a2724', STEEL = '#a9adad';
const grey = (i, j, k) => '#' + CONCRETE.clone().multiplyScalar(.9 + .14 * hash(i, j, k)).getHexString();
export function chimney(w, n) {
  const F = { x: XEMENEIES[n][0], z: XEMENEIES[n][1], yaw: YAW }, P = [], N = 18, H = 15, from = Math.asin(GAP / B), slab = (x, z0, z1, y0, y1, c) => P.push(box(x * 2, y1 - y0, z1 - z0, 0, (y0 + y1) / 2, (z0 + z1) / 2, c));
  for (const s of [-1, 1]) {
    const ring = Array.from({ length: N + 1 }, (_, i) => { const t = from + (Math.PI - 2 * from) * i / N; return [A * Math.cos(t) * s, B * Math.sin(t) * s]; });
    for (let i = 0; i < N; i++) for (let j = 0; j < H; j++) {
      const [a, b] = [ring[i + 1], ring[i]], y = j ? ROOF * j / H : -6, Y = ROOF * (j + 1) / H, nx = (a[0] + b[0]) / A ** 2, nz = (a[1] + b[1]) / B ** 2, l = Math.hypot(nx, nz);
      P.push(flat([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]]], [nx / l, 0, nz / l], grey(i, j, n * 2 + (s > 0))));
    }
    // the joints of the shuttering, and rust that has run down from them, most on the side towards Badalona
    for (let i = 0; i < N; i++) {
      const [a, b] = [ring[i + 1], ring[i]], nx = (a[0] + b[0]) / A ** 2, nz = (a[1] + b[1]) / B ** 2, l = Math.hypot(nx, nz), n_ = [nx / l, 0, nz / l], at = (p, y) => [p[0] + n_[0] * .05, y, p[1] + n_[2] * .05], mix = f => [b[0] + (a[0] - b[0]) * f, b[1] + (a[1] - b[1]) * f];
      for (let j = 1; j < H; j += 2) P.push(flat([at(a, ROOF * j / H - .12), at(b, ROOF * j / H - .12), at(b, ROOF * j / H + .12), at(a, ROOF * j / H + .12)], n_, '#9d917d'));
      if (hash(i, s + 3, n * 7) < (s > 0 ? .6 : .25)) { const f = hash(i, n, 3) * .6, y = ROOF * (1 + 2 * Math.floor(1 + hash(i, n, 5) * 6)) / H, d = 6 + hash(i, n, 9) * 16, w = .1 + hash(i, n, 4) * .2, p = mix(f), q = mix(f + w); P.push(flat([at(mix(f + w * .6), y - d), at(mix(f + w * .4), y - d), at(p, y), at(q, y)], n_, '#a67f62')); }
    }
    P.push(flat(ring.map(([x, z]) => [x, ROOF, z]).reverse(), [0, 1, 0], '#b3a893'));
    const e = Math.abs(ring[0][0]); P.push(flat([[-e * s, -6, GAP * s], [e * s, -6, GAP * s], [e * s, ROOF, GAP * s], [-e * s, ROOF, GAP * s]].reverse(), [0, 0, -s], DIRT));
    for (const y of [9, 13.5, 27, 39, 49]) slab(10, ...(s > 0 ? [5.6, GAP] : [-GAP, -5.6]), y, y + .8, RUST);
    // the box that sticks out at either end, a frame round an opening, on a tapering beam
    const X = s * 13.4, part = (z0, z1, y0, y1, c = '#c0b5a0') => P.push(box(8, y1 - y0, z1 - z0, X, (y0 + y1) / 2, (z0 + z1) / 2, c));
    part(-9, 9, 61, 67); part(-9, 9, 80, 85); part(-9, -6.4, 67, 80); part(6.4, 9, 67, 80); P.push(box(5, 13, 12.8, s * 12, 73.5, 0, DARK), box(5, 4, 7, s * 12.4, 59, 0, DIRT));
  }
  slab(11.5, -GAP, GAP, 65, ROOF, '#b9ae99'); slab(9, -GAP, GAP, 59, 65, RUST); slab(8, -GAP, GAP, 53, 59, DARK); slab(9.4, -GAP, GAP, 49.5, 53, RUST);
  const shaft = [[7.15, ROOF], [6.7, 95], [6.35, 102], [5.9, 115], [5.3, 135], [4.7, 153], [4.15, HIGH]];
  for (let i = 1; i < shaft.length; i++) { const [[r, y], [R, Y]] = [shaft[i - 1], shaft[i]]; P.push(drum(r, R, Y - y, 0, y, 0, grey(i, 5, n), 28)); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.push(box(1, 2.4, .3, 0, 0, 0, DARK).rotateY(a).translate(Math.sin(a) * 4.32, HIGH - 6, Math.cos(a) * 4.32)); }
  P.push(drum(2.1, 2.1, TOP - HIGH - 3.4, 0, HIGH, 0, STEEL, 18));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) P.push(tint(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 3, 1, false, i * Math.PI / 4, Math.PI / 4).translate(0, TOP - 3 + k * 1.2, 0), (i + k) % 2 ? '#b5443a' : '#ece9e2'));
  for (let i = 0; i < 24; i++) { const p = k => [A * .97 * Math.cos(k * Math.PI / 12), ROOF + 1, B * .97 * Math.sin(k * Math.PI / 12)]; P.push(rod(p(i), p(i + 1), .06, STEEL, .06, 4)); }
  w.put(F, P); w.hollow = (x, z) => Math.abs((x - F.x) * Math.sin(YAW) + (z - F.z) * Math.cos(YAW)) < GAP - .6 ? [[land(F.x, F.z) + 9, Infinity]] : undefined; // one goes through under the beams
}

/* The turbine hall. Its walls have real windows, so that light falls in; they are seen from afar and always drawn. What is inside goes up with its tile. */
const P = (HALL.l * 2) / HALL.bays, LOW = [12.7, 15.9], HIGHER = [28.3, 32.2], SKIN = '#b0a48e', PLASTER = '#a3957f', PIER = '#9b907c', BARS = '#4c463d', OCHRE = '#c58a22', INSIDE = '#d6cdb8';
const place = () => ({ x: HALL.x, z: HALL.z, yaw: HALL.yaw }), mid = (a, b) => (a + b) / 2;
/** A piece from [u, y, v] to [u, y, v]. */
const piece = (u0, y0, v0, u1, y1, v1, c) => box(u1 - u0, y1 - y0, v1 - v0, mid(u0, u1), mid(y0, y1), mid(v0, v1), c);
export function turbines(w) {
  const S = [], { l, w: W, top, floor } = HALL;
  for (const s of [-1, 1]) {
    const slab = (u0, y0, u1, y1, c, a = .25, b = 0) => S.push(piece(u0, y0, Math.min(s * (W - a), s * (W - b)), u1, y1, Math.max(s * (W - a), s * (W - b)), c));
    slab(-l, -6, l, .4, SKIN); slab(-l, 5.2, l, LOW[0], SKIN); slab(-l, LOW[1], l, HIGHER[0], PLASTER); slab(-l, HIGHER[1], l, top + .7, SKIN, .3, -.12);
    for (let i = 0; i <= HALL.bays; i++) {
      const u = -l + i * P; slab(Math.max(-l, u - .55), -6, Math.min(l, u + .55), HIGHER[1], PIER, .3, -.28); if (i === HALL.bays) break;
      const k = hash(i, s + 2, 31); if (s > 0 || u + 1 < GATE.u0 - P / 2 || u > GATE.u1) slab(u, .4, u + P, 5.2, k < .4 ? '#86604e' : k < .75 ? '#6d5140' : '#8d8371', .2, .06); // walled up in brick, boarded, or plain
      for (const [a, b] of [LOW, HIGHER]) {
        if (hash(i, a, s + 5) < .16) { slab(u, a, u + P, b, '#8b8273', .2, .06); continue; } // slats instead of glass
        for (let j = 1; j < 7; j++) slab(u + .55 + j * (P - 1.1) / 7 - .04, a, u + .55 + j * (P - 1.1) / 7 + .04, b, BARS, .16, .08);
        for (let j = 1; j < 3; j++) slab(u + .55, a + j * (b - a) / 3 - .04, u + P - .55, a + j * (b - a) / 3 + .04, BARS, .16, .08);
      }
    }
  }
  // the end towards Barcelona is glass above the floor, the other one a plain wall
  const end = (s, v0, y0, v1, y1, c, a = .25, b = 0) => S.push(piece(Math.min(s * (l - a), s * (l - b)), y0, v0, Math.max(s * (l - a), s * (l - b)), y1, v1, c));
  end(-1, -W, -6, W, floor, SKIN); end(-1, -W, floor, DOOR[0], 15.6, SKIN); end(-1, DOOR[1], floor, W, 15.6, SKIN); end(-1, DOOR[0], 14.9, DOOR[1], 15.6, SKIN); end(-1, -W, 32.8, W, top + .7, SKIN);
  for (let i = 0; i <= 14; i++) end(-1, -W + i * W / 7 - .07, 15.6, -W + i * W / 7 + .07, 32.8, '#8d8f8a', .22, .04); for (let j = 1; j < 9; j++) end(-1, -W, 15.6 + j * 1.91 - .05, W, 15.6 + j * 1.91 + .05, '#8d8f8a', .2, .06);
  end(1, -W, -6, W, top + .7, PLASTER); for (let i = 0; i <= 6; i++) end(1, -W + i * W / 3 - .5, -6, -W + i * W / 3 + .5, top, PIER, .3, -.25);
  w.put(place(), S); w.cap(TURBINES, top, '#8f8879'); w.hollow = hollow;
}
/** The hall one walks into: ochre pillars under the rails of a red crane, a dark roof, terrazzo worn to the concrete, and the pits where the turbines stood. */
export function turbineHall(w) {
  const S = [], { l, w: W, top, floor } = HALL, up = ground() - w.base, put = (...a) => S.push(piece(...a));
  for (const s of [-1, 1]) {
    const side = (u0, y0, u1, y1, a, b, c) => put(u0, y0, Math.min(s * a, s * b), u1, y1, Math.max(s * a, s * b), c);
    side(-l + .3, LOW[1], l - .3, HIGHER[0], W - .3, W - .26, INSIDE); side(-l + .3, floor, l - .3, LOW[0], W - .3, W - .26, INSIDE); side(-l + .3, 24.4, l - .3, 26.4, W - 2.7, W - 1.3, '#46382f'); side(-l + .3, 26.4, l - .3, 26.55, W - 2.2, W - 2.05, '#6b6660');
    for (let i = 1; i < HALL.bays; i++) { const u = -l + i * P; side(u - .65, floor, u + .65, 24.4, W - 2.4, W - .3, OCHRE); side(u - .4, 26.4, u + .4, top - 1, W - 1.1, W - .3, '#8a6238'); }
  }
  for (let i = 0; i <= 6; i++) put(l - .9, floor, -W + i * W / 3 - .45, l - .3, top - 1, -W + i * W / 3 + .45, '#a9713a'); put(l - .32, floor, -W, l - .28, top - 1, W, INSIDE);
  put(-l + .3, top - .6, -W + .3, l - .3, top - .3, W - .3, '#33403c'); for (let i = 1; i < HALL.bays; i++) put(-l + i * P - .2, top - 1.4, -W + .3, -l + i * P + .2, top - .6, W - .3, '#2a3532');
  // three floors round the shafts and the stairs, on beams, with a rail wherever one could fall
  const rail = (y, u0, v0, u1, v1) => { const n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 2); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n; S.push(rod([u, y, v], [u, y + 1.05, v], .035, '#e0a51c', .035, 6)); } for (const [h, c] of [[1.08, '#2b2b2a'], [.55, '#e0a51c']]) S.push(rod([u0, y + h, v0], [u1, y + h, v1], .035, c, .035, 6)); };
  const first = S.length, { mid: middle, low } = HALL, N = [WELL.u0, WELL.v0, WELL.u1, WELL.v2], GREY = ['#8b8069', '#7d735f', '#93886f'];
  put(-l + .2, -.8, -W + .2, l - .2, low - .02, W - .2, '#9a8f7b');
  for (const y of [floor, middle]) {
    const c = y === floor ? '#6f7270' : '#8f8674', slab = (a, b, e, d) => put(a, y - .5, b, e, y - .02, d, c); let at = -l + .1;
    for (const [a, b, e, d] of [N, ...PITS, [l - .1, 0, l - .1, 0]]) { slab(at, -W + .2, a, W - .2); if (e > a) { slab(a, -W + .2, e, b); slab(a, d, e, W - .2); } at = e; }
    for (let i = 1; i < HALL.bays; i++) { const u = -l + i * P; for (const [b, d] of [N, ...PITS].some(o => u > o[0] - .4 && u < o[2] + .4) ? [[-W + .3, -4], [7, W - .3]] : [[-W + .3, W - .3]]) put(u - .3, y - 1.2, b, u + .3, y - .5, d, GREY[i % 3]); }
    for (const [a, b, e, d] of PITS) {
      for (const [p, q, r, t] of [[a - .5, b - .5, e + .5, b], [a - .5, d, e + .5, d + .5], [a - .5, b, a, d], [e, b, e + .5, d]]) put(p, y - 1.3, q, r, y + .12, t, '#857c6c');
      rail(y, a - .15, b - .15, e + .15, b - .15); rail(y, a - .15, d + .15, e + .15, d + .15); rail(y, a - .15, b - .15, a - .15, d + .15); rail(y, e + .15, b - .15, e + .15, d + .15);
    }
    for (let i = 1; i < HALL.bays; i += 2) for (const v of [-11.5, 12]) { const u = -l + i * P; if (v < 0 || u > WELL.u1) put(u + 1.2, y - 1.28, v, u + 5.2, y - 1.2, v + .16, '#ffffff'); } // strip lights
  }
  for (const [a, b, c, d] of PITS) {
    for (let k = 0, n = 3; k <= n; k++) for (const v of [b - .55, d + .55]) { const u = a - .1 + (c - a + .2) * k / n; put(u - .5, low, v - .45, u + .5, floor - .5, v + .45, GREY[(k + (v > 0)) % 3]); }
    // the beds of the turbines: a trough with a kerb and the stumps of what carried them
    for (const [p, q, r, t] of [[a - .15, b - .15, c + .15, b + .35], [a - .15, d - .35, c + .15, d + .15], [a - .15, b, a + .35, d], [c - .35, b, c + .15, d], [a, (b + d) / 2 - .4, c, (b + d) / 2 + .4]]) put(p, low - .3, q, r, low + 1, t, '#7a705c');
    put(a, low - .3, b, c, low + .02, d, '#4d4538'); for (let u = a + 2.5; u < c - 1.5; u += 3) for (const v of [b + 2.6, d - 2.6]) put(u - .6, low, v - .7, u + .6, low + .55, v + .7, '#8a7f69');
  }
  // the stairs inside, two flights of steel side by side
  const { u0: s0, u1: s1, v0: t0, v1: t1, v2: t2 } = WELL, steps = 34, STEEL2 = '#54544f';
  for (const [y0, y1, a, b] of [[middle, floor, t0, t1], [middle, low, t1, t2]]) {
    for (let i = 0; i < steps; i++) { const y = y0 + (y1 - y0) * (i + .5) / steps, u = s0 + (s1 - s0) * i / steps; put(u, y - .07, a + .1, u + (s1 - s0) / steps + .04, y, b - .1, STEEL2); }
    for (const v of [a + .06, b - .06]) { S.push(rod([s0, y0 - .2, v], [s1, y1 - .2, v], .13, '#3f403d', .13, 4)); for (const h of [1.05, .55]) S.push(rod([s0, y0 + h, v], [s1, y1 + h, v], .035, h > 1 ? '#2b2b2a' : '#e0a51c', .035, 6)); for (let i = 0; i <= 6; i++) { const u = s0 + (s1 - s0) * i / 6, y = y0 + (y1 - y0) * i / 6; S.push(rod([u, y, v], [u, y + 1.05, v], .035, '#e0a51c', .035, 6)); } }
  }
  rail(floor, s0, t0, s1, t0); rail(floor, s0, t2, s1, t2); rail(floor, s0, t0, s0, t2); rail(floor, s1, t1, s1, t2); rail(middle, s0, t0, s1, t0); rail(middle, s0, t2, s1, t2); rail(middle, s1, t0, s1, t2);
  for (const [u, v] of [[s0, t0 - .5], [s0, t2 + .5], [s1, t0 - .5], [s1, t2 + .5]]) put(u - .4, low, v - .4, u + .4, floor - .5, v + .4, GREY[1]);
  // the strip lights of the lower floors: no lamp shines here, so what lies under the upper floor is painted as bright as they would make it
  for (const g of S.slice(first)) { g.computeBoundingBox(); if (g.boundingBox.max.y > floor - .4) continue; const c = g.attributes.color.array, k = c[0] === 1 ? 14 : 2.4; for (let i = 0; i < c.length; i++) c[i] *= k; }
  // the ramp to the door in the street
  { const n = 20, foot = hallFloor(...spot((GATE.u0 + GATE.u1) / 2, -W - GATE.out + .01)) - ground(); for (let i = 0; i < n; i++) put(GATE.u0, -2, -W - GATE.out * (1 - i / n), GATE.u1, foot + (low - foot) * (i + .5) / n - .02, -W - GATE.out * (1 - (i + 1) / n) + (i === n - 1 ? .3 : 0), '#a39986'); }
  for (let i = 0; i < 34; i++) { const u = -l + 6 + hash(i, 1, 8) * (l * 2 - 16), a = 2 + hash(i, 2, 8) * 5, s = i % 2 ? 1 : -1, v = s > 0 ? 8 + hash(i, 3, 8) * 3 : -13 + hash(i, 3, 8) * 5; put(u, floor - .02, v, u + a, floor + .004 + i * .0004, v + 1.2 + hash(i, 4, 8) * 2.2, i % 3 ? '#c6bfae' : '#b3ac9c'); }
  // the crane
  const R = '#b02a3c', X = 20, V = W - 2; for (const u of [X - 2, X + 2]) { put(u - .25, 26.6, -V, u + .25, 28.9, V, R); for (let v = -V + 2.2; v < V - 3; v += 3.4) put(u - .27, 27.2, v, u + .27, 28.3, v + 2, '#3a1118'); for (let v = -V; v <= V; v += 2.4) S.push(rod([u, 28.9, v], [u, 29.9, v], .04, R, .04, 5)); S.push(rod([u, 29.9, -V], [u, 29.9, V], .04, R, .04, 5)); }
  for (const s of [-1, 1]) put(X - 3.4, 26.55, s * V - .45, X + 3.4, 27.3, s * V + .45, R); put(X - 2.2, 28.9, -2, X + 2.2, 30, 1.6, '#8f2433'); S.push(rod([X, 28.9, 0], [X, 22.4, 0], .05, '#2a2a2a', .05, 5)); put(X - .45, 21.4, -.3, X + .45, 22.5, .3, '#d09a1e'); S.push(rod([X, 21.4, 0], [X, 20.6, 0], .13, '#8a6a2a', .05, 6));
  // the stairs outside, on a solid foot, with a railing
  const { u0, u1, v0, v1, v2 } = STAIR, n = 70, foot = hallFloor(...spot((u0 + u1) / 2, v0 + .01)) - ground(), rise = (floor - foot) / n, run = (v1 - v0) / n;
  for (let i = 0; i < n; i++) put(u0, -6, v0 + i * run, u1, foot + (i + 1) * rise - .06, v0 + (i + 1) * run, i % 2 ? '#a79d8a' : '#aea491');
  put(u0, floor - .5, v1, u1, floor - .02, v2, '#a79d8a'); put(u0, -6, v2 - 1, u1, floor - .5, v2, SKIN); put(u0, -6, v1, u0 + .5, floor - .5, v2, SKIN);
  const post = (v, y) => S.push(rod([u0 + .1, y, v], [u0 + .1, y + 1.05, v], .025, '#8d8f8a', .025, 5)), y = v => v < v1 ? foot + (v - v0) / (v1 - v0) * (floor - foot) : floor;
  for (let v = v0; v <= v2; v += .5) post(v, y(v)); S.push(rod([u0 + .1, foot + 1.05, v0], [u0 + .1, floor + 1.05, v1], .035, '#8d8f8a', .035, 5), rod([u0 + .1, floor + 1.05, v1], [u0 + .1, floor + 1.05, v2], .035, '#8d8f8a', .035, 5), rod([u0 + .1, floor + 1.05, v2 - .1], [u1, floor + 1.05, v2 - .1], .035, '#8d8f8a', .035, 5));
  w.put(place(), S, up);
  yard(w);
}
/** The walls round the field and the switchyard: portals in rows, with their insulators and the wires from one to the next. */
function yard(w) {
  const S = [], still = { x: 0, z: 0, yaw: 0 };
  for (const [p, high] of WALLED) for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(long / 5), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) {
      const x = a[0] + (b[0] - a[0]) * (k + .5) / n, z = a[1] + (b[1] - a[1]) * (k + .5) / n, y = land(x, z), at = g => S.push(g.rotateY(yaw).translate(x, y, z));
      at(box(long / n + .02, high + 1, .2, 0, (high - 1) / 2, 0, ['#b9ae9b', '#b1a693', '#c0b6a3'][Math.floor(hash(i, k, high) * 3)])); at(box(.3, high + 1.1, .32, -long / n / 2, (high - 1) / 2 + .05, 0, '#a89d8a'));
    }
  }
  const c = Math.cos(YARD.yaw), s = Math.sin(YARD.yaw), inside = (x, z) => YARD.ring.reduce((odd, [a, b], i, r) => { const [d, e] = r[(i + 1) % r.length]; return b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a ? !odd : odd; }, false);
  const P = [], wide = 7, deep = 10, clear = (u, v) => [[0, 0], [wide, 0], [0, 3], [wide, 3]].every(([a, b]) => inside(YARD.x + (u + a) * c + (v + b) * s, YARD.z - (u + a) * s + (v + b) * c)), y = land(YARD.x, YARD.z), F = { x: YARD.x, z: YARD.z, yaw: YARD.yaw };
  for (let u = -YARD.l; u < YARD.l; u += wide + 2) for (let v = -YARD.w; v < YARD.w; v += deep) {
    if (!clear(u, v)) continue; const tall = hash(u, v, 3) < .3 ? 9 : 6.5;
    P.push(box(.22, tall + 1, .22, u, tall / 2 - .5, v, '#8f9492'), box(.22, tall + 1, .22, u + wide, tall / 2 - .5, v, '#8f9492'), box(wide + .5, .3, .3, u + wide / 2, tall, v, '#9aa09d'));
    for (const e of [1.4, 3.5, 5.6]) P.push(box(.16, 1.1, .16, u + e, tall - .7, v, '#6b4a3a'), box(.7, 1.5, .7, u + e, .5, v + 3, '#a9ada8'), box(.2, 1.7, .2, u + e, 2, v + 3, '#6b4a3a'), rod([u + e, tall - 1.25, v], [u + e, 2.85, v + 3], .025, '#3a3c3c', .025, 4));
  }
  w.put(still, S, -w.base); w.put(F, P, y - w.base);
}
