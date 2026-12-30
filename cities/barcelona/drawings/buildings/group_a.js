import { Sheet, GLASS, front, box, tint, THREE, storey } from './kit.js';
import { drum, cap, spire } from '../../../../src/landmarks/kit.js';
import { sides } from '../../../../src/landmarks/shapes.js';
/* Notable buildings, group a. By the number of the house on the map. */

const made = new Map();
/** One painted sheet, kept: `tall` ones repeat upwards. */
const sheet = (key, W, H, paint, tall = false, ppm = 64) => { let s = made.get(key); if (!s) { s = new Sheet(W, H, ppm); paint(s); s.tall = tall; made.set(key, s); } return s; };
const fit = (F, s) => F.w < s.W * .5 ? F.w / s.W : Math.round(F.w / s.W);
/** A sheet along a wall from y0 to y1 (over the ground of its part), its floors counted from y0. */
const run = (w, F, s, y0, y1, up, out = 0) => { if (y1 > y0 + .05) w.hang(F, s, -F.w / 2, F.w / 2, y0 + up, y1 + up, out, [0, 0, fit(F, s), (y1 - y0) / s.H]); };
const eachWall = (w, u, fn) => { for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (F.w > .2) fn(F, lo < .3 ? 0 : lo, u.base - w.base); } };

/* Casa Bloc (1932-36): pilotis, then duplex flats: a red access gallery and a white floor over it, three times. */
function casaBloc(w, units) {
  const duplex = sheet('cbD', 4.8, 5.8, s => {
    s.r(0, 0, 4.8, 5.8, '#e8e0cc');
    s.r(0, .15, 4.8, 2.55, '#a9462f').r(0, 2.3, 4.8, .4, 'rgba(50,15,5,.4)');
    s.r(.35, .15, .9, 2.1, '#5a2a20').win(1.7, 1.1, 1.3, 1, { edge: '#d9d2c0', rim: .06, cols: 3, rows: 1, bar: '#d9d2c0', sill: 0 }).r(3.5, .15, .9, 2.1, '#8c3a29');
    s.r(0, 1.2, 4.8, .06, '#4c4c4c'); for (let x = 0; x < 4.8; x += .2) s.r(x, .15, .025, 1.05, 'rgba(60,60,60,.75)');
    s.r(4.55, .15, .25, 2.55, '#eee8d8');
    s.r(0, 0, 4.8, .15, '#f1ecdd').r(0, 2.7, 4.8, .18, '#f1ecdd');
    for (const [x, ww] of [[.45, 1.5], [2.9, 1.1]]) s.r(x - .06, 3.74, ww + .12, 1.32, '#cfc6b0').r(x, 3.8, ww, 1.2, GLASS).r(x, 4.35, ww, .65, '#7d5f46').r(x + ww / 2 - .03, 3.8, .06, 1.2, '#6b5844');
    s.r(2.35, 0, .08, 5.8, '#9aa0a0');
  }, true);
  const end = sheet('cbE', 3.6, 2.9, s => { s.r(0, 0, 3.6, 2.9, '#e8e0cc').r(1.1, .9, 1.4, 1.35, '#cfc6b0').r(1.16, .96, 1.28, 1.23, GLASS).r(1.16, 1.6, 1.28, .59, '#7d5f46'); }, true);
  const porch = sheet('cbP', 4.8, 3.2, s => { s.r(0, 0, 4.8, 3.2, '#39342e').r(.5, 0, 1.4, 2.4, '#4b4238').r(2.7, .9, 1.5, 1.4, '#2a3b4c').r(0, 2.75, 4.8, .45, '#d9d1bc'); });
  for (const u of units) eachWall(w, u, (F, lo, up) => {
    const top = u.h, long = F.w > 8;
    if (lo === 0) { w.hang(F, porch, -F.w / 2, F.w / 2, up, up + 3.2, 0, [0, 0, fit(F, porch), 1]); w.hang(F, porch, -F.w / 2, F.w / 2, up - 4, up, 0, [0, .9, 1, .95]); if (long) { const n = Math.round(F.w / 4.8); for (let i = 0; i <= n; i++) w.put(F, [drum(.22, .22, 3.2, -F.w / 2 + .3 + i * (F.w - .6) / n, 0, .3, '#e9e4d6', 8)], up); } }
    const y0 = lo || 3.2, tall = u.h > 21;
    run(w, F, long && !tall ? duplex : end, y0, top, up);
    if (long && !tall) for (let y = 3.2; y < top - 1; y += 5.8) w.put(F, [box(F.w + .2, .14, .6, 0, y + .08, .28, '#f1ecdd')], up);
    w.put(F, [box(F.w + .1, .3, .35, 0, top + .1, -.05, '#efe9da')], up);
    if (long) { w.put(F, [box(F.w, .06, .06, 0, top + 1.1, -.2, '#8f9595')], up); for (let x = -F.w / 2; x <= F.w / 2; x += 2.4) w.put(F, [box(.06, .9, .06, x, top + .65, -.2, '#8f9595')], up); }
  });
  for (const u of units) w.cap(u.ring, u.h + u.base - w.base, '#b9a58c', u.holes);
}

