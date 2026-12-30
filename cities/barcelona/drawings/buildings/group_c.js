import { box, rod, front } from './kit.js';
import { paint, mid, clad, wallAt, letters, gableEnd, GLASS } from './group_c_extra.js';
import { drum } from '../../../../src/landmarks/kit.js';
/* Notable buildings, group c: university buildings. By the number of the house on the map. */

/** Glass between slim posts, for ground floors set back under the storeys. */
const lobby = () => paint('cLobby', 4, 3.8, s => { s.r(0, 0, 4, 3.8, '#3b3c3b').r(0, .15, 4, 3, GLASS); for (let x = 0; x < 4; x += 1.33) s.r(x, .15, .07, 3, '#7b8083'); s.r(0, 3.15, 4, .65, '#8b8e8f').r(0, 0, 4, .15, '#77736a').r(1.85, 0, .24, 3.15, '#d5d3cc'); });

// Facultat de Dret (1958): white panels between dark ribbon windows in a thin aluminium frame; long low bars with buff tiled walls over a glazed floor.
function dret(w, units) {
  const tower = paint('dretT', 9.6, 6.8, s => {
    s.r(0, 0, 9.6, 6.8, '#e8e6de');
    for (const [j, y] of [0, 3.4].entries()) { s.r(0, y + 1.75, 9.6, 1.35, GLASS).r(0, y + 1.7, 9.6, .07, '#5a6268').r(0, y + 3.1, 9.6, .07, '#5a6268'); for (let x = 0; x < 9.6; x += .8) s.r(x, y + 1.75, .05, 1.35, '#7d858a'); s.r(j ? 6.4 : 0, y, 3.2, 1.7, GLASS); for (let x = 0; x < 3.2; x += .8) s.r((j ? 6.4 : 0) + x, y, .05, 1.7, '#7d858a'); }
    for (let x = 0; x < 9.6; x += 3.2) s.r(x, 0, .12, 6.8, '#c4c6c2');
  }, { tall: true });
  const bar = paint('dretB', 12, 4, s => {
    s.r(0, 0, 12, 4, '#bfae96'); for (let x = 0; x < 12; x += .4) s.r(x, .7, .015, 2.2, 'rgba(70,55,35,.25)');
    s.r(0, 0, 12, .75, '#a6a9a8'); for (let y = .15; y < .75; y += .2) s.r(0, y, 12, .03, '#80858a');
    s.r(0, 2.75, 12, 1.05, GLASS).r(8, .75, 3.6, 3.05, GLASS); for (let x = 0; x < 12; x += 1.2) s.r(x, 2.75, .06, 1.05, '#4b5258'); for (let x = 8; x <= 11.6; x += .9) s.r(x, .75, .07, 3.05, '#4b5258'); s.r(8, 2, 3.6, .07, '#4b5258').r(0, 3.8, 12, .2, '#cfd0cc');
  }, { tall: true });
  for (const u of units) {
    if (u.area < 30) { clad(w, u, { upper: bar, roof: '#b9b8b2' }); continue; }
    if (u.h >= 14) clad(w, u, { ground: lobby(), upper: tower, top: u.h + 1.4, lip: '#d7d8d4' });
    else clad(w, u, { ground: lobby(), upper: bar, top: Math.max(7.8, u.h), lip: '#b6b9b8', roof: '#b4b1a9' });
  }
  const at = wallAt(units.filter(u => u.area > 200 && u.h < 14), -3308, -625, 14); if (!at) return;
  const up = at.unit.base - w.base, top = Math.max(7.8, at.unit.h);
  const sign = paint('dretS', 8, 3.4, s => { s.r(0, 0, 8, 3.4, '#d9d8d2'); ['FACULTAT', 'DE', 'DRET'].forEach((t, i) => s.text(t, 4, 2.65 - i * .9, .72, '#33383a', '700 1px Arial, sans-serif', 6)); });
  w.hang(at.F, sign, -4, 4, up + top - 3.6, up + top - .2, .1);
}

