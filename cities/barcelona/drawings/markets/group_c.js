import { market, naves, entrance, Sheet, THREE, flat, box, rod, hash, sides, walls } from './kit.js';
/* Markets, group c. By the number of the house on the map.
   Drawn from photographs: Canyelles, Bon Pastor and (its shutters and brick only) Besòs. La Mercè, Sant Martí and the Sagrada Família
   are put together from what is written about them, so their shapes are a likeness, not a survey. */

const once = make => { let s; return () => s ??= make(); };
/** The wall of these rings nearest to (x, z), and where along it that point falls. */
const nearest = (rings, x, z, min = 6) => { let best; for (const ring of rings) for (const F of sides(ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), u = Math.max(-F.w / 2, Math.min(F.w / 2, (x - F.x) * c - (z - F.z) * s)), d = Math.hypot(F.x + u * c - x, F.z - u * s - z); if (F.w >= min && (!best || d < best.d)) best = { d, F, u }; } return best; };
/** A sheet of `wide` metres hung on the wall nearest to (x, z), no wider than that wall. */
const hung = (w, rings, x, z, sheet, wide, y0, y1, out = .12) => { const b = nearest(rings, x, z); if (!b) return; const W = Math.min(wide, b.F.w - .4), u = Math.max(-b.F.w / 2 + W / 2 + .2, Math.min(b.F.w / 2 - W / 2 - .2, b.u)); w.hang(b.F, sheet, u - W / 2, u + W / 2, y0, y1, out); };

/* Canyelles: red brick in thin courses, half-round grilled windows, little square ones above, a grey band under the eaves and a wide
   gable of ribbed grey metal edged in red, with the name in thin letters. */
const canWall = once(() => { const s = new Sheet(7.6, 8.6, 70).r(0, 0, 7.6, 8.6, '#a14a37'); s.stone('#a14a37', .28, .09, 'rgba(70,25,12,.25)', 0, 0, 7.6, 7, .12); for (let y = .6; y < 7; y += .6) s.r(0, y, 7.6, .035, 'rgba(50,15,8,.3)');
  s.disc(3.8, 1.2, 2.05, '#8a3b2a').disc(3.8, 1.2, 1.78, '#a8a49a').disc(3.8, 1.2, 1.6, '#3b4650'); for (let x = 2.3; x < 5.4; x += .24) s.r(x, 1.2, .04, Math.sqrt(Math.max(0, 2.56 - (x - 3.8) ** 2)), '#b9bbb6'); for (let y = 1.45; y < 2.8; y += .24) { const k = Math.sqrt(2.56 - (y - 1.2) ** 2); s.r(3.8 - k, y, k * 2, .04, '#b9bbb6'); }
  s.r(1.6, 0, 4.4, 1.2, '#a14a37').r(1.6, 1.02, 4.4, .2, '#b3ab9e'); for (const x of [1.3, 5.6]) s.win(x, 4.6, .7, .75, { edge: '#b3ab9e', rim: .07, cols: 2, rows: 2 });
  s.r(0, 7, 7.6, 1.6, '#8d9193'); for (let x = 0; x < 7.6; x += 1.9) s.win(x + .15, 7.15, 1.6, 1.25, { edge: '#c3c5c4', rim: .06, glass: '#5b6a72', bar: '#9fa3a3', cols: 4, rows: 3, sill: 0 }); return s.r(0, 8.45, 7.6, .15, '#8c2f2c').stains(10, .05); });
