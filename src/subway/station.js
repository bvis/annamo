/* A station drawn from its plan (plan.js) and its look (stations.js). x runs along the tracks, y is 0 on the platform. */
import { METRO } from '#city/facts';
import { THREE, hash } from '../util.js';
import { Kit } from './light.js';
import { Board, band, banded, brushed, concrete, cubes, enamel, kerb, relief, ridges, wound, edge as edging, grooves, panels, ribs, sheet, speckled, stones, tread } from './signs.js';
import { WIRE } from './service.js';
import { COLUMNS, ESC, HALL, LINK, PASS, PIT, UP, liftAt } from './plan.js';
import { doors } from './doors.js';
import { STYLES } from './platforms.js';
import { FIELDS, bench, bin, booth, column, comb, drinks, escalator, faces, fire, hung, machines, post, stand, treads } from './fittings.js';
const basic = (map, more = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...(map ? { map } : {}), ...more });
/** A polished floor lets the mirrored station below shine through, more so towards the distance. */
function polished(map, share = .13, gloss = .7) {
  const m = basic(map, { transparent: true, opacity: 1 - share });
  m.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <project_vertex>', '#include <project_vertex>\nvEye=mvPosition.xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <opaque_fragment>', `{ vec3 n=normalize(cross(dFdx(vEye),dFdy(vEye))); float c=abs(dot(n,normalize(vEye))); diffuseColor.a=1.-min(.55,.05+${gloss.toFixed(2)}*pow(1.-c,5.)); }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'polished ' + gloss; return m;
}
const once = new Map(), keep = (k, make) => { if (!once.has(k)) { const t = make(); t.userData.shared = true; once.set(k, t); } return once.get(k); }; // floors and stones that several stations share
/** Wall, floor or ceiling of the halls, laid in metres. */
const field = k => keep('field ' + k, () => { const { of, make } = FIELDS[k], t = make(); t.repeat.set(1 / of[0], 1 / of[1]); return t; });
export function build(p, lines) {
  const { spec, line, half, edge, wall, top, far, end, lane, shut, bay, bays } = p, K = new Kit(), group = new THREE.Group(), PI = Math.PI;
  spec.at = p; spec.exits = p.exits.map(k => ({ ...k, label: `${spec.halls?.[k.e] ?? spec.name} · ${k.kind === 'lift' ? METRO.words.lift : METRO.side(-k.d * p.uz, k.d * p.ux)}` }));
  spec.links = p.links; const S = sheet(line, spec, lines), V = spec.vault, high = 2.1, lamp = p.lamp, Y = STYLES[spec.style], F = spec.floor.tone ? spec.floor : null, lid = spec.room.lid ?? '#d5d3cb', beam = spec.beam ?? '#6a5636', T3 = F?.size, own = make => keep(make.name + JSON.stringify(F), () => make(F)); // F: raised tiles
  const skins = Y?.skins(spec, keep), M = {
    wall: Y ? null : basic(spec.seams ? enamel(spec.wall, spec.seams) : panels(spec.wall, spec.joints, high)), vault: Y ? null : basic(V.concrete ? concrete(V.concrete) : ribs(V.tones)), plain: basic(null), signs: basic(S.map), glow: new THREE.MeshBasicMaterial({ color: '#f4f8ff' }), floor: Y ? null : F ? polished(own(banded), .13, .3) : polished(spec.floor.map ? keep('c' + spec.floor, () => cubes(spec.floor)) : keep(spec.floor, () => speckled(spec.floor))), grooves: F ? polished(own(ridges), .13, .3) : polished(keep('g', grooves)), guide: basic(keep('g', grooves)), edge: polished(F ? own(kerb) : keep('e', edging)), tread: basic(keep('t', tread)),
    ...(F ? { relief: basic(own(relief)) } : {}), ...(spec.ducts ? { duct: basic(keep('duct', wound)) } : {}), ...(spec.room.pier ? { steel: basic(keep('steel', brushed)) } : {}),
    stones: basic(keep('s', stones)), hall: basic(field(spec.room.floor)), tile: basic(field(spec.room.wall)), roof: basic(field(spec.room.roof)), faces: basic(faces().map), comb: basic(keep('comb', comb)), pane: new THREE.MeshBasicMaterial({ color: '#a9c2c6', transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide }), dark: basic(null), cap: basic(null), low: basic(null), bands: Y ? null : [0, 1].map(i => basic(band(line, i, spec)))
  };
  if (V.pier) V.wall = wall; if (Y) { for (const [k, t] of Object.entries(skins)) { const lay = ['floor', 'edge', 'feel', 'guide2'].includes(k) ? polished(t, .13, spec.gloss) : basic(t); M[k] = lay; } M.bands = [basic(Y.names(spec))]; }
  M.glow.color.multiplyScalar(2.6); faces().map.userData.shared = true; const dim = spec.room.roof === 'black', moving = [];
  const rows = [1, -1].map(d => ({ along: 'x', a: -half, b: half, y: spec.tubes ?? 2.72, c: d * lamp, power: spec.power ?? 2.1, pit: edge })), D = [1, -1];
  // ---- the platforms
  if (Y) Y.draw({ K, M, p, spec, S, rows, arch }); else for (const d of D) {
    K.under(rows, .13); const z = v => d * v, up = [0, 9, z(5)], inn = [0, 1, 0], [w, deep] = F ? [7.6 * T3, 4 * T3] : spec.floor.map ? [Math.sqrt(3) * spec.cube, 3 * spec.cube] : [1.2, 1.2];
    const strip = (mat, a, b, tx, tz, x0 = -half, x1 = half) => K.sheet(mat, [x0, 0, z(a)], [x1 - x0, 0, 0], [0, 0, z(b - a)], { to: up, uv: [x0 / tx, a / tz, x1 / tx, b / tz] });
    const G = edge + 1.8, N = edge + 1.35, m = spec.mat && line.ways[spec.mat.way] && (d > 0 ? 0 : 1) === spec.mat.way ? spec.mat : null;
    if (F) { const k = edge + 2 * T3; strip(M.edge, edge - .06, k, 2 * T3, 2 * T3 + .06); strip(M.floor, k, G, w, deep); } else strip(M.edge, edge - .06, edge + .34, .5, .4);
    if (F); else if (m) { strip(M.tread, edge + .34, N, .5, .5, m.from, m.to); strip(M.floor, N, G, w, deep, m.from, m.to); for (const [a, b] of [[-half, m.from], [m.to, half]]) strip(M.floor, edge + .34, G, w, deep, a, b); } else strip(M.floor, edge + .34, G, w, deep);
    strip(M.grooves, G, G + .5, F ? T3 : .4, .5); strip(M.floor, G + .5, wall, w, deep);
    K.sheet(M.low, [-half, -.16, z(edge - .06)], [2 * half, 0, 0], [0, .16, 0], { to: inn, color: '#a7a392' }); K.sheet(M.low, [-half, -PIT - .2, z(edge)], [2 * half, 0, 0], [0, PIT + .04, 0], { to: inn, color: '#57534b' });
    for (let i = 0; i < bays; i++) {
      const x = -half + i * bay, R = d > 0 ? [x + bay, -bay] : [x, bay]; // reading direction of whoever faces the wall
      if (spec.seams) K.patch(M.wall, (u, v) => [R[0] + R[1] * u, high * v, z(wall - .38 * v * v)], 5, 8, { to: [x, 1, 0] }); else K.sheet(M.wall, [R[0], 0, z(wall)], [R[1], 0, 0], [0, high, z(-.32)], { to: inn, step: .7 });
      K.sheet(M.bands[d > 0 ? 0 : 1], [R[0], high, z(wall - .4)], [R[1], 0, 0], [0, .56, z(-.2)], { to: inn, uv: [i % 3 / 3, 0, i % 3 / 3 + 1 / 3, 1] });
    }
    if (F) { // a ledge of tiles to sit on, slim pilasters of the same tiles
      const f = wall - .5, n = 2 * half / T3; K.sheet(M.relief, [-half, .1, z(f)], [2 * half, 0, 0], [0, .34, 0], { to: inn, uv: [0, 0, n / 4, .25] }); K.sheet(M.relief, [-half, .44, z(f)], [2 * half, 0, 0], [0, 0, z(.5)], { to: up, uv: [0, 0, n / 4, .25] }); K.sheet(M.plain, [-half, 0, z(f + .05)], [2 * half, 0, 0], [0, .1, 0], { to: inn, color: '#111213' });
      for (let i = 0; i <= bays; i++) { const c = -half + i * bay, x0 = Math.max(-half, c - .16), x1 = Math.min(half, c + .16), g = wall - .42, y = [0, .44, 0]; K.sheet(M.relief, [x0, .44, z(g)], [x1 - x0, 0, 0], [0, high - .44, 0], { to: inn, uv: [0, 0, .25, 1.375], step: .5 }); for (const [q, s] of [[x0, 1], [x1, -1]]) K.sheet(M.relief, [q, .44, z(g)], [0, 0, z(.42)], [0, high - .44, 0], { to: [q - s * 9, 1, z(g)], uv: [0, 0, .33, 1.375], step: .5 }); }
    } else for (let i = 0; i <= bays; i++) { // a pilaster between two bays, jointed like the wall
      const c = -half + i * bay, x0 = Math.max(-half, c - .27), x1 = Math.min(half, c + .27), f = wall - .42, cut = .035; K.sheet(M.plain, [x0 + cut, 0, z(f)], [x1 - x0 - 2 * cut, 0, 0], [0, high, 0], { to: inn, color: spec.pillar, step: .5 });
      for (const [q, s] of [[x0, 1], [x1, -1]]) { K.sheet(M.plain, [q, 0, z(f + cut)], [s * cut, 0, z(-cut)], [0, high, 0], { to: [q - s * .5, 1, 0], color: spec.pillar, step: .5 }); K.sheet(M.plain, [q, 0, z(f + cut)], [0, 0, z(.42)], [0, high, 0], { to: [q - s * 9, 1, z(f)], color: spec.pillar, step: .5 }); }
      for (const y of spec.joints) { K.sheet(M.plain, [x0 + cut, y - .011, z(f - .001)], [x1 - x0 - 2 * cut, 0, 0], [0, .022, 0], { to: inn, color: '#1d1e20' }); for (const [q, s] of [[x0, 1], [x1, -1]]) K.sheet(M.plain, [q - s * .001, y - .011, z(f + cut)], [0, 0, z(.42)], [0, .022, 0], { to: [q - s * 9, 1, z(f)], color: '#1d1e20' }); }
    }
    K.sheet(M.plain, [-half, high, z(wall)], [2 * half, 0, 0], [0, 0, z(-.42)], { to: [0, -9, 0], color: '#1a1b1c' });
    K.sheet(M.plain, [-half, high + .56, z(wall - .6)], [2 * half, 0, 0], [0, .36, 0], { to: inn, color: '#141414' }); K.sheet(M.plain, [-half, 2.98, z(wall - .6)], [2 * half, 0, 0], [0, 0, z(-1.1)], { to: [0, -9, z(wall)], color: '#2a251d' });
    K.block(M.plain, -half, 2.72, Math.min(z(lamp - .3), z(lamp - .12)), half, 3.02, Math.max(z(lamp - .3), z(lamp - .12)), { color: beam, step: 3 });
    for (let x = -half + .1; x < half - 1; x += 1.6) { K.block(M.glow, x, 2.69, Math.min(z(lamp - .1), z(lamp + .1)), Math.min(half, x + 1.54), 2.73, Math.max(z(lamp - .1), z(lamp + .1)), { glow: .8, step: 9, skip: '+y' }); }
    K.block(M.plain, -half, 2.73, Math.min(z(lamp - .13), z(lamp + .13)), half, 2.84, Math.max(z(lamp - .13), z(lamp + .13)), { color: '#3d3f41', step: 3 }); for (const [o, y] of [[-.34, 2.93], [-.34, 2.86], [.2, 2.92]]) K.tube(M.plain, [[-half, y, z(lamp + o)], [half, y, z(lamp + o)]], .022, { sides: 5, color: '#1c1d1e' });
    for (let x = -half + 7; x < half; x += 14.7) { K.block(M.plain, x - .11, 2.5, Math.min(z(lamp + .22), z(lamp + .42)), x + .11, 2.66, Math.max(z(lamp + .22), z(lamp + .42)), { color: '#c9ccca' }); K.tube(M.plain, [[x, 2.66, z(lamp + .32)], [x, 2.98, z(lamp + .32)]], .015, { sides: 5, color: '#55585a' }); } // loudspeakers
    for (let x = -half + 2.45; x < half; x += bay) K.block(M.plain, x - .03, 2.8, Math.min(z(lamp - .2), z(wall - .6)), x + .03, 2.86, Math.max(z(lamp - .2), z(wall - .6)), { color: '#2b2a28', step: 9 });
  }
  K.under(rows, .13); for (const d of D) { // behind the vault, over the tracks, the current rail on its hangers
    const c = d * p.gap / 2; K.block(M.plain, -half - 40, WIRE, c - .05, half + 40, WIRE + .13, c + .05, { color: '#4b4a47', step: 4 });
    for (let x = -half + 4; x < half; x += 9.8) { const h = arch(V, wall - .15, c) - .02; K.block(M.plain, x - .035, WIRE + .13, c - .035, x + .035, h, c + .035, { color: '#3a3937' }); K.block(M.plain, x - .35, h - .05, c - .12, x + .35, h, c + .12, { color: '#2c2b2a' }); K.block(M.plain, x - .06, WIRE + .13, c - .42, x + .06, WIRE + .18, c + .42, { color: '#55534e' }); }
  }
  // ---- vault, duct, pit and tracks
  K.under(rows.map(l => ({ ...l, power: 1.6 })), .015); const W = wall - .15, bow = []; if (V.pier) bow.length = 0; else if (V.flat) bow.push([-W, V.spring], [-W, V.crown], [-W, V.crown], [W, V.crown], [W, V.crown], [W, V.spring]); else for (let i = 0; i <= 28; i++) { const a = PI * i / 28; bow.push([-W * Math.cos(a), arch(V, W, -W * Math.cos(a))]); }
  if (bow.length) K.sweep(M.vault, bow, -half, half, { to: [0, 3], tile: [V.pitch, V.concrete || V.plain ? V.pitch : 1], step: 2.4 });
  if (spec.duct) { const r = spec.duct.r, y = V.crown - r - .1, ring = []; for (let i = 0; i <= 10; i++) { const a = PI * 2 * i / 10; ring.push([.25 + r * Math.cos(a), y + r * Math.sin(a)]); } K.under(rows, .2).sweep(M.plain, ring, -half, half, { to: [.25, y], away: true, color: spec.duct.color, step: 2.4 }); }
  if (spec.ducts) for (const d of D) { // a pipe for fresh air over each platform, with its collars and grilles
    const { r, y, off } = spec.ducts, c = d * (wall - off), ring = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [c - r * Math.sin(PI * 2 * i / n), y - r * Math.cos(PI * 2 * i / n)]); K.under(rows, .22).sweep(M.duct, ring(r), -half, half, { to: [c, y], away: true, color: '#d2d0ca', tile: [1.4, 2 * r * 20 * Math.sin(PI / 20)], step: 2.4 });
    for (let x = -half + 1.5; x < half; x += 3) K.sweep(M.plain, ring(r + .018, 14), x - .035, x + .035, { to: [c, y], away: true, color: '#8b8f91', step: 9 }); for (let x = -half + 3; x < half - 1; x += 4.4) { const q = c - d * r * .55, b = y - r * .9; K.block(M.plain, x - .36, b - .07, q - .13, x + .36, b + .1, q + .13, { color: '#8b8f91', skip: '+y' }); K.sheet(M.faces, [x - .33, b - .073, q - .1], [.66, 0, 0], [0, 0, .2], { to: [x, -9, q], uv: faces().at.vent }); }
    for (let x = -half + 4.4; x < half; x += 6) for (const s of [-1, 1]) K.tube(M.plain, [[x, y + r * .5, c + s * r * .85], [x, arch(V, W, c + s * r * .85), c + s * r * .85]], .008, { sides: 4, color: '#3a3c3d' });
  }
  K.under(rows, .05); const reach = half + 45; K.sheet(M.stones, [-reach, -PIT - .16, -edge], [2 * reach, 0, 0], [0, 0, 2 * edge], { to: [0, 9, 0], uv: [0, 0, reach, edge], step: 2 });
  for (const s of D) {
    const c = s * p.gap / 2; for (const r of D) { const z = c + r * .836; K.block(M.low, -reach, -PIT - .14, z - .035, reach, -PIT + .05, z + .035, { skip: '-y+y-x+x', color: '#5b4a3c', step: 5 }); K.sheet(M.low, [-reach, -PIT + .05, z - .035], [2 * reach, 0, 0], [0, 0, .07], { to: [0, 9, 0], color: '#c5cbd0', step: 5 }); }
    for (let x = -half - 24; x < half + 24; x += .62) K.block(M.low, x - .11, -PIT - .16, c - 1.2, x + .11, -PIT - .07, c + 1.2, { skip: '-y', color: '#6e675b', step: 3 });
  }
  // ---- the ends: tunnel mouth, the way out beside it, stairs and hall
  const arc = (z, w) => 2.3 + 1.75 * Math.sqrt(Math.max(0, 1 - (z / w) ** 2)), mouth = z => arc(z, edge), BORE = edge + .34, tube = [[-BORE, -PIT - .2]]; for (let i = 0; i <= 20; i++) { const z = -BORE * Math.cos(PI * i / 20); tube.push([z, arc(z, BORE)]); } tube.push([BORE, -PIT - .2]); // wider than the mouth, for the trains to clear it
  for (const e of D) {
    const X = e * half, back = [0, 1, 0]; K.under(rows, .05);
    K.sweep(M.dark, tube, Math.min(X, e * (half + 45)), Math.max(X, e * (half + 45)), { to: [0, 0], color: '#6d675c', step: 3 }); K.sheet(M.cap, [e * (half + 44), -2, -edge - 1], [0, 0, 2 * edge + 2], [0, 7, 0], { to: back, color: '#000' });
    const cols = [], low = z => Math.abs(z) <= edge - .001 ? mouth(z) : Math.abs(z) > lane && Math.abs(z) < shut ? PASS.high : 0;
    for (const [a, b, n] of [[-W, -shut, 1], [-shut, -lane, 3], [-lane, -edge, 2], [-edge, edge, 24], [edge, lane, 2], [lane, shut, 3], [shut, W, 1]]) { if (b - a < .01) continue; const A = [], B = []; for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n, m = (a + b) / 2; A.push([X, Math.abs(m) < edge ? mouth(z) : low(m), z]); B.push([X, Math.max(arch(V, W, z), PASS.high), z]); } cols.push([A, B, Math.abs(a + b) / 2]); }
    K.under(rows, F ? .34 : .1); if (F || Y) for (const [A, B, m] of cols) if (m > edge && !(m > lane && m < shut)) { const C = A.map(p => [p[0], PASS.high, p[2]]); K.web(F && m < lane ? M.relief : M.tile, A, C, 5, { to: back, uv: (i, j, q) => F && m < lane ? [q[2] / T3 / 4, q[1] / T3 / 4] : [q[2], q[1]] }); A.splice(0, A.length, ...C); }
    for (const [A, B, m] of cols) K.web(m > edge && m < lane ? M.plain : M.vault, A, B, 5, { to: back, uv: (i, j, q) => [q[2] / V.pitch, V.concrete || V.plain ? q[1] / V.pitch : q[1]], color: m > edge && m < lane ? (F ? V.concrete : spec.ends ?? '#cfcdc4') : '#b9b7b0' });
    if (F) for (const d of D) { // beside the tunnel: a lamp, the number of the track, a hoop to hold
      const c = d * (edge + lane) / 2, q = X - e * .02, h = X - e * .4; K.block(M.glow, Math.min(X, X - e * .1), 2.36, c - .3, Math.max(X, X - e * .1), 2.41, c + .3, { glow: .7, step: 9 }); K.sheet(M.signs, [q, 1.86, c - e * .19], [0, 0, e * .38], [0, .2, 0], { to: back, uv: S.at['via' + (d > 0 ? 0 : 1)] }); K.tube(M.plain, Array.from({ length: 13 }, (_, i) => { const a = PI * (i - 1) / 10; return i && i < 12 ? [h, .78 + .16 * Math.sin(a), d * (edge + .3) - .16 * Math.cos(a)] : [h, 0, d * (edge + .3) + (i ? .16 : -.16)]; }), .022, { color: '#b4b8ba' });
    }
    for (const d of D) way(e, d); hall(e);
  }
  function way(e, d) {
    const x0 = e * half, x1 = e * (half + PASS.flat), x2 = e * far, a = d * lane, b = d * shut, m = (a + b) / 2, ramp = x => (Math.abs(x) - half - PASS.flat) / PASS.run * top;
    const row = [{ along: 'x', a: Math.min(x0, x1), b: Math.max(x0, x1), y: PASS.high - .1, c: m, power: .75 }]; for (let i = 0; i < 4; i++) { const x = x1 + (x2 - x1) * (i + .5) / 4; row.push({ along: 'z', a: Math.min(a, b), b: Math.max(a, b), y: ramp(x) + PASS.high - .1, c: x, power: .55 }); }
    K.under(row, .42); const roof = x => Math.min(ramp(x) + PASS.high + .1, top + 2.4);
    K.sheet(F ? M.relief : M.hall, [x0, 0, a], [x1 - x0, 0, 0], [0, 0, b - a], { to: [0, 9, 0], uv: F ? [0, 0, PASS.flat / T3 / 4, 2.6 / T3 / 4] : [0, 0, PASS.flat, 2.6] }); K.sheet(M.plain, [x0, PASS.high, a], [x1 - x0, 0, 0], [0, 0, b - a], { to: [0, -9, 0], color: lid });
    for (const z of [a, b]) { K.sheet(M.tile, [x0, 0, z], [x1 - x0, 0, 0], [0, PASS.high, 0], { to: [x0, 1, m], uv: [0, 0, 3, 2.5], step: .8 }); const A = [], B = []; for (let i = 0; i <= 10; i++) { const x = x1 + (x2 - x1) * i / 10; A.push([x, ramp(x) - .2, z]); B.push([x, roof(x), z]); } K.web(M.tile, A, B, 3, { to: [x1, 2, m], uv: (i, j, q) => [q[0], q[1]] }); }
    const A = [], B = []; for (let i = 0; i <= 8; i++) { const x = x1 + (x2 - x1) * i / 8; A.push([x, roof(x), a]); B.push([x, roof(x), b]); } K.web(M.plain, A, B, 2, { to: [x1, 0, m], color: lid });
    const st = b - d * (ESC.wide + .02), run = Math.abs(st - a), n = Math.round(top / .175); for (let i = 0; i < n; i++) { const x = x1 + (x2 - x1) * i / n, w = (x2 - x1) / n, y = top * i / n; K.sheet(M.hall, [x, y, a], [0, 0, st - a], [0, top / n, 0], { to: [x0, 1, m], uv: [0, 0, run, .17], color: '#a9a69c' }); K.sheet(M.hall, [x, y + top / n, a], [w, 0, 0], [0, 0, st - a], { to: [0, 99, 0], uv: [0, 0, .3, run] }); K.sheet(M.plain, [x, y + top / n + .003, a], [w * .16, 0, 0], [0, 0, st - a], { to: [0, 99, 0], color: '#d8d3c0' }); }
    K.web(M.plain, [[x1, 0, st], [x2, top, st]], [[x1, -.4, st], [x2, top - .4, st]], 6, { to: [x1, 1, a], color: '#8f9699' }); const mid = b - d * ESC.wide / 2; escalator(K, M, x1, x2, mid, top); const steps = new Kit().under(row, .42), [w, h] = treads(steps, M, x1, x2, mid, top), go = new THREE.Group(); for (const q of steps.meshes()) go.add(q); group.add(go); moving.push({ go, w, h });
    for (const [z, s] of [[a, 1], [st, -1]]) K.tube(M.plain, [[x1 - e * .3, .92, z + s * d * .07], [x1, .95, z + s * d * .07], [x2 - e * .02, top + .95, z + s * d * .07]], .021, { color: '#a4a9ab' });
    for (const l of row) if (l.along === 'x') K.block(M.glow, l.a + .3, l.y, m - .06, l.b - .3, l.y + .08, m + .06, { glow: 1, step: 9 }); else K.block(M.glow, l.c - .06, l.y + .06, l.a + .5, l.c + .06, l.y + .14, l.b - .5, { glow: 1, step: 9 });
    // over the opening: which streets these stairs lead to
    const k = spec.exits.findIndex(k => k.e === e); if (k >= 0) K.sheet(M.signs, [x0 - e * .04, PASS.high + .06, m - e * 1.25], [0, 0, e * 2.5], [0, .16, 0], { to: [0, 1, m], uv: S.at['exit' + k], glow: 1.1 });
  }
  function hall(e) {
    const x0 = e * far, x1 = e * end, H = HALL.wide, y1 = top + HALL.high, R = spec.room, dark = R.roof === 'black' ? '#3a3b3d' : '#cfd1d0', L = [-5, 0, 5].map(c => ({ along: 'x', a: Math.min(x0, x1) + .6, b: Math.max(x0, x1) - .6, y: y1 - .12, c, power: dim ? .74 : .62 })), mid = [(x0 + x1) / 2, top + 1.3, 0], long = x1 - x0;
    K.under(L, dim ? .27 : .4); K.sheet(M.hall, [x0, top, -H], [long, 0, 0], [0, 0, 2 * H], { to: mid, uv: [0, 0, Math.abs(long), 2 * H] }); K.sheet(M.roof, [x0, y1, -H], [long, 0, 0], [0, 0, 2 * H], { to: mid, uv: [0, 0, Math.abs(long), 2 * H] });
    for (const l of L) { K.block(M.plain, l.a - .05, l.y + .03, l.c - .13, l.b + .05, y1, l.c + .13, { color: '#333638', skip: '+y', step: 2 }); for (let x = l.a; x < l.b - .4; x += 1.26) K.block(M.glow, x, l.y, l.c - .09, Math.min(l.b, x + 1.21), l.y + .04, l.c + .09, { glow: .8, step: 9, skip: '+y' }); }
    for (const c of [-6.6, -2.6, 2.6, 6.6]) for (let k = 0; k < 3; k++) { const x = e * (far + 5.6 + k * 3.4); K.sheet(M.faces, [x - .45, y1 - .006, c - .27], [.9, 0, 0], [0, 0, .54], { to: mid, uv: faces().at.vent }); }
    const pane = (o, u, v, y = 2.2) => { K.sheet(M.tile, o, u, [0, y, 0], { to: mid, uv: [0, 0, Math.hypot(...u), y], step: 1 }); if (y > 2.21) return; const r = [o[0], o[1] + y, o[2]]; K.sheet(M.plain, r, u, [0, .1, 0], { to: mid, color: R.trim }); K.sheet(M.plain, [r[0], r[1] + .1, r[2]], u, [0, HALL.high - y - .1, 0], { to: mid, color: dark }); const s = Math.hypot(...u), n = [mid[0] - o[0], 0, mid[2] - o[2]], f = Math.abs(u[0]) > .1 ? [0, 0, Math.sign(n[2]) * .012] : [Math.sign(n[0]) * .012, 0, 0]; if (s > .2) K.sheet(M.plain, [o[0] + f[0], o[1], o[2] + f[2]], u, [0, .11, 0], { to: mid, color: '#4d5254' }); };
    // columns, and a beam from one to the other
    for (const [x, z] of COLUMNS) { const X = e * (far + x); for (const d of D) if (R.pier && x > 10) { K.block(M.steel, X - .25, top, d * z - .25, X + .25, y1 - .2, d * z + .25, { skip: '-y+y', step: .7 }); K.block(M.plain, X - .26, top, d * z - .26, X + .26, top + .1, d * z + .26, { color: '#2c2f31', skip: '-y' }); } else column(K, M, X, top, y1 - .2, d * z, .25, R.column); K.block(M.plain, X - .22, y1 - .2, -H, X + .22, y1, H, { color: dark, skip: '+y', step: 1.6 }); if (dim) for (const s of D) for (let q = -H; q < H - .1; q += 2) K.sheet(M.faces, [X + s * .223, y1 - .2, q], [0, 0, 2], [0, .07, 0], { to: [X + s * 9, top, q], uv: faces().at.hazard }); }
    // the beam over the gates says which lanes lead in
    const G = e * (far + HALL.lane), posts = p.blocks.filter(b => b.gate === e); K.block(M.plain, G - .1, top + 2.28, -H, G + .1, y1, H, { color: '#1b1d1e', skip: '+y', step: 2 }); for (const s of D) { K.block(M.glow, Math.min(G + s * .1, G + s * .13), top + 2.6, -H + .1, Math.max(G + s * .1, G + s * .13), top + 2.63, H - .1, { glow: .7, step: 9 }); posts.slice(0, -1).forEach((b, i) => { const c = (b.z1 + posts[i + 1].z0) / 2, wing = i >= posts.length / 2, way = (s === e) !== wing; K.sheet(M.faces, [G + s * .104, top + 2.33, c + s * .1], [0, 0, -s * .2], [0, .2, 0], { to: [G + s * 9, top, c], uv: faces().at[way ? 'go' : 'no'], glow: 1.1 }); }); }
    // a grooved strip from the stairs through the gates, for whoever finds the way with a stick
    for (const d of D) { const c = d * (lane + .7), a = e * (far + .3), b = e * (far + HALL.lane + 2.4); K.sheet(M.guide, [a, top + .004, c - .2], [b - a, 0, 0], [0, 0, .4], { to: mid, uv: [0, 0, Math.abs(b - a) / .4, 1] }); } K.sheet(M.guide, [e * (far + HALL.lane + 2.4) - .2, top + .004, -lane - .9], [.4, 0, 0], [0, 0, 2 * lane + 1.8], { to: mid, uv: [0, 0, 1, (2 * lane + 1.8) / .4] });
    stand(K, M, e * (far + 8), top, 0, S.at.net, e);
    // towards the platforms, with the two openings
    for (const [a, b] of [[-H, -shut], [-lane, lane], [shut, H]]) pane([x0, top, a], [0, 0, b - a]);
    for (const d of D) { K.sheet(M.plain, [x0, top + 2.4, d * lane], [0, 0, d * (shut - lane)], [0, HALL.high - 2.4, 0], { to: mid, color: dark }); hung(K, M, S.at['to' + (d > 0 ? 0 : 1)], x0 + e * .1, top + 2.4, d * (lane + shut) / 2, 3, .24, -e, { mat: M.signs }); }
    pane([x1, top, -H], [0, 0, 2 * H]);
    for (const [key, z] of [['net', -.95], ['near', .95]]) K.block(M.plain, Math.min(x0, x0 + e * .035), top + .57, z - .85, Math.max(x0, x0 + e * .035), top + 1.81, z + .85, { color: '#17191b', step: .8 }), K.sheet(M.signs, [x0 + e * .04, top + .62, z + e * .8], [0, 0, -e * 1.6], [0, 1.14, 0], { to: mid, uv: S.at[key] });
    for (const d of D) {
      const z = d * H, k = p.exits.findIndex(k => k.e === e && k.d === d && k.kind === 'stairs'), a = e * (far + UP.a), b = e * (far + UP.b);
      const l = p.links.findIndex(l => l.e === e && l.d === d), A0 = e * (far + LINK.a), B0 = e * (far + LINK.b), s = l < 0 ? x0 : B0; // where the wall begins
      if (l >= 0) {
        const z2 = d * (H + LINK.run + 1), C = (A0 + B0) / 2, lit = [{ along: 'x', a: Math.min(A0, B0), b: Math.max(A0, B0), c: z + d * 2, y: top + 2.35, power: .7 }]; K.sheet(M.plain, [x0, top + 2.4, z], [B0 - x0, 0, 0], [0, HALL.high - 2.4, 0], { to: mid, color: dark });
        K.sheet(M.signs, [C + d * 1.1, top + 2.12, z - d * .05], [-d * 2.2, 0, 0], [0, .27, 0], { to: mid, uv: S.at['link' + l], glow: 1.1 });
        K.under(lit, .4); K.sheet(M.hall, [A0, top, z], [B0 - A0, 0, 0], [0, 0, z2 - z], { to: [C, 99, z], uv: [0, 0, 2.3, 6] }); K.sheet(M.plain, [A0, top + 2.4, z], [B0 - A0, 0, 0], [0, 0, z2 - z], { to: [C, top, z], color: lid });
        for (const x of [A0, B0]) { K.sheet(M.tile, [x, top, z], [0, 0, z2 - z], [0, 2.4, 0], { to: [C, top + 1, z], uv: [0, 0, 6, 2.4] }); K.sheet(M.plain, [x + (C > x ? .01 : -.01), top + 1.2, z], [0, 0, z2 - z], [0, .3, 0], { to: [C, top + 1, z], color: p.links[l].line.color }); } K.sheet(M.tile, [A0, top, z2], [B0 - A0, 0, 0], [0, 2.4, 0], { to: [C, top + 1, z], uv: [0, 0, 2.3, 2.4] }); K.under(L, .4);
      }
      if (k < 0) { pane([s, top, z], [x1 - s, 0, 0]); continue; }
      pane([s, top, z], [a - s, 0, 0]); pane([b, top, z], [x1 - b, 0, 0]); K.sheet(M.plain, [a, top + 2.4, z], [b - a, 0, 0], [0, HALL.high - 2.4, 0], { to: mid, color: dark });
      K.sheet(M.signs, [(a + b) / 2 + d * 1.6, top + 2.42, z - d * .05], [-d * 3.2, 0, 0], [0, .16, 0], { to: mid, uv: S.at['exit' + k], glow: 1.1 });
      const z2 = d * (H + UP.run), rise = q => (Math.abs(q) - H) / UP.run * UP.rise, C = (a + b) / 2, l2 = [0, 1, 2].map(i => ({ along: 'x', a: Math.min(a, b), b: Math.max(a, b), c: z + (z2 - z) * (i + .5) / 3, y: top + rise(z + (z2 - z) * (i + .5) / 3) + 2.35, power: .5 }));
      K.under(l2, .45); for (const x of [a, b]) { const A = [], B = []; for (let i = 0; i <= 8; i++) { const q = z + (z2 - z) * i / 8; A.push([x, top + rise(q) - .2, q]); B.push([x, top + rise(q) + 2.4, q]); } K.web(M.tile, A, B, 3, { to: [C, top + 1, z], uv: (i, j, q) => [q[2], q[1]] }); }
      const A = [], B = []; for (let i = 0; i <= 8; i++) { const q = z + (z2 - z) * i / 8; A.push([a, top + rise(q) + 2.4, q]); B.push([b, top + rise(q) + 2.4, q]); } K.web(M.plain, A, B, 2, { to: [C, top, z], color: lid });
      const n = 20; for (let i = 0; i < n; i++) { const q = z + (z2 - z) * i / n, h = UP.rise / n, w = (z2 - z) / n; K.sheet(M.hall, [a, top + h * i, q], [b - a, 0, 0], [0, h, 0], { to: [C, top + 1, 0], color: '#a9a69c' }); K.sheet(M.hall, [a, top + h * (i + 1), q], [b - a, 0, 0], [0, 0, w], { to: [C, 99, q], uv: [0, 0, 3, .3] }); K.sheet(M.plain, [a, top + h * (i + 1) + .003, q], [b - a, 0, 0], [0, 0, w * .16], { to: [C, 99, q], color: '#2b2c2e' }); }
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(UP.b - UP.a, 2.6), group.userData.sky ??= new THREE.MeshBasicMaterial({ color: '#cfe0ee' })); sky.position.set(C, top + UP.rise + 1.1, z2); if (d > 0) sky.rotation.y = PI; group.add(sky); K.under(L, .4);
    }
    const lift = p.exits.find(k => k.e === e && k.kind === 'lift'), t = x1 - e * .03; if (lift) K.sheet(M.signs, [t, top, liftAt(p, lift) - e * .95], [0, 0, e * 1.9], [0, 2.2, 0], { to: mid, uv: S.at.doors });
    if (lift) { const z = liftAt(p, lift); for (const s of D) K.block(M.plain, Math.min(x1, x1 - e * .07), top, z + s * 1.02 - .07, Math.max(x1, x1 - e * .07), top + 2.33, z + s * 1.02 + .07, { color: '#a4aaad', skip: '-y' }); K.block(M.plain, Math.min(x1, x1 - e * .07), top + 2.2, z - .95, Math.max(x1, x1 - e * .07), top + 2.33, z + .95, { color: '#a4aaad' }); }
    machines(K, M, x1, top, e); booth(K, M, x1, top, -(lift ? Math.sign(liftAt(p, lift)) : 1) * 4.6, e); drinks(K, M, e * (far + 12.92), top, H, 1);
    posts.forEach((b, i) => post(K, M, b, i >= posts.length / 2, top, e));
  }
  // ---- benches, bins, fire boxes, lift
  K.under(rows, .12);
  if (!Y) for (const { kind, x, d } of p.things) {
    const z = v => d * v, lo = (a, b) => [Math.min(z(a), z(b)), Math.max(z(a), z(b))], face = (key, w, h, y, depth, glow = 0) => K.sheet(M.signs, [x + d * w / 2, y, z(depth)], [-d * w, 0, 0], [0, h, 0], { to: [x, 1, 0], uv: S.at[key], glow, step: .6 });
    if (kind === 'bench' && !F) bench(K, M, x, z(wall - .14), d, spec.bench);
    if (kind === 'bin') { const f = wall - (F ? .54 : .3), [a, b] = lo(f, f + .06); K.block(M.plain, x - .24, 0, a, x + .24, 1.28, b, { color: '#1f6b3f' }); face('bin', .46, 1.24, .02, f - .003); bin(K, M, x, z(f), d); }
    if (kind === 'fire') fire(K, M, x, 1.0, z(wall - .42), d, S.at.fire);
    if (kind === 'way') face(((x > 0) === (d > 0)) ? 'wayL' : 'wayR', .5, .25, 1.72, wall - .34, .9);
    if (kind === 'maps') { const w = p.bay / 2 - .16, f = wall - .56, [a, b] = lo(f, wall); K.block(M.plain, x - w, 0, a, x + w, 2.1, b, { color: '#e4e6e4', skip: '-y+y' + (d > 0 ? '+z' : '-z'), step: .6 }); K.block(M.glow, x - w, 2.02, lo(f - .06, f)[0], x + w, 2.09, lo(f - .06, f)[1], { glow: 1, step: 9 }); for (const [key, at] of [['net', -.62], ['near', .62]]) K.sheet(M.signs, [x + d * (at + .58), 1.05, z(f - .004)], [-d * 1.16, 0, 0], [0, .9, 0], { to: [x, 1, 0], uv: S.at[key], glow: 1 }); K.sheet(M.plain, [x - w, .95, z(f - .003)], [2 * w, 0, 0], [0, .02, 0], { to: [x, 1, 0], color: '#3c4748' }); K.sheet(M.signs, [x - d * 1.28 + d * .11, .1, z(f - .005)], [-d * .22, 0, 0], [0, 1.9, 0], { to: [x, 1, 0], uv: S.at.totem }); }
    if (kind === 'lift') {
      const [a, b] = lo(wall - 1.45, wall); K.block(M.plain, x - 1.7, 0, a, x + 1.7, 2.62, b, { color: spec.shaft ?? '#eceded', skip: '-y' + (d > 0 ? '+z' : '-z'), step: .7 }); for (const [key, at] of [['net', -.82], ['near', .82]]) K.sheet(M.signs, [x + at + d * .76, 1.05, z(wall - 1.47)], [-d * 1.52, 0, 0], [0, 1.08, 0], { to: [x, 1, 0], uv: S.at[key] });
      const t = x + 1.86; K.block(M.plain, t - .12, 0, lo(wall - 1.62, wall - 1.4)[0], t + .12, 2.62, lo(wall - 1.62, wall - 1.4)[1], { color: '#e0c000', skip: '-y' }); K.sheet(M.signs, [t + d * .12, 0, z(wall - 1.63)], [-d * .24, 0, 0], [0, 2.6, 0], { to: [t, 1, 0], uv: S.at.totem });
      K.sheet(M.signs, [x - 1.71, 0, z(wall - .72) + .62], [0, 0, -1.24], [0, 2.15, 0], { to: [x - 9, 1, z(wall)], uv: S.at.doors });
    }
  }
  const screens = spec.doors ? doors(K, M, p, spec.doors) : null; if (screens) group.add(screens.group);
  const seen = K.meshes(); for (const m of seen) group.add(m);
  // What the polished floor shows: the station once more, upside down. The slab's own face hides it from across the tracks.
  const below = new THREE.Group(); below.scale.y = -1; for (const m of seen) if (![M.floor, M.feel, M.guide2, M.grooves, M.edge, M.tread, M.stones, M.hall, M.dark, M.cap, M.low, M.roof, M.tile, M.pane, M.guide].includes(m.material)) { const c = new THREE.Mesh(m.geometry, m.material); c.matrixAutoUpdate = false; c.userData.mirror = true; below.add(c); } group.add(below);
  // ---- ten metres of tunnel, laid again and again beside whoever rides through
  const T = new Kit().under([{ along: 'x', a: 3.5, b: 6.5, y: 2.2, c: BORE - .9, power: 2.2 }, { along: 'x', a: 3.5, b: 6.5, y: 2.2, c: .9 - BORE, power: 2.2 }], .16), bore = basic(null), bulb = basic(null); T.sweep(bore, tube, 0, 10, { to: [0, 0], color: '#8a8274', step: 1 });
  T.sheet(bore, [0, -PIT - .2, -BORE], [10, 0, 0], [0, 0, 2 * BORE], { to: [0, 9, 0], color: '#2a2622' }); for (const s of D) { T.block(bulb, 4.7, 2.2, s * (BORE - .06) - .04, 5.3, 2.32, s * (BORE - .06) + .04, { glow: 2.2, step: 9 }); for (const y of [1.05, 1.2, 1.35]) T.block(bore, 0, y, s * (BORE - .05) - .03, 10, y + .05, s * (BORE - .05) + .03, { color: '#3d3a36', step: 2 }); }
  const tunnel = T.meshes().map(m => { const i = new THREE.InstancedMesh(m.geometry, m.material, 40); i.count = 0; i.frustumCulled = false; group.add(i); return i; }), cap = seen.find(m => m.material === M.cap), spot = new THREE.Matrix4();
  /** x: where somebody rides, or null when nobody does. Fills the dark beyond this station with tunnel. */
  function dig(x) {
    cap.visible = x === null; let n = 0; if (x !== null) for (let k = Math.floor(x / 10) - 14; k < x / 10 + 14; k++) { const at = k * 10, e = half + 44; if (at + 10 <= -e || at >= e) for (const t of tunnel) t.setMatrixAt(n, spot.makeTranslation(at, 0, 0)); else continue; n++; }
    for (const t of tunnel) { t.count = n; t.instanceMatrix.needsUpdate = true; }
  }
  // ---- the displays
  const boards = [0, 1].map(i => new Board(line.ways[i].stops.at(-1)[0], line)), plate = new THREE.PlaneGeometry(1.5, .44), body = new THREE.BoxGeometry(.1, .52, 1.6), black = new THREE.MeshBasicMaterial({ color: '#0d0f0e' }), rod = new THREE.BoxGeometry(.03, 1, .03);
  const board = (i, x, y, z, turn, up) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; g.add(new THREE.Mesh(body, black)); for (const s of D) { const f = new THREE.Mesh(plate, shown[i]); f.position.x = s * .055; f.rotation.y = s * PI / 2; g.add(f); if (up > y + .3) { const r = new THREE.Mesh(rod, black); r.scale.y = up - y - .26; r.position.set(0, (up - y + .26) / 2, s * .6); g.add(r); } } group.add(g); }, shown = boards.map(b => { const m = new THREE.MeshBasicMaterial({ map: b.map }); m.color.setScalar(1.25); return m; });
  // beyond the beam with the tubes, so that nothing of them is hidden behind it
  [1, -1].forEach((d, i) => { for (const x of spec.boards ?? [-half * .5, half * .18, half * .8]) board(i, x, spec.board?.y ?? 3.08, d * (wall - (spec.board?.off ?? 2.72)), 0, arch(V, W, wall - (spec.board?.off ?? 2.0)) - .06); });
  for (const e of D) [1, -1].forEach((d, i) => board(i, e * (far + .11), top + 2.1, d * .95, 0, 0));
  // ---- the arms of the turnstiles and the bars of the swinging gates
  const gates = [], arms = new Kit().under([], 1), swing = new Kit().under([], 1), bars = basic(null), u = new THREE.Vector3(0, -1, 1).normalize(); for (let i = 0; i < 3; i++) { const q = new THREE.Vector3(0, 0, .5).applyAxisAngle(u, i * 2 * PI / 3); arms.tube(bars, [[0, 0, 0], q.toArray()], .019, { sides: 8, color: '#9da3a6' }); } arms.drum(bars, [0, 0, 0], .05, .1, 'z', { sides: 12, color: '#5e6467' });
  swing.tube(bars, [[0, .3, 0], [0, .95, 0], [0, .95, .74], [0, .92, .83], [0, .86, .85], [0, .76, .8], [0, .42, .14], [0, .36, 0]], .019, { sides: 8, color: '#9da3a6' }); for (const y of [.36, .86]) swing.drum(bars, [0, y, 0], .032, .09, 'y', { sides: 10, color: '#6f7578' }); const arm = arms.meshes()[0].geometry, wing = swing.meshes()[0].geometry;
  for (const e of D) { const l = p.blocks.filter(b => b.gate === e); for (let i = 0; i + 1 < l.length; i++) { const wide = i >= l.length / 2, x = (l[i].x0 + l[i].x1) / 2, m = new THREE.Mesh(wide ? wing : arm, bars); m.position.set(wide ? x + e * .72 : x, top + (wide ? 0 : .84), wide ? (l[i].z0 + l[i].z1) / 2 + .07 : l[i].z1 + .03); group.add(m); gates.push({ x, z: (l[i].z1 + l[i + 1].z0) / 2, open: 0, turn(k) { if (wide) m.rotation.y = -e * 1.45 * k; else m.setRotationFromAxisAngle(u, k * 2 * PI / 3); } }); } }
  // ---- who waits here
  const people = []; for (const { kind, x, d } of p.things) if (kind === 'bench' && !spec.lean) for (let i = 0; i < 3; i++) if (hash(x * 10, d, i) < .3) people.push({ x: x - .65 + i * .65, z: d * (wall - .46 - (Y?.seat ?? 0)), yaw: d > 0 ? 0 : PI, sits: true, seed: hash(x * 10, i, 77 + d) });
  for (let i = 0; i < 26; i++) { const d = i & 1 ? 1 : -1, h = hash(i, 91), x = -half * .9 + half * 1.8 * h; if (people.some(q => !q.sits && q.z * d > 0 && Math.abs(q.x - x) < 1)) continue; people.push({ x, z: d * (edge + 1 + 1.3 * hash(i, 92)), yaw: (d > 0 ? 0 : PI) + (hash(i, 93) - .5) * 1.6, seed: hash(i, 94), reads: hash(i, 95) < .5 }); }
  /** The steps of the escalators, t seconds on. */
  const roll = t => { for (const { go, w, h } of moving) { const k = t * ESC.speed / Math.abs(w) % 1; go.position.set(w * k, h * k, 0); } };
  return { group, boards, gates, people, dig, roll, slide: screens?.slide, sky: group.userData.sky, dispose() { group.traverse(o => o.geometry?.dispose()); for (const m of [...seen.map(m => m.material), ...(screens ? [screens.rim] : []), ...boards]) { if (!m.map?.userData?.shared) m.map?.dispose(); m.dispose?.(); } } };
}
/** Height of the vault, or of a flat ceiling, at a distance from the middle. */
export const arch = (v, w, z) => v.pier ? v.spring + (v.crown - v.spring) * Math.sqrt(Math.max(0, 1 - ((Math.abs(z) - (v.pier + v.wall) / 2) / ((v.wall - v.pier) / 2)) ** 2)) : v.flat ? v.crown : v.spring + (v.crown - v.spring) * Math.sqrt(Math.max(0, 1 - (z / w) ** 2));
