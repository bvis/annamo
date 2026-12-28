import { THREE, Work, box, rod, hash, drum, tint } from '../../../src/landmarks/kit.js';
import { inside, once } from '../../../src/landmarks/shapes.js';
import { canvas, merge } from '../../../src/shared/util.js';
import { H, TILE } from '../../../src/shared/land.js';
import { tex } from '../../../src/buildings/textures.js';
import { PARK, BEDS, FENCES, MERIDIAN } from './gloriesPlan.js';
/* The Parc de les Glòries (Agence Ter and Ana Coello, finished in 2025): what grows in its beds, its fences, the white canopy, the two
   raised rings of the playground, the round garden of cactuses, the bamboo round the Àgora, and the steel relief of the Meridian.
   Outlines come from OpenStreetMap (gloriesPlan.js, by tools/glories.py), the rings and the paving from street photographs.
   The canopy's height and ribs, the plants and the smaller play equipment are estimates. */
const pairs = l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
const bounds = r => { const X = r.map(p => p[0]), Z = r.map(p => p[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
const park = pairs(PARK), [X0, Z0, X1, Z1] = bounds(park), beds = BEDS.map(([k, l]) => { const r = pairs(l); return [k, r, bounds(r)]; });
export const inPark = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && inside(park, x, z);
const touches = t => t.ox < X1 && t.ox + TILE > X0 && t.oz < Z1 && t.oz + TILE > Z0;
const UP = .15, CANOPY = pairs([2115.9, -2393.8, 2113.5, -2391.9, 2110.8, -2389.1, 2109.2, -2386.9, 2108.1, -2384.7, 2107.5, -2382.4, 2107.4, -2380.3, 2107.9, -2378.2, 2108.9, -2376.2, 2110.9, -2374, 2112.8, -2372.5, 2115.8, -2371, 2118.3, -2370.3, 2121.7, -2370, 2124.3, -2370.2, 2126.9, -2370.9, 2129.2, -2372.1, 2131.4, -2373.8, 2134, -2376.5, 2136.2, -2379.6, 2137.8, -2383, 2138.6, -2385.6, 2139.1, -2388.8, 2138.8, -2391.8, 2138, -2393.7, 2136.8, -2395.3, 2134.5, -2396.9, 2131.7, -2397.8, 2128.5, -2398.1, 2124.9, -2397.7, 2122.2, -2397, 2118.6, -2395.4]);
/** The walkways of the playground: middle, inner and outer radius. */
export const RINGS = [[2223.3, -2417.7, 8.8, 12], [2240.9, -2441.4, 7, 10.2]];

/* ---- plants: crossed cards, painted here */
const card = (w, h, draw) => { const c = canvas(256); const g = c.getContext('2d'); g.translate(128, 256); g.scale(256 / w, -256 / h); draw(g); return tex(c, { rep: false }); };
const blade = (g, x, y, a, l, w, c, bend = .3) => { g.fillStyle = c; const X = x + Math.sin(a) * l, Y = y + Math.cos(a) * l, m = [x + Math.sin(a - bend) * l * .55, y + Math.cos(a - bend) * l * .55]; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(m[0] - w / 2, m[1], X, Y); g.quadraticCurveTo(m[0] + w / 2, m[1], x + w / 2, y); g.fill(); };
const shade = (k, h = 80, s = 30) => `hsl(${h + (k - .5) * 16},${s}%,${34 + k * 34}%)`;
const crossed = (w, h, n = 3) => { const P = [], N = [], U = [], I = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, b = P.length / 3; P.push(-c, -.03, -s, c, -.03, s, c, h, s, -c, h, -s); for (let i = 0; i < 4; i++) N.push(0, 1, 0); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
/** Leaves are lit from above on both sides, or every other card would be black. */
const leafy = map => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .95 }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.5+.5*smoothstep(0.,.75,vMapUv.y);'); }; m.customProgramCacheKey = () => 'park plants'; return m; };
const flora = once(() => {
  const tuft = card(1.2, 1, g => { for (let i = 0; i < 90; i++) { const k = hash(i, 1, 71); blade(g, (hash(i, 2, 71) - .5) * .35, 0, (hash(i, 3, 71) - .5) * 1.5, .5 + k * .45, .022, shade(hash(i, 4, 71), 72, 34), (hash(i, 5, 71) - .5) * .7); } });
  const bush = card(1.2, 1, g => { for (let i = 0; i < 420; i++) { const a = hash(i, 1, 72) * Math.PI, r = Math.sqrt(hash(i, 2, 72)) * .5 * (.72 + .28 * Math.sin(a * 7 + 1) * Math.sin(a * 3)), x = Math.cos(a) * r * 1.0, y = Math.sin(a) * r * 1.8 + .02; blade(g, x, y, (hash(i, 3, 72) - .5) * 4, .1, .05, shade(.25 + hash(i, 4, 72) * .5 * (.4 + y), 92, 26)); } });
  const bloom = card(1, 1, g => { for (let i = 0; i < 60; i++) { const x = (hash(i, 1, 73) - .5) * .4, a = (hash(i, 2, 73) - .5) * 1.1, l = .5 + hash(i, 3, 73) * .38; blade(g, x, 0, a, l, .016, shade(hash(i, 4, 73), 100, 16), 0); const X = x + Math.sin(a) * l, Y = Math.cos(a) * l; for (let k = 0; k < 5; k++) { g.fillStyle = `hsl(${262 + hash(i, k, 73) * 24},38%,${50 + hash(i, k, 74) * 22}%)`; g.beginPath(); g.arc(X - Math.sin(a) * k * .03, Y - Math.cos(a) * k * .03, .016, 0, 7); g.fill(); } } });
  const cane = card(1.7, 1, g => { for (let i = 0; i < 15; i++) { const x = (hash(i, 1, 75) - .5) * 1.0, l = .6 + hash(i, 2, 75) * .37, lean = (hash(i, 3, 75) - .5) * .3; g.strokeStyle = shade(.2 + hash(i, 4, 75) * .4, 70, 30); g.lineWidth = .009; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, l * .6, x + lean, l); g.stroke(); for (let k = 0; k < 95; k++) { const t = .06 + .94 * Math.sqrt(hash(i, k, 76)), X = x + lean * t * t + (hash(i, k, 81) - .5) * .13, Y = l * t; blade(g, X, Y, (hash(i, k, 77) < .5 ? -1 : 1) * (.8 + hash(i, k, 78) * 1.4), .045 + hash(i, k, 79) * .05, .013, shade(hash(i, k, 80) * .9 - .25, 80, 36), .1); } } });
  const o = { far: 150, cell: 100, shadow: false }, spike = (n, l, w, c) => merge(Array.from({ length: n }, (_, i) => { const a = i * 2.4, e = .35 + (i % 3) * .32, g = new THREE.ConeGeometry(w, l, 4).scale(1, 1, .35).translate(0, l / 2, 0).rotateX(Math.PI / 2 - e).rotateY(a); return tint(g, c); }));
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), pillar = (r, h, x, z, c) => [tint(new THREE.CylinderGeometry(r, r * .95, h, 9).translate(x, h / 2, z), c), tint(new THREE.SphereGeometry(r, 9, 4, 0, 7, 0, Math.PI / 2).translate(x, h, z), c)];
  return { tuft: [crossed(1.2, 1), leafy(tuft), o], bush: [crossed(1.2, 1), leafy(bush), { ...o, far: 220 }], bloom: [crossed(1, 1), leafy(bloom), o], cane: [crossed(1.7, 1), leafy(cane), { ...o, far: 320, shadow: true }],
    agave: [spike(15, .85, .1, '#8fa597'), solid, o], cactus: [merge([...pillar(.15, 2.3, 0, 0, '#5f7f57'), ...pillar(.12, 1.5, .34, .1, '#68885e'), ...pillar(.11, 1.1, -.26, .22, '#5a7852')]), solid, { ...o, far: 220, shadow: true }], ball: [tint(new THREE.SphereGeometry(.34, 10, 7).scale(1, .85, 1).translate(0, .24, 0), '#7f8f55'), solid, o] };
});
const CANE = ['#b9bd8c', '#a3ad80', '#c6c290', '#94a478'], OLIVE = ['#d8dcae', '#c3cf9a', '#e6dcae', '#b7c79a'], GREEN = ['#a9b98c', '#8fa878', '#88a07c', '#b9bd8f'];
/** What a square metre of a bed carries: kind of plant, its height in metres, how wide against that. */
function grow(kind, k, m) {
  if (kind === 'bamboo') return k < .5 ? ['cane', 3.1 + m * 2.3, .5 + m * .2] : k < .62 ? ['bush', .7 + m * .4, 1] : null;
  if (kind === 'island') return k < .75 ? ['tuft', .6 + m * .4, 1] : ['bush', .7 + m * .5, 1];
  if (kind === 'meadow') return k < .8 ? ['tuft', .5 + m * .5, 1.15] : k < .9 ? ['bloom', .5 + m * .3, 1] : null;
  if (kind === 'node') return k < .42 ? ['bush', 1.1 + m * 1.2, 1.05] : k < .8 ? ['tuft', .7 + m * .5, 1.1] : null;
  if (kind === 'cactus') return k < .05 ? ['cactus', .7 + m * .75, 1] : k < .14 ? ['agave', .8 + m * .7, 1] : k < .19 ? ['ball', .8 + m * .9, 1] : k < .24 ? ['tuft', .35 + m * .3, 1] : null;
  return k < .3 ? ['bush', .55 + m * .6, 1.1] : k < .62 ? ['tuft', .55 + m * .4, 1.1] : k < .72 ? ['bloom', .5 + m * .3, 1] : null;
}
function* planting(t) {
  const F = flora(), rows = {}, step = 1.15;
  for (const [kind, ring, [a, b, c, d]] of beds) {
    if (a > t.ox + TILE || c < t.ox || b > t.oz + TILE || d < t.oz) continue;
    for (let i = Math.ceil(a / step); i * step < c; i++) for (let j = Math.ceil(b / step); j * step < d; j++) {
      const p = grow(kind, hash(i, j, 81), hash(i, j, 82)); if (!p) continue;
      const x = i * step + (hash(i, j, 83) - .5) * .8, z = j * step + (hash(i, j, 84) - .5) * .8, u = x - t.ox, v = z - t.oz;
      if (u < 0 || v < 0 || u >= TILE || v >= TILE || !inside(ring, x, z) || kind === 'cactus' && Math.hypot(x - 2184, z + 2316) < 7) continue;
      const [what, h, wide] = p, solid = what === 'cactus' || what === 'agave' || what === 'ball', tone = new THREE.Color((kind === 'meadow' ? OLIVE : kind === 'bamboo' ? CANE : GREEN)[Math.floor(hash(i, j, 85) * 4)]);
      (rows[what] ??= []).push([u, H(x, z) + UP, v, hash(i, j, 86) * 6.3, solid ? h : [h * wide, h, h * wide], solid ? undefined : tone]);
    }
    yield;
  }
  for (const [k, l] of Object.entries(rows)) t.many(F[k], l); yield;
}

/* ---- fences: pickets, bars and wire as pictures on a strip */
const strip = (draw, W) => { const c = canvas(256), g = c.getContext('2d'); g.scale(256, 256); draw(g); const t = tex(c); return [new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }), W]; };
const RAIL = { slats: 1.05, steel: 2, low: .7, net: 4 };
const wire = once(() => ({
  slats: strip(g => { g.fillStyle = '#6b5440'; g.fillRect(0, .16, 1, .06); g.fillRect(0, .76, 1, .06); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#8a6d52' : '#7b6048'; g.fillRect(i / 7 + .02, .03 * (i % 3), .085, 1); } }, 1),
  steel: strip(g => { g.fillStyle = '#6f7675'; g.fillRect(0, .04, 1, .03); g.fillRect(0, .9, 1, .03); for (let i = 0; i < 8; i++) g.fillRect(i / 8 + .04, 0, .03, 1); }, 1),
  low: strip(g => { g.fillStyle = '#7d654c'; g.fillRect(0, .05, .07, .95); g.fillRect(0, .12, 1, .1); g.fillRect(0, .52, 1, .1); }, 1.6),
}));
const netting = once(() => { const m = new THREE.MeshStandardMaterial({ color: '#e3e6e4', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, roughness: .7 }); return m; });
const upright = (list, W, h, y0 = 0) => { const P = [], N = [], U = [], I = []; for (const [[ax, az], [bx, bz]] of list) { const l = Math.hypot(bx - ax, bz - az), k = P.length / 3, n = Math.max(1, Math.round(l / W)), a = H(ax, az) + UP + y0, b = H(bx, bz) + UP + y0; P.push(ax, a, az, bx, b, bz, bx, b + h, bz, ax, a + h, az); for (let i = 0; i < 4; i++) N.push((bz - az) / l, 0, -(bx - ax) / l); U.push(0, 0, n, 0, n, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
const lines = FENCES.map(([k, l]) => [k, pairs(l)]);
/** Whether a tile holds the middle of something that stands across its border. */
const holds = (t, x, z) => x >= t.ox && x < t.ox + TILE && z >= t.oz && z < t.oz + TILE;
function fences(t, g, w) {
  const by = {};
  for (const [kind, l] of lines) for (let i = 0; i + 1 < l.length; i++) { const p = l[i], q = l[i + 1]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .05 || !holds(t, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue; (by[kind] ??= []).push([p, q]); t.solid.push([...p, ...q]); if (kind === 'net') for (const [x, z] of [p]) { const y = H(x, z) + UP; w.add(rod([x, y, z], [x, y + RAIL.net, z], .05, '#eef0ee', .05, 6)); } }
  for (const [k, l] of Object.entries(by)) { const [m, W] = k === 'net' ? [netting(), 2] : wire()[k]; mesh(g, upright(l, W, RAIL[k]), m, k !== 'net'); if (k === 'net') for (const [p, q] of l) for (const y of [.1, 2, RAIL.net]) w.add(rod([p[0], H(...p) + UP + y, p[1]], [q[0], H(...q) + UP + y, q[1]], .035, '#eef0ee', .035, 5)); }
}
const mesh = (g, geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };

/* ---- what is built */
const WHITE = '#f1f2ef';
/** The canopy: an oval rim, ribs across it and slats between them, on slim posts. */
function canopy(t, w) {
  const c = Math.SQRT1_2, u = p => (p[0] + p[1]) * c, v = p => (p[0] - p[1]) * c, back = (a, b) => [(a + b) * c, (a - b) * c], y = H(2122, -2385) + UP + 5.1;
  const chord = (f, at) => { const o = []; CANOPY.forEach((p, i) => { const q = CANOPY[(i + 1) % CANOPY.length], a = f(p) - at, b = f(q) - at; if (a * b < 0) o.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]); }); return o; };
  CANOPY.forEach((p, i) => { const q = CANOPY[(i + 1) % CANOPY.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); w.add(box(l + .12, .6, .16, 0, 0, 0, WHITE).rotateY(-Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, y + .1, (p[1] + q[1]) / 2)); });
  const span = (f, step, wide, high, dy, col) => { const V = CANOPY.map(f); for (let k = Math.ceil(Math.min(...V) / step); k * step < Math.max(...V); k++) { const [a, b] = chord(f, k * step); if (!b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); w.add(box(l, high, wide, 0, 0, 0, col).rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, y + dy, (a[1] + b[1]) / 2)); } };
  span(u, 4.4, .16, .42, 0, WHITE); span(v, .62, .3, .07, .3, '#f6f6f3');
  const U = CANOPY.map(u), V = CANOPY.map(v); for (let a = Math.ceil(Math.min(...U) / 4.4) * 4.4; a < Math.max(...U); a += 4.4) for (let b = Math.ceil(Math.min(...V) / 6.2) * 6.2; b < Math.max(...V); b += 6.2) { const p = back(a, b); if (!inside(CANOPY, ...p)) continue; w.add(drum(.09, .09, 5.1, p[0], H(...p) + UP, p[1], WHITE, 8)); t.solid.push([p[0] - .12, p[1] - .12, p[0] + .12, p[1] + .12], [p[0] - .12, p[1] + .12, p[0] + .12, p[1] - .12]); }
}
const DECK = 4, TOP = 7.1;
/** The playground: two rings of white steel on columns, joined where they meet, wire up to the top, and tubes to slide down. */
function playground(t, g, w) {
  const nets = [], y0 = H(2232, -2430) + UP, at = (r, a) => [r[0] + Math.sin(a) * r[1], r[2] + Math.cos(a) * r[1]], P = [];
  const beam = (p, q, y, h, d, c) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); P.push(box(l + d * .5, h, d, 0, 0, 0, c).rotateY(-Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2)); };
  for (const [cx, cz, ri, ro] of RINGS) {
    const N = 40, deck = (R, y) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return [cx + Math.sin(a) * R, cz + Math.cos(a) * R]; });
    const A = deck(ri), B = deck(ro);
    w.cap(B, y0 + DECK + .12, '#cfd0cc', [A]); { const s = w.solid.length; w.cap(B, 0, WHITE, [A]); const low = w.solid[s]; low.rotateX(Math.PI).translate(0, y0 + DECK - .16, 2 * cz); } // seen from below as well
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const L of [A, B]) { beam(L[i], L[j], y0 + DECK, .32, .12, WHITE); beam(L[i], L[j], y0 + TOP, .16, .12, WHITE); beam(L[i], L[j], y0 + DECK + 1.1, .06, .06, WHITE); nets.push([L[i], L[j]]); if (i % 2 === 0) { const y = H(...L[i]) + UP, k = i % 8 === 0 && L === A ? .2 : .075; P.push(drum(.075, .075, y0 + TOP - y, L[i][0], y, L[i][1], WHITE, 8)); if (k > .1) { P.push(drum(k, k, y0 + DECK - y, L[i][0], y, L[i][1], WHITE, 12)); t.solid.push([L[i][0] - k, L[i][1], L[i][0] + k, L[i][1]]); } } }
      if (i % 2 === 0) beam(A[i], B[i], y0 + TOP, .1, .08, WHITE); }
  }
  // the bridge between them, along the line of their middles
  { const [a, b] = RINGS, d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], p = [a[0] + k[0] * (a[3] - .3), a[1] + k[1] * (a[3] - .3)], q = [b[0] - k[0] * (b[3] - .3), b[1] - k[1] * (b[3] - .3)]; beam(p, q, y0 + DECK, .28, 2.6, '#dadbd7'); for (const s of [-1, 1]) for (const y of [DECK + 1.1, TOP]) beam([p[0] - k[1] * s * 1.3, p[1] + k[0] * s * 1.3], [q[0] - k[1] * s * 1.3, q[1] + k[0] * s * 1.3], y0 + y, .1, .08, WHITE); }
  mesh(g, upright(nets, 2, TOP - DECK, DECK), netting(), false);
  const steel = '#a4a9a9', slide = (x, z, a, len) => { const s = Math.sin(a), c = Math.cos(a), q = [[0, DECK + .9], [.18, DECK + .5], [.62, 1.5], [.85, .55], [1, .42]].map(([k, y]) => new THREE.Vector3(x + s * k * len, y0 + y, z + c * k * len)); P.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 22, .48, 12), steel)); };
  slide(2223.3 + 8.6 * Math.sin(2.2), -2417.7 + 8.6 * Math.cos(2.2), 2.2 + Math.PI, 7); slide(2240.9 + 6.8 * Math.sin(5.4), -2441.4 + 6.8 * Math.cos(5.4), 5.4 + Math.PI, 5.6); slide(2223.3 + 12 * Math.sin(1.1), -2417.7 + 12 * Math.cos(1.1), 1.1, 6);
  w.add(...P); swings(w, 2236, -2424, .7, '#2f8f8a'); rocker(w, 2219, -2414, .3, '#2f8f8a'); rocker(w, 2243, -2445, 1.4, '#c04a42');
}
const swings = (w, x, z, yaw, c) => { const P = []; for (const s of [-2, 2]) P.push(rod([s, 0, -1.1], [s, 2.5, 0], .06, c, .06, 7), rod([s, 0, 1.1], [s, 2.5, 0], .06, c, .06, 7)); P.push(rod([-2, 2.5, 0], [2, 2.5, 0], .06, c, .06, 7)); for (const a of [-1, .9]) { for (const s of [-.25, .25]) P.push(rod([a + s, 2.5, 0], [a + s, .55, .12], .012, '#5a5f60', .012, 4)); P.push(box(.56, .05, .24, a, .53, .12, '#2b2d2e')); } w.put({ x, z, yaw }, P, H(x, z) + UP); };
const rocker = (w, x, z, yaw, c) => w.put({ x, z, yaw }, [box(3.2, .1, .3, 0, .62, 0, c), box(.3, .55, .4, 0, .28, 0, '#5a5f60'), ...[-1.25, 1.25].map(a => rod([a, .66, 0], [a, 1.1, 0], .03, '#d9dcda', .03, 5))], H(x, z) + UP);
/** The older playground on the other side of the lawn: a tent of ropes, a hut on stilts, swings. */
function ludic(w) {
  const [x, z] = [2017, -2367], y = H(x, z) + UP, P = [rod([x, y, z], [x, y + 5.6, z], .1, '#c9cdcb', .08, 8)], n = 10, R = 4, p = (k, a) => [x + Math.sin(a) * R * (1 - k), y + 5.4 * k + .1, z + Math.cos(a) * R * (1 - k)];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; P.push(rod(p(0, a), p(1, a), .025, '#b0392f', .025, 4)); for (let k = .12; k < .95; k += .13) P.push(rod(p(k, a), p(k, b), .018, '#b0392f', .018, 4)); } w.add(...P);
  const F = { x: 1998, z: -2388, yaw: .6 }, Q = [box(2.6, .14, 2.6, 0, 1.6, 0, '#a77c4e'), box(3, .12, 1.8, 0, 3.7, .75, '#8c5f38').rotateX(0), box(2.6, .8, .08, 0, 2.05, -1.28, '#b98c58'), box(.08, .8, 2.6, -1.28, 2.05, 0, '#b98c58')]; for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) Q.push(rod([a, 0, b], [a, 3.7, b], .08, '#8c6a45', .08, 7)); Q.push(box(.9, .06, 3.3, .5, .85, 2.7, '#a9adad').rotateX(0)); w.put(F, Q, H(F.x, F.z) + UP);
  swings(w, 2004, -2380, 2.2, '#a77c4e'); rocker(w, 2025, -2374, .9, '#c9872f'); rocker(w, 1991, -2394, 2, '#4f8f6a');
}
/** Low walls of rusty steel hold the terraces of the cactus garden; a round bench in the middle. */
function cactuses(w) {
  const [, ring] = beds.find(b => b[0] === 'cactus'), c = [2184, -2316], arc = (R, h, d, col, n, from = 0) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, x = c[0] + Math.sin(a) * R, z = c[1] + Math.cos(a) * R; if (from && !inside(ring, x, z) || [2.42, 5.6].some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) * R < 1.6)) continue; w.add(box(2 * Math.PI * R / n + .04, h, d, 0, 0, 0, col).rotateY(a).translate(x, H(x, z) + UP + h / 2 - .05, z)); } };
  arc(6.6, .5, .45, '#c9c5bb', 40); arc(10, .55, .1, '#8a4f33', 56, 1); arc(14, .7, .1, '#8a4f33', 72, 1); arc(18.5, .5, .1, '#8a4f33', 90, 1);
}
/** Dark benches and a pavilion of slats in the bamboo, and the lavatories by the playground. */
function agora(w) {
  const y = (x, z) => H(x, z) + UP; for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) { const a = 3.6 + k * 2.9 + i * .1, R = 9.5 + k * .8, x = 2116 + Math.sin(a) * R, z = -2309 + Math.cos(a) * R; w.add(box(1.05, .46, .6, 0, .23, 0, '#3a3c3e').rotateY(a).translate(x, y(x, z), z)); }
  hut(w, 2121.4, -2294.1, 7.6, 6, Math.PI / 4);
}
const hut = (w, x, z, L, D, yaw) => { const P = [box(L, 2.9, D, 0, 1.45, 0, '#4b4f50'), box(L + .5, .22, D + .5, 0, 3.0, 0, '#e4e5e1')]; for (let u = -L / 2; u <= L / 2; u += .3) for (const s of [-1, 1]) P.push(box(.09, 2.9, .1, u, 1.45, s * (D / 2 + .06), '#8b8d89')); for (let v = -D / 2; v <= D / 2; v += .3) for (const s of [-1, 1]) P.push(box(.1, 2.9, .09, s * (L / 2 + .06), 1.45, v, '#8b8d89')); w.put({ x, z, yaw }, P, H(x, z) + UP); };
/** The meridian from Dunkirk to Barcelona, whose lie was measured here in 1792 for the metre: its mountains as a strip of steel. */
function meridian(w) {
  const m = pairs(MERIDIAN), e = m.map((p, i) => { const q = m[(i + 1) % 4]; return [Math.hypot(q[0] - p[0], q[1] - p[1]), p, q]; }).sort((a, b) => b[0] - a[0]), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], a = mid(e[2][1], e[2][2]), b = mid(e[3][1], e[3][2]), [n, s] = a[1] < b[1] ? [a, b] : [b, a], N = 96, L = e[0][0] / N, yaw = Math.atan2(s[0] - n[0], s[1] - n[1]);
  const high = k => .22 + .12 * Math.sin(k * 21) * k + .75 * Math.exp(-(((k - .5) / .11) ** 2)) + 1.35 * Math.exp(-(((k - .83) / .055) ** 2)) + .1 * hash(Math.round(k * N), 5);
  for (let i = 0; i < N; i++) { const k = (i + .5) / N, x = n[0] + (s[0] - n[0]) * k, z = n[1] + (s[1] - n[1]) * k, h = high(k); w.add(box(.5, h, L + .01, 0, h / 2, 0, i % 2 ? '#8b8f90' : '#7f8485').rotateY(yaw).translate(x, H(x, z) + UP, z)); }
}
export function* glories(t) {
  if (!touches(t)) return; yield* planting(t);
  const g = new THREE.Group(), w = new Work([], 0); g.position.set(-t.ox, 0, -t.oz); fences(t, g, w); yield;
  for (const [x, z, f] of [[2122, -2385, () => canopy(t, w)], [2232, -2430, () => playground(t, g, w)], [2015, -2370, () => ludic(w)], [2184, -2316, () => cactuses(w)], [2116, -2309, () => agora(w)], [2156, -2316, () => meridian(w)], [2202.8, -2426.5, () => hut(w, 2202.8, -2426.5, 14.4, 2.6, -Math.PI / 4)]]) if (holds(t, x, z)) { f(); yield; }
  w.done(g); t.group.add(g); g.updateMatrixWorld(true); yield;
}
/** The park's own lamps: a slim dark post with small spotlights at two heights. Gives [post, lights] for Tile.many. */
export const spots = once(() => { const D = '#3b3f41', P = [tint(new THREE.CylinderGeometry(.055, .08, 7.4, 8).translate(0, 3.7, 0), D)], B = []; for (const [y, a] of [[6.9, 0], [6.3, 2.3], [4.4, 3.6]]) { const s = Math.sin(a), c = Math.cos(a); P.push(rod([0, y, 0], [s * .28, y, c * .28], .025, D, .025, 5), tint(new THREE.CylinderGeometry(.1, .14, .24, 10).translate(s * .34, y - .04, c * .34), D)); B.push(new THREE.CircleGeometry(.12, 10).rotateX(Math.PI / 2).translate(s * .34, y - .165, c * .34)); } return { post: merge(P), glow: merge(B) }; });
