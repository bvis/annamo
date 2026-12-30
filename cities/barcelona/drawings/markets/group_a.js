import { Sheet, GLASS, THREE, box, tint, hash, sides, walls, flat, naves, nameboard } from '../../../../src/landmarks/market.js';
import { front, drum } from '../../../../src/landmarks/kit.js';
import { outward } from '../../../../src/shared/ring.js';
/* Markets, group a. By the number of the house on the map. Each is drawn after photos, but for l'Estrella, of which none was found. */

const sheets = new Map(), kept = (key, make) => { let s = sheets.get(key); if (!s) sheets.set(key, s = make()); return s; };
/** A painted sheet of its own, made once. */
const paint = (key, w, h, draw, ppm = 48) => kept(key, () => { const s = new Sheet(w, h, ppm); draw(s); return s; });
/** The wall nearest to (x, z) that is wide enough, and where along it that point lies. */
const nearest = (rings, x, z, min) => { let best = null; for (const ring of rings) for (const F of sides(ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), u = (x - F.x) * c - (z - F.z) * s, v = Math.max(-F.w / 2, Math.min(F.w / 2, u)), d = Math.hypot(F.x + v * c - x, F.z - v * s - z); if (F.w >= min && (!best || d < best.d)) best = { d, F, u: v }; } return best; };
const within = (F, u, width) => Math.max(-F.w / 2 + width / 2, Math.min(F.w / 2 - width / 2, u));
/** A sheet `width` wide hung on a wall about `u`. */
const sign = (w, F, sheet, u, y, out = .2, width = sheet.W) => { const a = within(F, u, width); w.hang(F, sheet, a - width / 2, a + width / 2, y, y + sheet.H, out); };
const footing = (w, ring, color = '#6d675e') => walls(w, ring, paint('foot' + color, 4, 4, s => s.r(0, 0, 4, 4, color), 8), -4, 0);
const lip = (w, ring, y, h, color, out = .1) => { for (const F of sides(ring)) w.put(F, [box(F.w + out * 2, h, .3 + out, 0, y + h / 2, (out - .3) / 2 + .1, color)]); };
/** A roof plant or two, set in from the middle of the hall. */
const plant = (w, x, z, yaw, y, list) => { for (const [u, v, a, h, b, c] of list) w.put({ x, z, yaw }, [box(a, h, b, u, y + h / 2, v, c)]); };