/* Palau Episcopal: a rusticated stone foot, ochre walls with sgraffito and the sainted bishops, tile eaves. */
function palau(w, units) {
  const foot = sheet('paF', 3.6, 4.6, s => { s.stone('#b3a284', 1.1, .5, 'rgba(50,35,18,.45)'); s.win(1.2, 1.5, 1.2, 1.8, { edge: '#c9b995', rim: .2, cols: 2, rows: 3, bar: '#2f2b26' }); for (let i = 1; i < 6; i++) s.r(1.2 + i * .2, 1.5, .035, 1.8, '#2f2b26'); s.r(0, 4.3, 3.6, .3, '#d0c09c'); });
  const sgraffito = sheet('paS', 7.2, 4.8, s => {
    s.r(0, 0, 7.2, 4.8, '#d2ad83'); s.stains(10, .06);
    const ink = '#f0ddbd', panel = (x, wd) => { s.r(x, .65, wd, 3.55, ink).r(x + .12, .77, wd - .24, 3.31, '#bd936a'); for (let y = .85; y < 4.05; y += .22) s.disc(x + .06, y, .045, '#9a7450').disc(x + wd - .06, y, .045, '#9a7450'); };
    for (const x of [.35, 4.95]) { panel(x, 1.9); const c = x + .95; s.shape([[c - .55, 1.05], [c - .28, 2.9], [c + .28, 2.9], [c + .55, 1.05]], ink).disc(c, 3.2, .3, '#9a7450').disc(c, 3.17, .2, ink).shape([[c - .2, 3.32], [c, 3.75], [c + .2, 3.32]], ink).line([[c + .5, 1.1], [c + .5, 3.35]], .06, ink).line([[c - .18, 1.2], [c - .05, 2.7]], .05, '#9a7450').line([[c + .2, 1.2], [c + .08, 2.6]], .05, '#9a7450'); }
    s.r(2.7, .45, 1.8, 3.8, ink).r(2.85, .5, 1.5, 3.6, '#bd936a'); s.win(3.05, .5, 1.1, 3, { edge: '#e6d2ae', rim: .1, cols: 2, rows: 5, bar: '#4a3020', sill: 0 }).r(3.05, .5, 1.1, 1.1, '#6a4128').r(3.57, .5, .06, 1.1, '#3a2416');
    s.r(2.55, .35, 2.1, .16, '#8d7a62').r(2.55, 1.55, 2.1, .08, '#22201d'); for (let x = 2.58; x < 4.65; x += .17) s.r(x, .5, .035, 1.1, '#22201d');
    s.r(0, 0, 7.2, .25, ink); for (let x = 0; x < 7.2; x += .3) s.r(x, .06, .14, .13, '#a17b55');
  }, true);
  const rough = sheet('paR', 3.2, 3.4, s => { s.stone('#a89a80', .55, .3, 'rgba(50,35,18,.4)', 0, 0, 3.2, 3.4, .14).win(1.2, 1.1, .8, 1.4, { top: 'round', edge: '#c6b593', rim: .14, cols: 2, rows: 2 }); }, true);
  const quoin = sheet('paQ', .8, 1.2, s => { s.r(0, 0, .8, 1.2, '#c4ab82').r(0, .58, .8, .04, '#7d6848').r(0, 0, .8, .04, '#7d6848').r(.55, .62, .25, .56, '#d2ad83'); }, true);
  for (const u of units) {
    const high = u.h > 10;
    eachWall(w, u, (F, lo, up) => {
      if (lo === 0) { w.hang(F, foot, -F.w / 2, F.w / 2, up - 4, up, 0, [0, 0, 1, .1]); w.hang(F, foot, -F.w / 2, F.w / 2, up, up + Math.min(4.6, u.h), 0, [0, 0, fit(F, foot), Math.min(1, u.h / 4.6)]); }
      const y0 = lo || Math.min(4.6, u.h), s = high ? sgraffito : rough; run(w, F, F.w < 4 ? rough : s, y0, u.h, up);
      if (F.w > 6 && high) for (const e of [-1, 1]) w.hang(F, quoin, e * F.w / 2 - (e > 0 ? .8 : 0), e * F.w / 2 + (e < 0 ? .8 : 0), up + y0, up + u.h, .05, [0, 0, 1, (u.h - y0) / 1.2]);
      if (F.w > .6) w.put(F, [box(F.w + .15, .25, .35, 0, u.h - .25, .05, '#cdb88e'), box(F.w + .5, .18, .8, 0, u.h + .02, .2, '#9c5a3c')], up);
    });
    const up = u.base - w.base; w.cap(u.ring, u.h + up - .03, '#a9593f', u.holes);
  }
}