// Facultat d'Economia i Empresa: a long slab, a pale concrete grid full of dark glass, and before it low closed blocks in cream stone with a dark coping.
function economia(w, units) {
  const grid = paint('ecoG', 3.3, 3.3, s => { s.r(0, 0, 3.3, 3.3, '#c3b99f').r(.16, .28, 2.98, 2.82, '#4a4a46').r(.24, .36, 2.82, 2.66, GLASS); for (const x of [1.18, 2.12]) s.r(x, .36, .06, 2.66, '#6b7072'); s.r(.24, 2.2, 2.82, .07, '#6b7072'); }, { tall: true });
  const stone = paint('ecoS', 9, 3.4, s => { s.stone('#ddd5bf', 1.1, .57, 'rgba(100,85,60,.22)', 0, 0, 9, 3.4, .05); s.r(0, .7, 6, 1.5, '#4a4c4c').r(.1, .8, 5.8, 1.3, GLASS); for (let x = .1; x < 6; x += 1.45) s.r(x, .8, .07, 1.3, '#596063'); }, { tall: true });
  const foot = paint('ecoF', 3.6, 3.4, s => { s.r(0, 0, 3.6, 3.4, '#d8d0ba').r(.2, .2, 3.2, 2.5, '#3c3d3b').r(.3, .3, 3, 2.3, GLASS); for (const x of [1.3, 2.3]) s.r(x, .3, .07, 2.3, '#6b6f70'); });
  const blank = paint('ecoW', 4, 3.4, s => s.stone('#e0d8c2', 1.1, .57, 'rgba(100,85,60,.22)', 0, 0, 4, 3.4, .05), { tall: true });
  const front = [];
  for (const u of units) {
    if (u.h > 16) clad(w, u, { ground: lobby(), upper: grid, top: u.h + 2.5, lip: '#c3b99f', lipH: .7 });
    else if (u.area > 900) { const [, z] = mid(u), south = z > -395; clad(w, u, { ground: foot, upper: stone, top: south ? 10.4 : 7.4, lip: '#2f3236', lipH: .45, roof: '#a9a69c' }); front.push({ u, top: south ? 10.4 : 7.4 }); }
    else clad(w, u, { upper: blank, top: u.h > 10 ? 11 : u.h, lip: '#2f3236' });
  }
  const hangOn = (x, z, sheet, height, dy) => { const at = wallAt(front.map(f => f.u), x, z, sheet.W + .5); if (!at) return; const f = front.find(q => q.u === at.unit), up = f.u.base - w.base, a = Math.max(-at.F.w / 2 + sheet.W / 2, Math.min(at.F.w / 2 - sheet.W / 2, at.at)); w.hang(at.F, blank, a - sheet.W / 2 - 1, a + sheet.W / 2 + 1, up + 4, up + f.top - .2, .08, [0, 0, (sheet.W + 2) / 4, (f.top - 4.2) / 3.4]); w.hang(at.F, sheet, a - sheet.W / 2, a + sheet.W / 2, up + f.top - dy - height, up + f.top - dy, .14); };
  hangOn(-4050, -345, letters("FACULTAT D'ECONOMIA I EMPRESA", 22, 1.1, '#e0d8c2', '#262a30'), 1.1, 1.6);
  hangOn(-4125, -340, paint('ecoUB', 2.2, 4.4, s => { s.r(0, 0, 2.2, 4.4, '#e0d8c2').disc(1.1, 3.3, .95, '#8d9499').disc(1.1, 1.1, .95, '#8d9499').text('U', 1.1, 3.3, 1.2, '#f4f1e8', '700 1px Arial, sans-serif').text('B', 1.1, 1.1, 1.2, '#f4f1e8', '700 1px Arial, sans-serif'); }), 4.4, 1.2);
}

// Facultat de Matemàtiques i Estadística: brick ranges round a court, long windows between concrete bands. (No photo found: a guess.)
function mates(w, units) {
  const wall = paint('matW', 7.2, 3.3, s => { s.stone('#b26a48', .3, .1, 'rgba(80,35,15,.3)', 0, 0, 7.2, 3.3, .14); s.r(0, 0, 7.2, .35, '#c9c3b4').r(.4, 1.05, 5, 1.65, '#c9c3b4').r(.5, 1.15, 4.8, 1.45, GLASS); for (let x = .5; x < 5.3; x += 1.2) s.r(x, 1.15, .07, 1.45, '#454b50'); s.r(6.1, .9, .6, 1.8, GLASS); }, { tall: true });
  for (const u of units) clad(w, u, { ground: lobby(), upper: wall, top: u.h + .6, lip: '#c9c3b4', roof: '#aaa59a' });
}