// Mercat de Provençals: a closed box of grey panels in two tones, a red-brown tower with a glass slot, a dark band over the doors.
function provencals(w, units) {
  const panels = paint('prov', 9, 9, s => {
    s.r(0, 0, 9, 9, '#a9aca6'); let x = 0; for (let i = 0; x < 8.99; i++) { const q = [.9, 1.5, .6, 1.2, 1.8, .9, 1.2, .9][i % 8]; s.r(x, 1.2, q, 7.8, ['#aeb1aa', '#8f948e', '#b9bbb4', '#9ca09a'][i % 4]).r(x, 1.2, .03, 7.8, '#6e726d'); x += q; }
    s.r(0, 5.1, 9, .04, '#6e726d').r(0, 8.8, 9, .2, '#c3c5c0').r(0, 0, 9, 1.2, '#3b3c3c');
  });
  const tower = paint('provT', 9, 12.6, s => {
    s.r(0, 0, 9, 12.6, '#7d3527'); for (let y = 0; y < 12.6; y += 1.8) s.r(0, y, 9, .03, '#5c261c'); for (let x = 0; x < 9; x += 1.5) s.r(x, 0, .03, 12.6, '#5c261c');
    s.r(5.6, 1.6, 2.2, 10.2, '#c9cccb').r(5.75, 1.75, 1.9, 9.9, GLASS); for (let y = 3.2; y < 11.6; y += 1.45) s.r(5.75, y, 1.9, .07, '#c9cccb');
    ['MERCAT', 'de', 'PROVENÇALS'].forEach((t, i) => s.text(t, 2.8, 10.9 - i * .95, .8, '#f4efe8', '600 1px Arial, sans-serif', 5));
  });
  const doors = paint('provD', 17, 3.6, s => { s.r(0, 0, 17, 3.6, '#2b2d2f').r(.2, 0, 16.6, 3.3, GLASS); for (let x = .2; x < 17; x += 1.66) s.r(x, 0, .09, 3.3, '#83888a'); for (let i = 0; i < 4; i++) s.r(1.4 + i * 4.4, 0, .5, 3.3, '#a3a49e'); });
  const band = paint('provB', 17.6, 1.5, s => s.r(0, 0, 17.6, 1.5, '#34373a').text('MERCAT de PROVENÇALS', 8.8, .75, .95, '#dfe2e3', '700 1px Arial, sans-serif', 15));
  const arms = paint('provA', 5.6, 2.2, s => { s.r(0, 0, 5.6, 2.2, '#9ca09a').text('Mercats de Barcelona', 2.8, 1.5, .48, '#fff', '600 1px Arial, sans-serif', 5).text('Ajuntament de Barcelona', 2.8, .7, .42, '#fff', '400 1px Arial, sans-serif', 5); });
  for (const u of units) {
    const big = u.area > 60, h = big ? 9 : 7; walls(w, u.ring, panels, 0, h); footing(w, u.ring); w.cap(u.ring, h - .05, '#b9bbb8', u.holes); lip(w, u.ring, h - .2, .45, '#c6c8c3');
  }
  const main = units.reduce((a, b) => a.area > b.area ? a : b), { F, u } = nearest([main.ring], 2933.6, -4206.9, 30), m = within(F, u - 4, 17.6);
  sign(w, F, doors, m, 0, .12); w.put(F, [box(17.8, 1.6, 1.6, m, 4.4, .8, '#34373a')]); sign(w, F, band, m, 3.65, 1.62);
  const t = within(F, m + 14, 9); w.put(F, [box(9, 12.6, 1.2, t, 6.3, .6, '#70301f')]); sign(w, F, tower, t, 0, 1.22);
  sign(w, F, arms, m - 16, 6.2, .1);
  // the taller box set back behind the front, and the ribs of the roof
  const yaw = F.yaw, c = [F.x + (m - 13) * Math.cos(yaw) - 9 * Math.sin(yaw), F.z - (m - 13) * Math.sin(yaw) - 9 * Math.cos(yaw)];
  plant(w, ...c, yaw, 8.9, [[0, 0, 18, 4, 12, '#b4b8b6'], [0, 0, 18.3, .25, 12.3, '#cfd2cf']]);
  for (let i = 0; i < 4; i++) plant(w, 2953, -4183, yaw, 8.9, [[-8 + i * 9, -4, 3.4, .7, 36, '#a5aaa8']]);
}