/* The water tower of the Ciutadella (1874-80): bare brick, deep buttresses, tall narrow arches, and the tank of water on top. */
function diposit(w, units) {
  const brick = sheet('dpB', 3, 2.4, s => { s.stone('#a95c3b', .3, .12, 'rgba(70,30,12,.35)', 0, 0, 3, 2.4, .16); }, true, 80);
  const bay = sheet('dpA', 3, 9.6, s => { s.stone('#a95c3b', .3, .12, 'rgba(70,30,12,.35)', 0, 0, 3, 9.6, .16); s.fill(.3, 0, 2.4, 8.9, 'round', '#c4764c').fill(.52, 0, 1.96, 8.65, 'round', '#6c3322'); s.win(.8, .7, 1.4, 7.5, { top: 'round', edge: null, cols: 2, rows: 8, bar: '#33241c', deep: .25 }); s.r(.52, 4.6, 1.96, .2, '#b8694a'); });
  for (const u of units) {
    const main = u.area > 500, top = u.h;
    eachWall(w, u, (F, lo, up) => {
      run(w, F, brick, lo || -4, top, up);
      if (main && lo === 0 && F.w > 2.6) { const n = Math.max(1, Math.floor(F.w / 3.3)), bw = Math.min(3, F.w / n - .1); for (let i = 0; i < n; i++) { const c = -F.w / 2 + (i + .5) * F.w / n; w.hang(F, bay, c - bw / 2, c + bw / 2, up, up + 9.6, .05); } }
      w.put(F, [box(F.w + .2, .25, .45, 0, top - 1.1, .06, '#bd7049'), box(F.w + .3, .3, .6, 0, top - .1, .1, '#bd7049'), box(F.w + .1, .9, .3, 0, top + .45, -.1, '#a95c3b'), box(F.w + .2, .15, .42, 0, top + .95, -.1, '#cdb08c')], up);
    });
    const up = u.base - w.base; if (main) w.cap(u.ring, top + up + .35, '#2f5866', u.holes);
    else { w.cap(u.ring, top + up, '#a95c3b', u.holes); const x = u.ring.reduce((a, p) => a + p[0], 0) / u.ring.length, z = u.ring.reduce((a, p) => a + p[1], 0) / u.ring.length; w.add(spire(3.6, 1.8, x, top + up, z, '#9c5238', 4, Math.PI / 4 + .75)); }
  }
}

/* The old Damm brewery (1905): cream walls between ochre pilasters, four floors of arched windows, battlements all round, the name on the
   corner to the south, and the water tower with the star. */