// Facultat de Farmàcia (1950s): red brick dressed in pale stone, round arches below, pedimented windows, and on the axis a tall pavilion with a porch of columns and a great pediment.
const STONE = '#d9cfb9', BRICK = '#b0604a';
const brickwork = (s, W, H, y = 0) => s.stone(BRICK, .3, .1, 'rgba(90,45,30,.28)', 0, y, W, H, .13);
/** A window of the Farmàcia, in its stone frame, with a small pediment if asked. */
const sash = (s, x, y, ped = false) => { s.win(x, y, 1.15, 1.9, { edge: STONE, rim: .2, cols: 2, rows: 2, bar: '#e9e4d8' }); if (ped) s.r(x - .35, y + 2.2, 1.85, .14, STONE).shape([[x - .4, y + 2.34], [x + 1.55, y + 2.34], [x + .575, y + 2.9]], STONE); };
function farmacia(w, units) {
  const wall = paint('farW', 3.4, 3.5, s => { brickwork(s, 3.4, 3.5); sash(s, 1.12, .8); }, { tall: true });
  const low = paint('farG', 3.4, 4.6, s => { s.stone('#c9c0aa', 1.3, .46, 'rgba(70,60,45,.35)', 0, 0, 3.4, 4.6, .07); s.win(.65, .9, 2.1, 3, { top: 'round', edge: STONE, rim: .18, cols: 4, rows: 5, bar: '#2d2a26' }); s.r(0, 0, 3.4, .7, '#8f8574').r(0, 4.3, 3.4, .3, STONE).r(0, 4.22, 3.4, .08, 'rgba(30,18,8,.35)'); });
  // the pavilion's two faces of the front and its sides
  const AXIS = [-3284.8, -412.4];
  const at = wallAt(units.filter(u => u.area > 100 && u.h < 16), ...AXIS, 12);
  for (const u of units) {
    if (u === at?.unit) continue;
    if (u.area < 60) { clad(w, u, { upper: wall, roof: '#a9593f', lip: STONE }); continue; }
    const top = u.h > 25 ? u.h : u.h + 1; clad(w, u, { ground: low, upper: wall, top, lip: STONE, lipH: .5, out: .55, roof: u.h > 20 ? '#a8a39a' : '#a9593f' });
  }
  if (!at) return;
  const { F, unit } = at, up = unit.base - w.base, W = +F.w.toFixed(1), H = 25;
  const face = paint('farF' + W, W, H, s => {
    brickwork(s, W, H); const step = (W - 1.2) / 5, xs = [0, 1, 2, 3, 4].map(i => .6 + step * (i + .5) - .575);
    s.stone('#c9c0aa', 1.3, .46, 'rgba(70,60,45,.35)', 0, 0, W, 5.6, .06);
    for (const i of [-1, 0, 1]) s.win(W / 2 - 1.1 + i * step * 1.25, 0, 2.2, 4.2, { top: 'round', edge: STONE, rim: .2, cols: 4, rows: 6, bar: '#14120f', glass: '#2a231c', sill: 0 });
    for (const x of xs) { sash(s, x, 7, true); sash(s, x, 10.7); sash(s, x, 14.1); sash(s, x, 18, true); s.win(x + .05, 22.6, 1.05, 1.1, { edge: STONE, rim: .14, cols: 2, rows: 1, bar: '#e9e4d8', sill: 0 }); }
    s.r(xs[1] - .25, 13.85, xs[3] - xs[1] + 1.65, .22, STONE).r(xs[1] - .25, 16.1, xs[3] - xs[1] + 1.65, .2, STONE);
    s.r(0, 16.9, W, .6, STONE).r(0, 16.75, W, .15, 'rgba(30,18,8,.4)').r(0, 21.2, W, 1.1, STONE).r(0, 21.05, W, .15, 'rgba(30,18,8,.4)').r(0, 24.2, W, .8, STONE);
    for (let x = .2; x < W; x += .45) s.r(x, 24.2, .2, .25, '#a99f8a').r(x, 16.9, .18, .18, '#a99f8a');
  }, { ppm: 56 });
  w.block(unit.ring, up, up + H, BRICK, wall, '#a9593f');
  w.hang(F, face, -F.w / 2, F.w / 2, up, up + H, .1);
  const PW = F.w + 3.5, parts = [box(F.w + .9, .45, 1.1, 0, H + .1, .2, STONE), box(F.w + .5, .35, .8, 0, 17.3, .15, STONE), gableEnd(F.w + .5, 3.3, .7, 0, H + .3, -.2, STONE), gableEnd(F.w - 2.6, 2.4, .08, 0, H + .65, .5, '#c4b9a1'),
    box(PW, .7, 3.4, 0, 5.25, 1.7, STONE), box(PW, .14, .2, 0, 6.55, 3.3, STONE), box(PW, 1, 3.6, 0, -.3, 1.8, '#a9a293'), box(PW - 3, .25, 1.2, 0, .1, 4, '#a9a293')];
  for (let x = -PW / 2 + .2; x <= PW / 2 - .1; x += .45) parts.push(box(.16, .85, .16, x, 6.05, 3.3, STONE));
  for (const i of [-3, -1, 1, 3]) for (const d of [-.38, .38]) parts.push(drum(.3, .25, 4.7, i * (PW - 2) / 6 + d, .2, 3, STONE, 8));
  for (const x of [-2.2, 0, 2.2]) parts.push(rod([x, 5.6, 3.2], [x, 11.5, 3.35], .045, '#55565a'));
  w.put(F, parts, up);
  w.hang(F, letters('FACULTAT DE FARMÀCIA', 9, .6, STONE, '#4b4335'), -4.5, 4.5, up + 4.95, up + 5.55, 3.42);
}