// Mercat de Fort Pienc: pale stone slabs, a deep porch, and on top a box of beige panels with an orange foot that bears the name.
function fortPienc(w, units) {
  const stone = paint('pienc', 8, 8, s => {
    s.stone('#b4b3ad', 1.6, .62, 'rgba(70,70,65,.35)', 0, 0, 8, 8, .06);
    s.r(.5, 0, 4.4, 3.4, '#4e5052').r(.65, 0, 4.1, 3.25, GLASS); for (let x = .65; x < 4.8; x += 1.02) s.r(x, 0, .07, 3.25, '#a7abad');
    s.r(5.9, 4.6, 1.5, 1.5, '#4e5052').r(6, 4.7, 1.3, 1.3, GLASS).stains(10, .05);
  });
  const doors = paint('piencD', 11, 5.2, s => {
    s.r(0, 0, 11, 5.2, '#8d8e8b').r(.3, 0, 10.4, 3.4, '#565a5c').r(.45, 0, 10.1, 3.25, GLASS); for (let x = .45; x < 10.6; x += 1.12) s.r(x, 0, .08, 3.25, '#b9bdbf');
    s.text('Mercat de Fort Pienc', 6.4, 4.2, .72, '#f7f7f3', '700 1px Arial, sans-serif', 7).text('mmb', 1.5, 4.35, .7, '#e3a52c', '700 1px Arial, sans-serif').text('Mercats de Barcelona', 1.5, 3.8, .3, '#33383a', '600 1px Arial, sans-serif', 2.4);
  });
  const crown = paint('piencC', 16, 3.2, s => {
    s.r(0, 0, 16, 3.2, '#c9bb9a'); for (let x = 0; x < 16; x += 1.33) s.r(x, 0, .04, 3.2, '#948a70'); s.r(0, 2.1, 16, .03, '#948a70');
    s.r(0, 0, 10.6, 1.25, '#e59a27').text('Mercat de Fort Pienc', 5.4, .9, 1.05, '#fbf3df', '400 1px Arial, sans-serif', 9.8).text('mmb', 1.6, 2.3, .8, '#6e9a3a', '700 1px Arial, sans-serif').text('mmb', 12.8, 2.3, .8, '#c4532f', '700 1px Arial, sans-serif');
  });
  for (const u of units) {
    const big = u.area > 60, h = big ? 8 : 10.3; walls(w, u.ring, stone, 0, h); footing(w, u.ring); w.cap(u.ring, h - .05, '#aeada8', u.holes); lip(w, u.ring, h - .15, .4, '#c4c3bd');
  }
  const main = units.reduce((a, b) => a.area > b.area ? a : b), { F, u } = nearest([main.ring], 1848.8, -1483.4, 14), m = within(F, u, 13);
  sign(w, F, doors, m, 0, .12);
  w.put(F, [box(1.1, 5.4, 1.6, m - 6.05, 2.7, .8, '#b7b6b0'), box(1.1, 5.4, 1.6, m + 6.05, 2.7, .8, '#b7b6b0'), box(13.2, 1.4, 1.8, m, 5.9, .9, '#bcbbb5'), box(16, 3.2, 2.2, m, 8.2, .5, '#c9bb9a')]);
  sign(w, F, crown, m, 6.6, 1.62);
  // rows of rooflights over the hall
  for (let i = -1; i <= 1; i++) plant(w, 1822.6 + i * 8 * .637, -1514.4 + i * 8 * .771, Math.atan2(.637, .771), 7.95, [[0, 0, 2.2, .6, 14 - Math.abs(i) * 4, '#8fa0a6']]);
}