const canGable = once(() => { const s = new Sheet(34, 5, 40).r(0, 0, 34, 5, '#a7aaa8'); for (let y = 0; y < 5; y += .22) s.r(0, y, 34, .07, 'rgba(40,45,50,.3)'); for (let x = 0; x < 34; x += 2.6) s.r(x, 0, .05, 5, 'rgba(40,45,50,.3)'); return s.text('Mercat  de  Canyelles', 17, 1.6, 1.25, '#f7f7f2', '500 1px Arial, sans-serif', 17); });
function canyelles(w, units) {
  const eave = 8.6, rise = 4.6, main = units.filter(u => u.area >= 60), rings = main.map(u => u.ring), dx = -.4416, dz = -.8972;
  const yaw = Math.atan2(-dz, dx), P = 44, v0 = 289.2 * Math.sin(yaw) - 6632.4 * Math.cos(yaw) - P / 2;
  for (const u of main) { walls(w, u.ring, canWall(), 0, eave); for (const F of sides(u.ring)) w.put(F, [box(F.w, 4, .1, 0, -2, -.06, '#8a5a48')]);
    const top = naves(w, u.ring, { type: 'gable', yaw, P, v0, eave, rise, color: '#8e3f38', gable: '#a7aaa8' });
    // the south gable: ribbed metal, the name, the red edge
    const F = nearest([u.ring], 296, -6607.6).F, c = Math.cos(F.yaw), s = Math.sin(F.yaw), at = (t, y, out) => [F.x + t * c + out * s, y, F.z - t * s + out * c];
    const n = 16, high = t => { const k = Math.max(-F.w / 2 + .05, Math.min(F.w / 2 - .05, t)), p = at(k, 0, -.05); return top([p[0], p[2]]); };
    for (let i = 0; i < n; i++) { const a = -F.w / 2 + i * F.w / n, b = a + F.w / n, ya = high(a), yb = high(b), U = t => (t + F.w / 2) / F.w;
      w.tri(canGable(), [at(a, eave, .1), at(b, eave, .1), at(b, yb, .1), at(a, ya, .1)], [[U(a), 0], [U(b), 0], [U(b), (yb - eave) / 5], [U(a), (ya - eave) / 5]], [s, 0, c]);
      w.add(rod(at(a, ya + .05, .22), at(b, yb + .05, .22), .2, '#8c2f2c', .2, 4)); }
  }
  entrance(w, rings, { x: 274.8, z: -6612.6, width: 5, height: 3.4, text: 'MERCAT DE CANYELLES', canopy: { color: '#8c2f2c' }, board: { bg: '#8d9193', ink: '#fff', h: .8 } });
}

/* Bon Pastor: a long white box of upright fins, its top falling away to the east, over a plain white ground floor set back under it. */
const bpGround = once(() => { const s = new Sheet(6, 4.6, 40).r(0, 0, 6, 4.6, '#e6e5df'); for (let x = 0; x < 6; x += 2) s.r(x, 0, .025, 4.6, 'rgba(60,60,55,.25)'); return s.r(0, 0, 6, .25, '#8f8f88').stains(8, .05); });
const fins = once(() => { const s = new Sheet(3.2, 8, 80).r(0, 0, 3.2, 8, '#a9adae'); for (let x = 0; x < 3.2; x += .32) s.r(x, 0, .15, 8, '#f1f1ed').r(x + .15, 0, .05, 8, '#7d8284'); return s; });
const bpName = once(() => { const s = new Sheet(26, 2.2, 70); s.mat({ alphaTest: .5 }); return s.text('MERCAT BON PASTOR', 13, 1.1, 1.9, '#3b3d40', '600 1px Arial, sans-serif', 25.6); });
const bpStair = once(() => { const s = new Sheet(6.5, 4.2, 50).r(0, 0, 6.5, 4.2, '#4a4b49').r(.3, 0, 5.9, 3.9, '#232526'); for (let i = 0; i < 12; i++) s.r(.6 + i * .34, 0, .36, .25 + i * .25, i % 2 ? '#5d5f5d' : '#535553'); return s.line([[.6, 1.2], [4.8, 4.1]], .08, '#b9bcbc'); });
function bonPastor(w, units) {
  const low = 4.4, top = x => 12 - Math.max(0, Math.min(1, (x - 3741) / 67)) * 2.2, out = .7;
  for (const u of units) {
    walls(w, u.ring, bpGround(), 0, low + .2); walls(w, u.ring, bpGround(), -4, 0);
    for (const F of sides(u.ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), p = (t, y, o = out) => [F.x + t * c + o * s, y, F.z - t * s + o * c], a = -F.w / 2 - out * .6, b = -a, ya = top(p(a, 0)[0]), yb = top(p(b, 0)[0]), m = (b - a) / 3.2;
      w.tri(fins(), [p(a, low), p(b, low), p(b, yb), p(a, ya)], [[0, 0], [m, 0], [m, (yb - low) / 8], [0, (ya - low) / 8]], [s, 0, c]);
      w.add(flat([p(a, low), p(a, low, -.1), p(b, low, -.1), p(b, low)], [0, -1, 0], '#8b8e8c'), rod(p(a, ya), p(b, yb), .14, '#e8e8e4', .14, 4)); }
    for (const f of THREE.ShapeUtils.triangulateShape(u.ring.map(q => new THREE.Vector2(...q)), [])) { let t = f.map(i => u.ring[i]); if ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0) t = [t[0], t[2], t[1]]; w.add(flat(t.map(q => [q[0], top(q[0]) - .3, q[1]]), [0, 1, 0], '#b9bcb8')); }
  }
  const rings = units.map(u => u.ring);
  hung(w, rings, 3771, -5944, bpName(), 26, 6.6, 8.8, out + .12);
  hung(w, rings, 3787, -5944, bpStair(), 6.5, 0, 4.3);
  entrance(w, rings, { x: 3756, z: -5943.5, width: 4.5, height: 3.2 });
  entrance(w, rings, { x: 3743.5, z: -5968, width: 4.5, height: 3.2 });
}