// Col·legis Majors Penyafort i Montserrat (1950s): two tall brick houses with small windows, stone porches, joined low down by a cream bridge one walks under.
function penyafort(w, units) {
  const wall = paint('penW', 2.7, 3.3, s => { s.stone('#a9492f', .3, .1, 'rgba(70,25,12,.3)', 0, 0, 2.7, 3.3, .13); s.win(.85, .95, 1, 1.45, { edge: '#c9bda4', rim: .1, cols: 2, rows: 1, bar: '#e5e0d4' }); }, { tall: true });
  const low = paint('penG', 3, 3.9, s => { s.stone('#d5c8ac', 1.1, .5, 'rgba(90,70,45,.25)', 0, 0, 3, 3.9, .05); s.win(.8, 1, 1.4, 2.1, { edge: '#e3d9c0', rim: .14, cols: 2, rows: 4, bar: '#3b352c' }); s.r(0, 0, 3, .4, '#8f8574'); });
  const cream = paint('penC', 6, 3.9, s => { s.r(0, 0, 6, 3.9, '#dcc9a4').r(0, 1.1, 6, 1.9, '#23272a').r(.05, 1.18, 5.9, 1.74, GLASS); for (let x = 0; x < 6; x += 2) s.r(x, 1.1, .12, 1.9, '#23272a'); s.r(0, 3.7, 6, .2, '#a0624a'); }, { tall: true });
  for (const u of units) {
    if (u.h > 20) { clad(w, u, { ground: low, upper: wall, top: u.h, lip: u.area > 40 ? '#9d4630' : null, lipH: .8 }); if (u.area > 300) for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (lo < 12 && F.w > 5) w.put(F, [box(F.w + .1, .3, .35, 0, u.h - 3.5, .02, '#c9bda4')], u.base - w.base); } }
    else clad(w, u, { upper: cream, top: Math.max(3.9, u.h), lip: '#c7b18b', roof: '#b7805f' });
  }
  // the way through, and the name over it, on the north face of the bridge
  const F = front(-3317.4, -452.2, -3282.3, -463.6), unit = wallAt(units.filter(u => u.h < 9 && u.area > 200), -3300, -458, 1)?.unit, up = unit ? unit.base - w.base : 0;
  const way = paint('penWay', 26, 7.8, s => { s.r(0, 0, 26, 7.8, '#dcc9a4').r(2, 0, 22, 3, '#2c2a27'); for (const x of [6, 9.5, 16, 19.5]) s.r(x, 0, .9, 3, '#77787a'); s.r(2, 4.7, 22, 1.9, '#23272a').r(2.1, 4.8, 21.8, 1.7, GLASS); for (let x = 2; x <= 24; x += 5.45) s.r(x, 4.7, .14, 1.9, '#23272a'); s.text('COL·LEGIS MAJORS PENYAFORT - MONTSERRAT', 13, 3.8, .85, '#4a3d33', '700 1px Arial, sans-serif', 20).r(0, 7.6, 26, .2, '#a0624a'); });
  w.hang(F, way, -13, 13, up, up + 7.8, .12);
}