// Mercat de Montserrat: dark brick below, beige ribbed sheet above, a silver fascia with the name, a corner of dark fins.
function montserrat(w, units) {
  const lower = (s) => { s.stone('#6a4a39', .3, .1, 'rgba(220,200,180,.22)', 0, 0, s.W, 3.8, .2); s.r(0, 3.65, s.W, .2, '#8c8a84'); };
  const ribbed = paint('mont', 8, 9, s => { s.r(0, 3.8, 8, 5.2, '#bdae8c'); for (let x = 0; x < 8; x += .4) s.r(x, 3.8, .12, 5.2, '#a5967a').r(x + .12, 3.8, .06, 5.2, '#d2c5a6'); lower(s); s.r(.8, 0, 3.2, 2.9, '#1f1c1b').r(.95, 0, 2.9, 2.6, GLASS); for (let x = .95; x < 3.9; x += .72) s.r(x, 0, .06, 2.6, '#7b7d7c'); s.stains(8, .05); });
  const fins = paint('montF', 4, 9, s => { s.r(0, 3.8, 4, 5.2, '#241f1d'); s.r(0, 4.4, 4, 3.6, GLASS); for (let x = 0; x < 4; x += .34) s.r(x, 3.8, .11, 5.2, '#6b4a38'); lower(s); });
  const glazed = paint('montG', 6, 9, s => { s.r(0, 3.8, 6, 5.2, GLASS); for (let x = 0; x < 6; x += .75) s.r(x, 3.8, .09, 5.2, '#a9c0bb'); s.r(0, 6.3, 6, .1, '#a9c0bb'); lower(s); s.r(.3, 0, 5.4, 3, '#2b2826').r(.45, 0, 5.1, 2.8, GLASS); });
  const name = paint('montN', 24, 1.7, s => s.r(0, 0, 24, 1.7, '#c3c4bf').text('Mercat de Montserrat', 12, .85, 1.55, '#1c1c1c', '700 1px Arial, sans-serif', 22));
  const bar = paint('montB', 9, .8, s => s.r(0, 0, 9, .8, '#26201e').text('BAR RESTAURANT DEL MERCAT', 4.5, .4, .42, '#eee', '700 1px Arial, sans-serif', 8.4));
  const main = units.reduce((a, b) => a.area > b.area ? a : b);
  for (const u of units) if (u !== main) { walls(w, u.ring, ribbed, 0, 3.8); footing(w, u.ring); w.cap(u.ring, 3.75, '#9a968d'); }
  for (const F of sides(main.ring)) {
    const corner = F.x < 1524 && F.z < -7200, sheet = corner ? fins : F.x > 1566 ? glazed : ribbed, n = F.w < sheet.W * .5 ? F.w / sheet.W : Math.round(F.w / sheet.W);
    w.hang(F, sheet, -F.w / 2, F.w / 2, 0, 9, 0, [0, 0, n, 1]);
    w.put(F, [box(F.w + .5, 1.8, .7, 0, 9.85, .05, '#c3c4bf'), box(F.w + .6, .14, .8, 0, 10.8, .05, '#8e9090')]);
  }
  footing(w, main.ring); w.cap(main.ring, 10.3, '#a9aba6', main.holes);
  const { F, u } = nearest([main.ring], 1544, -7221.1, 30);
  sign(w, F, name, u, 9, .42); sign(w, F, bar, u + 3, 2.9, .12);
  plant(w, 1546, -7196, F.yaw, 10.3, [[-8, 0, 12, 1.4, 9, '#8f9492'], [10, 3, 6, 1, 14, '#9ca09c']]);
}