/* Besòs: a long bar of buff brick, strip windows high up, and in white steel frames the roller shutters painted with the market. */
const shutter = once(() => { const s = new Sheet(5.2, 4.6, 60).r(0, 0, 5.2, 4.6, '#dcded9').r(.2, 0, 4.8, 3, '#8fb7cf').r(.2, 3.2, 4.8, 1.2, '#4f8a55');
  s.r(.3, 3.55, 2.7, .75, '#e8dfc8').text('MERCAT', 1.65, 3.92, .62, '#b8342c', '900 1px Arial, sans-serif', 2.5).text('Besòs', 3.95, 3.85, .85, '#f3ead2', 'italic 700 1px Georgia, serif', 1.9);
  s.r(.2, 2, 4.8, 1, '#c5453a'); const c = ['#e09a35', '#d9c63d', '#6d9a3f', '#b8342c']; for (let i = 0; i < 46; i++) s.disc(.4 + hash(i, 1) * 4.4, 1.9 + hash(i, 2) * .9, .14, c[i % 4]);
  s.shape([[1.5, .9], [2.2, 1.6], [3.1, 1.2], [3.5, 1.7], [3.4, .5], [3.1, .9], [2.2, .3]], '#b8342c').disc(1.95, 1.05, .09, '#fff').disc(4.1, .7, .4, '#e3a53e').disc(.9, .55, .42, '#3f7f5a').disc(.85, 1.45, .35, '#2f5d9a');
  for (let y = .12; y < 4.4; y += .13) s.r(.2, y, 4.8, .02, 'rgba(20,20,20,.18)'); return s.r(0, 3, 5.2, .2, '#e9eae6'); });
const besos = (w, units) => market(w, units, { axes: { x: 4554.6, z: -4095.7, dx: -.7071, dz: -.7071, L: 84.9, W: 23.1 }, eave: 8.4,
  wall: { skin: 'brick', color: '#c4a262', trim: '#d9d6cc', open: 'strip', base: .7, basecolor: '#9b9484', top: .5 },
  roof: { type: 'flat', color: '#a9aca8' }, parapet: { color: '#c9c5b8', h: .6 }, lantern: { width: 9, height: 1.6, length: 66, color: '#d5d7d2' },
  doors: [{ x: 4546.4, z: -4087.4, width: 6, height: 3.8, text: 'MERCAT DEL BESÒS', canopy: { color: '#e4e5e0' } }],
  extra(w, _, { rings }) { for (const [x, z] of [[4535, -4098], [4560, -4073], [4568, -4065], [4602, -4049], [4524, -4129]]) hung(w, rings, x, z, shutter(), 5.2, 0, 4.6); } });

/* La Mercè (1961): a concrete frame filled with exposed brick; the fronts of 2017–2020 hung with wooden slats like old shop shutters. */
const merceShutters = once(() => { const s = new Sheet(4.4, 3.9, 60).r(0, 0, 4.4, 3.9, '#8a5a30'); for (let i = 0; i < 4; i++) { const x = .08 + i * 1.08; s.r(x, .1, 1, 3.7, '#b47a42'); for (let y = .2; y < 3.7; y += .17) s.r(x + .07, y, .86, .07, 'rgba(50,25,8,.45)'); s.r(x, .1, .07, 3.7, '#c99457').r(x + .93, .1, .07, 3.7, '#6f4522'); } return s; });
const merce = (w, units) => market(w, units, { axes: { x: 1046.5, z: -5404.7, dx: .317, dz: .9484, L: 63.1, W: 38.2 }, eave: 7.6,
  wall: { skin: 'brick', color: '#a9553a', trim: '#c9c3b6', open: 'strip', w: 4.8, base: .5, basecolor: '#aaa398', top: .7, topcolor: '#c9c3b6', band: [4.3, .35, '#c9c3b6'] },
  roof: { type: 'gable', rise: 2.6, color: '#b9bdbb', gable: '#a9553a' },
  doors: [{ x: 1064, z: -5412.2, width: 6, height: 3.6, text: 'MERCAT DE LA MERCÈ', canopy: { color: '#7a4c26' } }],
  extra(w, _, { rings }) { for (let t = -24; t <= 24; t += 6) { if (Math.abs(t) > 5) hung(w, rings, 1064 + t * .317, -5412.2 + t * .9484, merceShutters(), 4.4, .3, 4.2); } } });