// Facultat de Medicina's house, which on the map is the rest of the Vall d'Hebron hospital round blocks.js's vallHebron: the trauma hospital of brown brick with
// small windows, bands of balconies, white top floors and a cross; white wards beside the women's hospital; pale concrete and white blocks elsewhere.
function medicina(w, units) {
  const brick = paint('medB', 8.4, 3.3, s => { s.stone('#a75d3d', .6, .2, 'rgba(80,35,18,.25)', 0, 0, 8.4, 3.3, .1); for (const x of [.5, 2.6]) s.win(x, 1, 1.1, 1.3, { edge: null, cols: 2, rows: 1, bar: '#d8d5ce' }); s.r(4.4, .2, 4, .9, '#d6d2c8').r(4.4, 1.1, 4, 1.6, GLASS).r(4.4, 2.7, 4, .2, '#d6d2c8'); for (let x = 4.4; x < 8.4; x += 1) s.r(x, 1.1, .08, 1.6, '#8a8c8c'); }, { ppm: 24, tall: true });
  const white = paint('medW', 6, 3.3, s => { s.r(0, 0, 6, 3.3, '#e3e1da').r(0, 1, 6, 1.5, GLASS); for (let x = 0; x < 6; x += 1.2) s.r(x, 1, .1, 1.5, '#8f969a'); s.r(0, .95, 6, .08, '#aeb2b3'); }, { ppm: 24, tall: true });
  const pale = paint('medP', 6.6, 3.3, s => { s.r(0, 0, 6.6, 3.3, '#c3bfb3').r(0, 0, 6.6, .3, '#d6d3c8'); for (let i = 0; i < 3; i++) s.win(i * 2.2 + .4, 1.05, 1.4, 1.55, { edge: '#8f9392', rim: .07, cols: 2, rows: 1, bar: '#cfd4d5' }); }, { ppm: 24, tall: true });
  let trauma = null;
  for (const u of units) {
    const [x, z] = mid(u), women = x > -1600, red = !women && z > -5100 && u.h > 30, up = u.base - w.base;
    if (red) {
      clad(w, u, { upper: brick, top: u.h, lip: '#8f4c32', lipH: 1, roof: '#a09a90' });
      if (u.area > 500) { for (const [a, b, c, d, lo] of u.walls) { const F = front(a, b, c, d); if (F.w > 6 && lo < u.h - 8) { w.hang(F, white, -F.w / 2, F.w / 2, up + u.h - 6.6, up + u.h - .5, .12, [0, 0, Math.max(1, Math.round(F.w / 6)), 2]); } } if (!trauma || u.area > trauma.area) trauma = u; }
    } else clad(w, u, { upper: women || u.h < 15 ? white : pale, top: u.h, lip: '#e2e2dc', lipH: .7, roof: '#bdbab0' });
  }
  if (trauma) { // the cross on the roof
    const { F } = wallAt([trauma], -1760, -5000, 8), y = trauma.base - w.base + trauma.h;
    w.put(F, [box(.5, 2.4, .5, 0, 1.2, -1, '#d8d8d4'), box(4.6, 1.3, .35, 0, 3.05, -1, '#f2f2ee'), box(1.3, 4.6, .35, 0, 3.05, -1, '#f2f2ee')], y);
  }
}

export const BUILDINGS = {
  6317326: { build: dret },
  6139537: { build: economia },
  6507093: { build: mates },
  6302552: { build: farmacia },
  4054024: { build: medicina },
  8704208: { build: penyafort },
  2307754: { build: penyafort },
};