// Mercat de la Vall d'Hebron: a white screen of louvres over low shops, flaring out into a skirt above the pavement.
function vallHebron(w, units) {
  const slats = paint('vall', 3, 8, s => { s.r(0, 0, 3, 8, '#b9bcba'); for (let y = 0; y < 8; y += .32) s.r(0, y, 3, .19, '#f3f2ec'); s.r(0, 0, .12, 8, '#fbfaf6').r(1.5, 0, .07, 8, '#e4e3dd'); for (let x = .3; x < 3; x += 1.5) s.r(x, 6.1, .8, 1.5, 'rgba(95,130,165,.45)'); s.r(0, 7.85, 3, .15, '#fff'); }, 40);
  const shops = paint('vallS', 9, 4.6, s => {
    s.r(0, 0, 9, 4.6, '#e9e7e0'); for (const [x, q] of [[.4, 3.6], [4.6, 1.8], [6.9, 1.8]]) { s.r(x, .1, q, 2.9, '#5a5f60').r(x + .1, .1, q - .2, 2.7, GLASS); for (let i = 1; i < q; i++) s.r(x + i, .1, .06, 2.7, '#c9ccca'); }
    s.r(.4, 3.05, 3.6, .55, '#35302d').r(3.4, 3.12, .14, .42, '#3fc46a').r(3.26, 3.26, .42, .14, '#3fc46a');
  });
  const name = nameboard('MERCAT DE LA VALL D’HEBRON', 11, { bg: '#f6f5ef', ink: '#2c3032', h: .9 });
  const main = units.reduce((a, b) => a.area > b.area ? a : b), TOP = 12.4;
  for (const u of units) if (u !== main) { walls(w, u.ring, shops, 0, 3.8); footing(w, u.ring, '#b9b6ae'); w.cap(u.ring, 3.75, '#cfccc4'); }
  walls(w, main.ring, shops, 0, 4.6); footing(w, main.ring, '#b9b6ae');
  walls(w, main.ring, slats, 4.6, TOP);
  w.cap(main.ring, 10.6, '#cfd0cc', main.holes); lip(w, main.ring, TOP - .1, .2, '#fbfaf6');
  // the skirt: each corner pushed out along the bisector of its walls
  const r = outward(main.ring), n = r.length, nor = i => { const a = r[i], b = r[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const out = r.map((p, i) => { const a = nor((i + n - 1) % n), b = nor(i), k = 2.1 / Math.max(.5, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = r[i], b = r[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 8) continue;
    const q = nor(i), m = Math.max(1, Math.round(l / slats.W)), nl = Math.hypot(2.3, 2.1), N = [q[0] * 2.3 / nl, 2.1 / nl, q[1] * 2.3 / nl];
    w.tri(slats, [[out[j][0], 3.9, out[j][1]], [out[i][0], 3.9, out[i][1]], [a[0], 6.2, a[1]], [b[0], 6.2, b[1]]], [[0, 0], [m, 0], [m, .38], [0, .38]], N);
    w.put(front(out[j][0], out[j][1], out[i][0], out[i][1]), [box(Math.hypot(out[j][0] - out[i][0], out[j][1] - out[i][1]), .14, .14, 0, 3.9, 0, '#fbfaf6')]);
  }
  const { F, u } = nearest([main.ring], -1485, -4637.9, 11);
  sign(w, F, name, u, 3.45, 2.25); // on the rim of the skirt
}

// Mercat de l'Estrella (1957, concrete): no photo of it was found, so a plain concrete hall of three low vaults, piers and high windows.
function estrella(w, units) {
  const concrete = paint('estr', 4.6, 7, s => {
    s.r(0, 0, 4.6, 7, '#c9c2b0'); s.r(0, 0, 4.6, 1, '#8d8577');
    s.r(.5, 1, 3.6, 2.3, '#4c4a45').r(.65, 1.15, 3.3, 2, GLASS); for (let x = .65; x < 4; x += 1.1) s.r(x, 1.15, .07, 2, '#6b6a63');
    s.r(.5, 4.6, 3.6, 1.6, '#eee8da'); for (let x = .65; x < 3.9; x += .55) for (let y = 4.75; y < 6; y += .5) s.r(x, y, .42, .38, GLASS);
    s.r(0, 3.7, 4.6, .25, '#e0dacb').r(0, 3.55, 4.6, .15, 'rgba(40,30,20,.3)').r(0, 6.6, 4.6, .4, '#ded8c8').stains(14, .09);
  });
  const doors = paint('estrD', 7, 3.4, s => { s.r(0, 0, 7, 3.4, '#5d5a52').r(.2, 0, 6.6, 3.1, GLASS); for (let x = .2; x < 7; x += 1.1) s.r(x, 0, .08, 3.1, '#a8a59c'); });
  const name = nameboard('MERCAT DE L’ESTRELLA', 10, { bg: '#e8e2d2', ink: '#7c2f24', h: 1 });
  const yaw = Math.atan2(-.2051, .9787), v0 = 227.9 * Math.sin(yaw) - 3111 * Math.cos(yaw) - 20.6;
  for (const u of units) {
    walls(w, u.ring, concrete, 0, 7); footing(w, u.ring); naves(w, u.ring, { type: 'vault', yaw, P: 41.2 / 3, v0, eave: 7, rise: 2.2, color: '#a7a29a', gable: '#c9c2b0' }); lip(w, u.ring, 6.85, .3, '#ded8c8', .2);
    for (const F of sides(u.ring)) { const k = F.w < 3 ? 0 : Math.max(1, Math.round(F.w / 4.6)); for (let i = 0; i <= k && k; i++) w.put(F, [box(.45, 7.3, .5, -F.w / 2 + .23 + i * (F.w - .46) / k, 3.65, .05, '#bdb6a4')]); }
  }
  const { F, u } = nearest(units.map(u => u.ring), 254, -3095.6, 10);
  sign(w, F, doors, u, 0, .34); w.put(F, [box(10.6, .22, 2, within(F, u, 10), 3.55, 1, '#ded8c8')]); sign(w, F, name, u, 3.75, .45);
}

// Mercat del Guinardó: the old white front of 1954, kept with its curved gable and eight-sided top, before new blocks of white render and black brick.
const OCT = [[1422, -4154], [1424, -4152], [1428, -4152], [1431, -4154], [1431, -4158], [1428, -4160], [1424, -4160], [1422, -4158]];
function guinardo(w, units) {
  const old = paint('guinF', 13.4, 15.4, s => {
    s.r(0, 0, 13.4, 15.4, '#efe9e0');
    // the word painted large and pale across it
    const g = '#d3ccc8'; s.text('MERCAT', 6.7, 9.9, 4.6, g, '900 1px Arial, sans-serif', 12.2);
    s.r(0, 0, 13.4, .5, '#cbb8a6');
    for (const x of [1.9, 5.45, 9]) { s.fill(x - .15, 0, 2.8, 4.65, 'round', '#ddd5ca').fill(x, 0, 2.5, 4.5, 'round', '#1e1d1c'); for (let v = x + .25; v < x + 2.4; v += .28) s.r(v, 0, .05, 3.9, '#55524d'); s.r(x, 3.15, 2.5, .1, '#55524d'); }
    for (const x of [2.15, 5.55, 8.95]) { s.r(x - .12, 5.95, 2.54, 1.55, '#9a948c').r(x, 6.07, 2.3, 1.31, '#a26b35'); for (let i = 0; i < 3; i++) s.r(x + .08 + i * .74, 6.14, .66, 1.17, GLASS); }
    s.text('MERCAT DEL GUINARDÓ', 6.7, 5.25, .68, '#2b2a2a', '600 1px Arial, sans-serif', 7.6).r(2.8, 4.86, 7.8, .07, '#2b2a2a');
  }, 56);
  const render = paint('guinW', 7.6, 3.3, s => { s.r(0, 0, 7.6, 3.3, '#ddd8cd'); for (const [x, y] of [[.5, .35], [2.5, .6], [4.3, .35], [6.2, .6]]) s.r(x, y, .85, 2.35, '#3a3b3d').r(x + .08, y + .08, .69, 2.19, GLASS).r(x, y, .85, .9, 'rgba(190,205,215,.3)'); s.stains(6, .04); });
  const dark = paint('guinK', 4, 4, s => s.stone('#333236', .3, .1, 'rgba(150,150,160,.25)', 0, 0, 4, 4, .14));
  const wood = paint('guinS', 5, 4.4, s => { s.r(0, 0, 5, 4.4, '#231c17'); for (let x = 0; x < 5; x += .25) s.r(x, 0, .11, 3.1, '#a86c38'); s.stone('#333236', .3, .1, 'rgba(150,150,160,.25)', 0, 3.1, 5, 1.3, .14); });
  const title = paint('guinN', 9, 1.1, s => s.r(0, 0, 9, 1.1, '#333236').text('MERCAT DEL GUINARDÓ', 4.5, .55, .8, '#f5f5f0', '600 1px Arial, sans-serif', 8.6), 56);
  const eyes = paint('guinO', 2.4, 2.6, s => { s.r(0, 0, 2.4, 2.6, '#efe9e0').win(.75, .6, .9, 1.4, { top: 'round', edge: '#d3cabd', cols: 1, rows: 1, bar: '#6c5a45' }).r(0, 2.3, 2.4, .3, '#d9d0c2'); });
  const tile = '#b4603c', stucco = '#efe9e0';
  for (const u of units) {
    if (u.h > 20) continue; // the eight-sided top and its shoulders: drawn below
    if (u.h > 17.8) { walls(w, u.ring, dark, 0, 15.5); w.cap(u.ring, 15.45, '#77767a'); }
    else if (u.h > 9) { const h = u.h > 16 ? 16.5 : 14.5; walls(w, u.ring, wood, 0, 4.4); walls(w, u.ring, render, 4.4, h); w.cap(u.ring, h - .05, '#c9c6bd', u.holes); lip(w, u.ring, h - .1, .35, '#e4e0d6'); }
    else { walls(w, u.ring, wood, 0, 4.4); w.cap(u.ring, 4.35, '#8b8a86', u.holes); }
    footing(w, u.ring, '#333236');
  }
  // the old front, at the west end
  const F = front(1422, -4149, 1422, -4162.4), body = [[1422, -4149], [1431, -4149], [1431, -4162.4], [1422, -4162.4]], side = paint('guinB', 4, 4, s => s.r(0, 0, 4, 4, stucco), 8);
  walls(w, body, side, 0, 15.4); w.cap(body, 15.35, tile); footing(w, body);
  w.hang(F, old, -6.7, 6.7, 0, 15.4, .06);
  const gable = new THREE.Shape(); gable.moveTo(-6, 0); gable.quadraticCurveTo(-3.9, .4, -3.9, 3.6); gable.lineTo(3.9, 3.6); gable.quadraticCurveTo(3.9, .4, 6, 0); gable.closePath();
  const shield = new THREE.Shape([[-.9, 0], [-1.15, .9], [-.9, 1.8], [.9, 1.8], [1.15, .9], [.9, 0], [0, -.35]].map(p => new THREE.Vector2(...p)));
  const hood = new THREE.Shape(); hood.moveTo(-3.3, 0); hood.quadraticCurveTo(-1.9, 0, -1.8, 1.2); hood.quadraticCurveTo(0, 3.4, 1.8, 1.2); hood.quadraticCurveTo(1.9, 0, 3.3, 0); hood.lineTo(3.3, .35); hood.quadraticCurveTo(2.3, .35, 2.15, 1.35); hood.quadraticCurveTo(0, 4, -2.15, 1.35); hood.quadraticCurveTo(-2.3, .35, -3.3, .35); hood.closePath();
  const extrude = (shape, d, y, z, c) => tint(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, y, z), c);
  w.put(F, [extrude(gable, .7, 15.4, -.6, stucco), extrude(shield, .2, 13.7, .06, '#bdb3a8'), extrude(hood, .3, 14.6, .08, '#cfc6ba'), box(1.3, .5, .25, 0, 15.85, .2, '#bdb3a8'), box(.16, 1.7, .08, 0, 14.55, .3, '#a2978c'), box(2, .16, .08, 0, 14.7, .3, '#a2978c')]);
  for (const s of [-1, 1]) w.put(F, [box(3.4, .28, .9, s * 5, 15.45, -.05, tile), box(2.5, .28, 1, s * 3, 19.05, -.25, tile)]);
  // the eight-sided top, with its row of little arched lights and a tiled roof
  walls(w, OCT, side, 15.3, 19); walls(w, OCT, eyes, 19, 21.6); walls(w, OCT, side, 21.6, 22);
  w.add(drum(5.1, 4.9, .3, 1426.5, 21.95, -4156, tile, 8, Math.PI / 8), drum(4.9, .1, 1.6, 1426.5, 22.25, -4156, '#a4553a', 8, Math.PI / 8));
  // the black-brick porch with its wooden slats and the name in white
  const open = nearest(units.filter(u => u.h < 9 && u.area > 100).map(u => u.ring), 1434.5, -4143.2, 9.5);
  if (open) sign(w, open.F, title, open.u, 3.2, .15);
}

export const MARKETS = {
  1427009: { build: provencals },
  8976087: { build: fortPienc },
  3392443: { build: montserrat },
  2511856: { build: estrella },
  1341711: { build: vallHebron },
  // The map counts a few small houses far across town under the same number; they stay as they are.
  5066129: { takes: u => u.x > 0, build: guinardo },
};