function damm(w, units) {
  const cream = '#eee2c2', ochre = '#cf8246', gold = '#dba94f';
  const bay = sheet('daB', 6, 17.4, s => {
    s.r(0, 0, 6, 17.4, cream); s.stains(8, .05);
    for (let i = 0; i < 4; i++) { const y = 1.3 + i * 4.1; s.fill(2.05, y, 1.9, 2.45, 'low', ochre).win(2.35, y, 1.3, 2.15, { top: 'low', edge: null, cols: 3, rows: 4, bar: '#4d4a44' }).r(2, y - .18, 2, .18, ochre); }
    s.r(0, 0, .65, 17.4, ochre).r(5.35, 0, .65, 17.4, ochre).r(0, 0, 6, .8, '#b96f3d').r(0, 8.7, 6, .3, ochre).r(0, 16.7, 6, .3, ochre).r(0, 17.1, 6, .3, '#b5662f'); for (let x = .2; x < 6; x += .4) s.r(x, 16.45, .2, .25, ochre);
  });
  const crown = (F, top, up) => { const P = [box(F.w + .2, 1, .4, 0, top + .5, -.1, ochre)]; const n = Math.max(1, Math.floor(F.w / 1.2)); for (let i = 0; i < n; i++) P.push(box(.55, .6, .4, -F.w / 2 + (i + .5) * F.w / n, top + 1.3, -.1, ochre)); w.put(F, P, up); };
  for (const u of units) {
    const main = u.area > 500, small = u.h < 6;
    eachWall(w, u, (F, lo, up) => {
      if (!main) { run(w, F, storey({ skin: 'render', color: cream, trim: ochre, window: 'small', w: 2.6, h: 3 }), lo || -4, u.h, up); w.put(F, [box(F.w + .2, .3, .4, 0, u.h, .05, ochre)], up); return; }
      if (lo === 0) w.hang(F, bay, -F.w / 2, F.w / 2, up - 4, up, 0, [0, .001, 1, .04]);
      const n = Math.max(1, Math.round(F.w / 6)), y0 = lo || 0; if (F.w < 3) w.hang(F, storey({ skin: 'render', color: cream, trim: ochre, window: 'none' }), -F.w / 2, F.w / 2, up + y0, up + u.h); else w.hang(F, bay, -F.w / 2, F.w / 2, up + y0, up + u.h, 0, [0, y0 / 17.4, n, u.h / 17.4]);
      crown(F, u.h, up); if (F.w > 14) for (const e of [-1, 1]) w.put(F, [box(1.1, u.h + 2.2, .5, e * (F.w / 2 - .55), (u.h + 2.2) / 2, .1, ochre)], up);
    });
    w.cap(u.ring, u.h + u.base - w.base - (small ? 0 : .05), small ? '#a8a39a' : '#b4785a', u.holes);
  }
  // the name, on the corner that looks south
  let best = null; for (const u of units) if (u.area > 500) for (const F of sides(u.ring)) if (F.w > 15 && (!best || F.z > best.F.z)) best = { F, u };
  if (best) {
    const { F, u } = best, up = u.base - w.base, wd = F.w - 2.2;
    const name = sheet('daN', 18, 5.2, s => {
      s.r(0, 0, 18, 5.2, gold); s.r(3.8, 3.3, 10.4, .12, ochre); s.text('FABRICA DE CERVEZA', 9, 4.25, 1.15, '#2e1f16', '600 1px Arial, sans-serif', 10); s.text('S. A. DAMM', 9, 1.7, 1.8, '#2e1f16', '700 1px Arial, sans-serif', 10.5);
      for (const [x, c] of [[1.8, '#c79a2e'], [16.2, '#b3261e']]) { s.disc(x, 1.8, .9, '#f4ead0'); s.shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .3 : .75; return [x + Math.cos(a) * r, 1.8 + Math.sin(a) * r]; }), c); }
    }, false, 56);
    w.hang(F, name, -wd / 2, wd / 2, up + 16.6, up + 21.8, .3);
    w.put(F, [box(wd, 5.2, .3, 0, 19.2, .1, gold), box(wd * .6, .9, .45, 0, 22.2, .1, ochre), box(wd * .62, .25, .55, 0, 21.8, .15, ochre)], up);
    for (let x = -wd * .28; x <= wd * .29; x += wd * .07) w.put(F, [box(.55, .55, .45, x, 22.9, .1, ochre)], up);
  }
  // the tower
  const x = 1362.5, z = -3017, shaft = sheet('daT', 4.4, 4.4, s => { s.r(0, 0, 4.4, 4.4, cream).fill(1.45, 1.2, 1.5, 2.35, 'round', ochre).win(1.7, 1.2, 1, 2.1, { top: 'round', edge: null, cols: 2, rows: 4, bar: '#4d4a44' }).r(1.35, 1, 1.7, .2, ochre).r(0, 0, .45, 4.4, ochre).r(3.95, 0, .45, 4.4, ochre).r(0, 4.15, 4.4, .25, ochre); }, true);
  const k = Math.SQRT1_2, ring = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [x + a * 8.8 * k, z + b * 8.8 * k]);
  for (const F of sides(ring)) { w.hang(F, shaft, -F.w / 2, F.w / 2, 0, 31, .02, [0, 0, 2, 31 / 4.4]); crown(F, 31, 0); }
  w.cap(ring, 31, '#b4785a');
  const sign = sheet('daS', 6, 2.6, s => { s.r(0, 0, 6, 2.6, '#e0a43a').r(.2, .2, 5.6, 2.2, '#a9261d').text('Damm', 3, 1.3, 1.6, '#fdf6e4', 'italic 700 1px Georgia, serif', 5); });
  for (const F of sides(ring)) { w.hang(F, sign, -2.8, 2.8, 33, 35.4, .15); w.put(F, [box(5.8, 2.5, .2, 0, 34.2, 0, '#8a2018'), box(.15, 1.4, .15, -2.4, 32.3, 0, '#8b8f90'), box(.15, 1.4, .15, 2.4, 32.3, 0, '#8b8f90')]); }
  const star = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .75 : 1.8; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), { depth: .3, bevelEnabled: false });
  w.add(tint(star.translate(0, 0, -.15).rotateY(.1).translate(x, 37.6, z), '#e8b92e'), box(.15, 1.6, .15, x, 36, z, '#8b8f90'));
  // the chimney in the yard
  w.add(box(4, 5, 4, 1399, 2.5, -2998, '#9c4c34'), drum(1.7, 1.05, 33, 1399, 5, -2998, '#a8553a', 8), drum(1.3, 1.3, .5, 1399, 35, -2998, '#e3d4b2', 8), drum(1.1, 1.25, 1.2, 1399, 38, -2998, '#8c422e', 8));
}