/* Sant Martí (remodelled 2014): a low square hall, glass below, a skin of grey slats above, a flat roof with a raised light. */
const santMarti = (w, units) => market(w, units, { axes: { x: 3716.3, z: -4079.5, dx: -.713, dz: .7012, L: 42.5, W: 37.1 }, eave: 7,
  wall: { skin: 'slats', color: '#9a9c99', trim: '#4c5052', iron: '#44484a', open: 'glass', w: 4.2, base: .4, basecolor: '#6f706c', top: 2.6, topcolor: '#777b7b' },
  roof: { type: 'flat', color: '#8f9391' }, parapet: { color: '#5f6466', h: .7 }, lantern: { width: 14, height: 2.2, length: 28, color: '#d8dad6' },
  doors: [{ x: 3702.2, z: -4063.8, width: 7, height: 3.6, text: 'MERCAT DE SANT MARTÍ', canopy: { color: '#b8342c', out: 2.2 }, board: { bg: '#f2f1ec', ink: '#b8342c' } }] });

/* Sagrada Família: rough pale walls, and over the stalls great steel trusses, sawtoothed, with solar panels on their backs. */
const sfWall = once(() => { const s = new Sheet(5.4, 8, 60).r(0, 0, 5.4, 8, '#cbbfa6'); for (let i = 0; i < 1100; i++) s.r(hash(i, 1) * 5.4, hash(i, 2) * 8, .06 + hash(i, 3) * .2, .05, hash(i, 4) > .5 ? 'rgba(255,250,235,.35)' : 'rgba(70,55,35,.22)');
  s.r(0, 0, 5.4, .6, '#8f8878').r(.5, .2, 4.4, 3.2, '#3b3f40').win(.65, .2, 4.1, 3, { edge: null, cols: 4, rows: 2, bar: '#5f6566' }).r(0, 3.6, 5.4, .3, '#a5432f');
  for (let x = .7; x < 4.6; x += 1.4) s.win(x, 4.8, .8, 1.9, { edge: '#e0d8c4', rim: .09, cols: 1, rows: 3 }); return s.r(0, 7.5, 5.4, .5, '#e0d8c4').stains(10, .05); });
function sagradaFamilia(w, units) {
  const eave = 8, main = units.filter(u => u.area >= 60), rings = main.map(u => u.ring), yaw = Math.PI * 3 / 4, P = 9.5;
  for (const u of main) { walls(w, u.ring, sfWall(), 0, eave); for (const h of u.holes) walls(w, h, sfWall(), 0, eave, true);
    for (const F of sides(u.ring)) w.put(F, [box(F.w, 4, .1, 0, -2, -.06, '#8f8878'), box(F.w + .2, .2, .4, 0, eave, .03, '#e0d8c4')]);
    naves(w, u.ring, { type: 'saw', yaw, P, v0: 0, eave, rise: 2.4, color: '#35415a', gable: '#aeb4b4', glaze: '#8fa6ad' }); }
  for (const u of units) if (u.area < 60) { walls(w, u.ring, sfWall(), 0, Math.min(u.h, eave)); w.cap(u.ring, Math.min(u.h, eave) - .05, '#b8bab5'); }
  entrance(w, rings, { x: 1316.8, z: -2647.7, width: 7, height: 3.6, text: 'MERCAT DE LA SAGRADA FAMÍLIA', canopy: { color: '#a5432f' } });
  entrance(w, rings, { x: 1340, z: -2560, width: 6, height: 3.6, text: 'MERCAT', canopy: { color: '#a5432f' } });
}

export const MARKETS = {
  304389: { build: canyelles },
  6438781: { build: merce },
  225382: { build: santMarti },
  7306107: { build: sagradaFamilia },
  5787927: { build: besos },
  5539244: { build: bonPastor },
};