/* La Model (1888-1904): six galleries of cells round one watch tower, the administration on Entença, and the wall round it all. */
const HUB = [-1389.5, -68];
/** Where each gallery ends. */
const ARMS = [[-1469.7, -47], [-1410.2, 8.5], [-1351.5, -32], [-1325.7, -85], [-1371.7, -131.5], [-1425.7, -107.4]];
function model(w, units) {
  const ochre = sheet('moC', 3.2, 3.55, s => { s.r(0, 0, 3.2, 3.55, '#e2cb97'); s.stains(8, .08); for (let y = .5; y < 3.4; y += .55) s.r(0, y, 3.2, .025, 'rgba(120,90,50,.25)'); s.fill(.9, 1.25, 1.4, 1.65, 'low', '#b9775c').r(1.13, 1.45, .94, 1.15, '#20262c'); for (let i = 1; i < 5; i++) s.r(1.13 + i * .188, 1.45, .035, 1.15, '#8a8f90'); s.r(1.13, 2.02, .94, .04, '#8a8f90').r(0, 0, 3.2, .16, '#b9775c'); }, true);
  const tall = sheet('moT', 6, 12, s => { s.r(0, 0, 6, 12, '#e2cb97'); s.win(1.2, 1.5, 3.6, 9.4, { top: 'round', edge: '#b4704a', rim: .35, cols: 4, rows: 9, bar: '#52504a' }); });
  // the face on Entença: a dark stone foot, two floors of arched windows and a row of square ones under the tiles
  const face = sheet('moF', 3.6, 17.4, s => {
    s.stone('#cfc6ae', 1.2, .55, 'rgba(70,60,40,.3)'); s.stone('#8b8067', .9, .45, 'rgba(40,30,15,.45)', 0, 0, 3.6, 4.6);
    s.win(1.15, 1.2, 1.3, 2.7, { top: 'round', edge: '#a89d82', rim: .22, cols: 2, rows: 4, bar: '#2f2b26' });
    for (const y of [5.6, 9.6]) s.fill(.85, y, 1.9, 3, 'low', '#9a927c').win(1.15, y, 1.3, 2.6, { top: 'low', edge: null, cols: 2, rows: 3, bar: '#4a3f33' });
    s.win(1.2, 14.1, 1.2, 1.9, { edge: '#9a927c', rim: .2, cols: 2, rows: 2, bar: '#4a3f33' });
    s.r(0, 4.6, 3.6, .35, '#8b8067').r(0, 13.4, 3.6, .4, '#9a927c').r(0, 16.8, 3.6, .6, '#a39a82').r(0, 4.95, .22, 11.85, '#b3aa91').r(3.38, 4.95, .22, 11.85, '#b3aa91');
  });
  const roof = '#99553f', H = 14.2;
  for (const u of units) {
    const thin = u.area < 1.5 * Math.max(...u.walls.map(([a, b, c, d]) => Math.hypot(c - a, d - b))); // the strip that closes a gallery
    const admin = u.h > 17, lantern = !thin && u.h > 15 && u.area < 150, up = u.base - w.base, top = thin ? H : u.h;
    if (admin && u.area < 60 && u.ring.every(p => p[1] - p[0] > 1470)) { for (const F of sides(u.ring)) w.hang(F, face, -F.w / 2, F.w / 2, up, 17.4 + up, .02, [0, 0, fit(F, face), 1]); w.cap(u.ring, 17.4 + up, roof); continue; } // a sliver of the front that the map raises on its own
    if (lantern) { eachWall(w, u, (F, lo, b) => { w.put(F, [box(F.w, u.h - 13.4, .2, 0, (u.h + 13.4) / 2, -.1, '#e2cb97')], b); }); w.cap(u.ring, u.h + up, roof); continue; }
    eachWall(w, u, (F, lo, b) => {
      const y0 = lo || -4;
      if (admin) {
        if (!lo) run(w, F, ochre, -4, 0, b); w.hang(F, face, -F.w / 2, F.w / 2, (lo || 0) + b, u.h + b, 0, [0, (lo || 0) / 17.4, fit(F, face), u.h / 17.4]);
        w.put(F, [box(F.w + .5, .2, .9, 0, u.h, .25, '#9c5a3c')], b); const n = Math.floor(F.w / 10.8); if (F.w > 8) for (let i = 0; i <= n; i++) { const x = -F.w / 2 + .6 + i * (F.w - 1.2) / Math.max(1, n); w.put(F, [box(1.1, 1.8, .7, x, u.h + .5, .1, '#b3aa91'), box(1.4, .3, 1, x, u.h + 1.5, .1, '#8b8067')], b); } return;
      }
      w.hang(F, ochre, -F.w / 2, F.w / 2, y0 + b, top + b, 0, [0, y0 / 3.55, fit(F, ochre), top / 3.55]);
      if (!lo && (u.h === H || thin) && F.w > 13 && F.w < 17) w.hang(F, tall, -3, 3, b + .5, b + 12.5, .06);
      if (F.w > 1) w.put(F, [box(F.w + .2, .25, .4, 0, top, .05, '#b4704a')], b);
    });
    w.cap(u.ring, top + up - .03, top === H ? '#a8947c' : roof, u.holes);
  }
  // the tiled roof of each gallery, from the tower out to its gable
  for (const [ex, ez] of ARMS) {
    const L = Math.hypot(ex - HUB[0], ez - HUB[1]), dx = (ex - HUB[0]) / L, dz = (ez - HUB[1]) / L, nx = -dz, nz = dx, half = 7.6, rise = 3;
    const P = (a, b, y) => [HUB[0] + dx * a + nx * b, y, HUB[1] + dz * a + nz * b];
    for (const s of [-1, 1]) w.add(tris([P(9, s * half, H), P(L, s * half, H), P(L, 0, H + rise), P(9, 0, H + rise)], roof, s < 0));
    w.add(tris([P(L - .05, -half, H), P(L - .05, half, H), P(L - .05, 0, H + rise)], '#e2cb97', true));
  }
  const [hx, hz] = HUB;
  w.add(drum(12, 12, 19, hx, 0, hz, '#e2cb97', 8, Math.PI / 8), drum(12.5, 12.5, .5, hx, 19, hz, '#b4704a', 8, Math.PI / 8), drum(13, 3.5, 4, hx, 19.5, hz, roof, 8, Math.PI / 8), drum(3.6, 3.6, 4.5, hx, 22.5, hz, '#e0c791', 8), cap(4, 3.4, hx, 27, hz, '#6f7f7a', 12), spire(.25, 3, hx, 30.2, hz, '#3a3a38'));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, F = { x: hx, z: hz, yaw: a + Math.PI / 8 }; w.put(F, [box(2.2, 2.6, .2, 0, 16.4, 11.1, '#2b3338'), box(1, 2.2, .2, 0, 24.8, 3.4, '#2b3338')]); }
  entrancePavilion(w, units);
  wallRound(w, units);
}
/** The gate on Entença: a taller body with a great arched door and the name. */
function entrancePavilion(w, units) {
  let best = null; for (const u of units) if (u.h > 17 && u.area > 500) for (const F of sides(u.ring)) { const q = F.z - F.x; if (F.w > 20 && (!best || q > best.q)) best = { q, F, u }; }
  if (!best) return; const { F, u } = best, up = u.base - w.base;
  const gate = sheet('moG', 11, 21, s => { s.stone('#c2b89e', 1.1, .5, 'rgba(60,45,25,.35)'); s.fill(2.6, 0, 5.8, 7.6, 'round', '#8b8067').fill(3.3, 0, 4.4, 6.8, 'round', '#2b211a').r(5.46, 0, .08, 4.6, '#15100c'); for (let x = 1.4; x < 8; x += 2.7) s.win(x + .1, 9.3, 2, 3.4, { top: 'round', edge: '#8b8067', rim: .25, cols: 2, rows: 4, bar: '#4a3f33' }); s.r(1.5, 14, 8, 1.6, '#ded4ba').text('PRESÓ MODEL', 5.5, 14.8, .95, '#4a3a28', '700 1px Georgia, serif', 7.4); s.rose(5.5, 18.2, 1.2, '#8b8067', 8); s.r(0, 20.4, 11, .6, '#8b8067').r(0, 0, .6, 21, '#a89d82').r(10.4, 0, .6, 21, '#a89d82'); });
  w.hang(F, gate, -5.5, 5.5, up, up + 21, .45);
  w.put(F, [box(11, 21, .4, 0, 10.5, .2, '#c2b89e'), box(11.8, .4, 1.1, 0, 21.2, .1, '#8b8067'), ...[-5, -2.5, 0, 2.5, 5].map(x => box(.9, 1, .7, x, 21.9, .1, '#b3aa91'))], up);
}
/** A flat face of three or four corners, seen from above (and outward). */
function tris(pts, color, flip) {
  const q = flip ? [...pts].reverse() : pts, P = []; for (let i = 1; i < q.length - 1; i++) P.push(...q[0], ...q[i], ...q[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return tint(g, color);
}
function wallRound(w, units) {
  const k = Math.SQRT1_2, to = p => [(p[0] - p[1]) * k, (p[0] + p[1]) * k], from = (a, b) => [(a + b) * k, (b - a) * k];
  const all = units.flatMap(u => u.ring).map(to), A = all.map(p => p[0]), B = all.map(p => p[1]), a0 = Math.min(...A) - 1, a1 = Math.max(...A) + 2, b0 = Math.min(...B) - 2, b1 = Math.max(...B) + 2;
  const gate = units.filter(u => u.h > 17 && u.area > 150).flatMap(u => u.ring).map(to).map(p => p[1]), g0 = gate.length ? Math.min(...gate) : b0, g1 = gate.length ? Math.max(...gate) : b0;
  const plaster = sheet('moW', 6, 6, s => { s.r(0, 0, 6, 6, '#cdb385'); s.stains(14, .1); s.r(0, 0, 6, 1, '#a9967a').r(0, 5.6, 6, .4, '#b4704a').r(0, 0, .5, 6, '#c0a577'); });
  const side = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1) return; for (const F of [front(...p, ...q), front(...q, ...p)]) w.hang(F, plaster, -F.w / 2, F.w / 2, -3, 6, .4, [0, -.5, Math.round(F.w / 6), 1]); w.put(front(...p, ...q), [box(L + .8, .3, 1.1, 0, 6.1, 0, '#b8a078')]); };
  side(from(a1, b0), from(a1, b1)); side(from(a0, b0), from(a1, b0)); side(from(a1, b1), from(a0, b1)); side(from(a0, b1), from(a0, g1 + 1)); side(from(a0, g0 - 1), from(a0, b0));
  for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) { const [x, z] = from(a, b); w.add(drum(1.9, 1.9, 8.5, x, -.5, z, '#cdb385', 8), drum(2.2, 2.2, 1.8, x, 8, z, '#3b4448', 8), spire(2.7, 1.6, x, 9.8, z, '#a65a41', 8)); }
}

/* The Seminari Conciliar (Elies Rogent, 1878-1904): pink walls between stone corners, windows framed in stone, a cornice on brackets,
   tile roofs, the eight-sided turret, and on Diputació an ashlar front with a mosaic over the door and a saint in a niche. */
function seminari(w, units) {
  const trim = '#d6c49c', pink = '#d69c85';
  const bays = sheet('seB', 4.4, 14.2, s => {
    s.r(0, 0, 4.4, 14.2, pink); s.stains(8, .05); s.stone('#bcab89', 1.1, .5, undefined, 0, 0, 4.4, 1.2);
    s.win(1.45, 1.7, 1.5, 2.1, { edge: trim, rim: .2, cols: 2, rows: 3 }); for (let i = 1; i < 7; i++) s.r(1.45 + i * .214, 1.7, .035, 2.1, '#2f2b26');
    s.fill(1.1, 5.2, 2.2, 4.1, 'round', trim).win(1.4, 5.2, 1.6, 3, { edge: trim, rim: .12, cols: 2, rows: 4, bar: '#6b3f30' }).disc(2.2, 8.6, .22, pink);
    s.r(1.1, 10.4, 2.2, 2.1, trim); for (const x of [1.35, 2.3]) s.r(x, 10.6, .75, 1.7, GLASS).r(x + .35, 10.6, .05, 1.7, '#6b3f30');
    s.r(0, 12.9, 4.4, 1.3, '#cdb991'); for (let x = .15; x < 4.4; x += .7) s.r(x, 13.1, .25, .8, '#8f7c5a');
  });
  for (const u of units) {
    const up = u.base - w.base, H = u.h, turret = H > 17 && u.area < 100;
    eachWall(w, u, (F, lo, b) => {
      if (H < 6) { run(w, F, storey({ skin: 'stone', color: '#bcab89', trim, window: 'none' }), lo || -4, H, b); return; }
      if (lo === 0) w.hang(F, bays, -F.w / 2, F.w / 2, b - 4, b, 0, [0, 0, 1, .08]);
      const y0 = lo || 0, tall = Math.max(H, 14.2); if (F.w < 2.5) w.hang(F, storey({ skin: 'render', color: pink, trim, window: 'none' }), -F.w / 2, F.w / 2, b + y0, b + H);
      else w.hang(F, bays, -F.w / 2, F.w / 2, b + y0, b + H, 0, [0, y0 / tall, fit(F, bays), H / tall]);
      w.put(F, [box(F.w + .5, .3, .9, 0, H, .25, trim)], b); if (F.w > 2) for (let x = -F.w / 2 + .5; x < F.w / 2; x += 1.45) w.put(F, [box(.25, .55, .55, x, H - .42, .2, trim)], b);
      if (F.w > 8 && H > 12) for (const e of [-1, 1]) w.put(F, [box(.9, H, .25, e * (F.w / 2 - .45), H / 2, .06, trim)], b);
    });
    const x = u.ring.reduce((a, p) => a + p[0], 0) / u.ring.length, z = u.ring.reduce((a, p) => a + p[1], 0) / u.ring.length;
    if (turret) w.add(spire(4.8, 3.6, x, H + up + .1, z, '#9c4e3a', 8), box(.16, 2, .16, x, H + up + 4.4, z, '#3a332c'), box(.9, .16, .16, x, H + up + 4.8, z, '#3a332c'));
    else w.cap(u.ring, H + up - .03, H < 6 ? '#a8a39a' : '#9c4e3a', u.holes);
  }
  // the front on Diputació, which looks south-east
  let best = null; for (const u of units) if (u.h > 17 && u.area > 300) for (const F of sides(u.ring)) { const q = F.x + F.z; if (F.w > 15 && (!best || q > best.q)) best = { q, F, u }; }
  if (!best) return; const { F, u } = best, up = u.base - w.base, W = 15, H = u.h;
  const facade = sheet('seF', W, 17.4, s => {
    s.stone('#cdb094', 1.3, .5, 'rgba(80,55,35,.3)', 0, 0, W, 17.4, .14);
    s.fill(4.3, 0, 6.4, 7.4, 'round', '#b89b7b').ring(7.5, 4.2, 2.75, .18, '#8f7258').fill(5.3, 0, 4.4, 6.3, 'round', '#a58a6c').fill(5.6, 0, 3.8, 6, 'round', '#2f5a9a').r(5.6, 0, 3.8, 4, '#4a2f1f').r(7.46, 0, .08, 4, '#2a1a10');
    for (let i = 0; i < 9; i++) s.disc(6 + i * .375, 4.5, .17, i === 4 ? '#b9342b' : ['#d9b45a', '#c9764a', '#e8dcc0'][i % 3]); s.disc(7.5, 5.2, .3, '#e0bb55').shape([[7.1, 4.2], [7.5, 5], [7.9, 4.2]], '#b9342b');
    s.fill(6.4, 8.4, 2.2, 3.5, 'round', '#b89b7b').fill(6.7, 8.6, 1.6, 2.9, 'round', '#6d5542').shape([[7, 8.6], [7.25, 10.3], [7.75, 10.3], [8, 8.6]], '#efece2').disc(7.5, 10.6, .28, '#efece2').r(6.1, 8, 2.8, .45, '#a58a6c');
    for (const x of [.9, 11.3]) { s.win(x + .2, 1.2, 2.4, 2, { edge: '#b89b7b', cols: 3, rows: 2, bar: '#2f2b26' }); s.win(x + .2, 5.9, 2.4, 3, { edge: '#b89b7b', rim: .3, cols: 2, rows: 4, bar: '#7a3f34', glass: '#7a3f34' }); s.r(x - .1, 10.9, 3, 2.3, '#b89b7b'); for (let i = 0; i < 3; i++) s.r(x + .1 + i * .93, 11.1, .72, 1.9, GLASS); s.r(x - .1, 14.6, 3, 1.5, '#b89b7b'); for (let i = 0; i < 5; i++) s.fill(x + .1 + i * .57, 14.7, .38, 1.2, 'round', '#3a2c22'); }
    for (let y = 0; y < 17.4; y += 1) s.r(0, y, .7, .5, '#b89b7b').r(W - .7, y, .7, .5, '#b89b7b'); s.r(0, 16.7, W, .7, '#b89b7b');
  });
  w.hang(F, facade, -W / 2, W / 2, up, up + H, .5);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-W / 2 - .5, 0], [W / 2 + .5, 0], [0, 2]].map(p => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false });
  w.put(F, [box(W, H, .45, 0, H / 2, .22, '#cdb094'), box(W + 1, .4, 1.3, 0, H, .3, '#b89b7b'), tint(g.translate(0, H + .2, -.1), '#cdb094'), box(.2, 1.8, .2, 0, H + 3, .2, '#3a332c'), box(.9, .2, .2, 0, H + 3.3, .2, '#3a332c'), ...[-6.5, -5, -3.5, -2, -.6, .6, 2, 3.5, 5, 6.5].map(x => box(.3, .8, 1, x, H - .55, .5, '#b89b7b'))], up);
}

export const BUILDINGS = {
  4544641: { build: model },
  6048325: { build: damm },
  3305898: { build: diposit },
  2760891: { build: casaBloc },
  653842: { build: palau },
  5777959: { build: seminari },
};
