import { Sheet, GLASS, box, ball, rod, tint, drum, cap, spire, front, hash, flat } from '../../../src/landmarks/kit.js';
import { once, balusters, columns } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
/* The houses round Plaça de Catalunya, one by one, each with the shops that are in it. Drawn after photographs on Wikimedia Commons, used as
   reference only; names and places of the shops from OpenStreetMap contributors (ODbL). Outlines from the city's map. Plaça de
   Catalunya 6 has no photograph, so its front is a guess, as are the backs of all of them. */

export const GF = 4.6, IRON = '#2b2b2e';
const LAY = { flat: {}, round: { top: 'round' }, low: { top: 'low' }, ogive: { top: 'ogive' } };

/** One bay of a house, from the pavement to the top of its parapet. `floors`: from the first upwards, [height, window]. */
export function bay(o) {
  return once(() => {
    const W = o.bay, total = GF + o.floors.reduce((a, f) => a + f[0], 0) + (o.parapet ?? 1.2), s = new Sheet(W, total, 55), trim = o.trim ?? '#e6ddc8';
    if (o.brick) s.stone(o.wall, .26, .09, 'rgba(230,210,190,.3)', 0, 0, W, total, .1);
    else s.stone(o.wall, o.block ?? 1.1, o.course ?? .46, 'rgba(70,55,35,.2)', 0, 0, W, total, .055);
    // the ground floor
    const base = o.base ?? o.wall;
    s.stone(base, 1.2, .55, 'rgba(30,20,10,.34)', 0, 0, W, GF, .06);
    if (o.arches) s.lived = 'shop';
    if (o.arches) { s.fill(W * .1 - .12, .1, W * .8 + .24, GF - .55, 'round', trim); s.win(W * .1, .2, W * .8, GF - .8, { top: 'round', edge: null, cols: 2, rows: 3, bar: o.frame ?? '#3f3128' }); }
    else s.r(W * .08, .15, W * .84, GF - 1.15, '#241f1b').r(W * .11, .3, W * .78, GF - 1.45, GLASS).home(W * .11, .3, W * .78, GF - 1.45, 'shop').r(W * .5 - .04, .3, .08, GF - 1.45, '#3f3a34');
    s.band(GF - .25, .34, trim, o.arches ? .5 : 0);
    s.lived = o.offices ? 'office' : 'home';
    let y = GF;
    o.floors.forEach(([h, w = {}], j) => {
      const ww = w.w ?? W * .46, wh = w.h ?? h * .68, x = (W - ww) / 2, door = w.balcony, sill = y + (door ? .12 : h * .17), tall = door ? wh + h * .12 : wh;
      if (w.wall) s.stone(w.wall, 1.1, .46, 'rgba(70,55,35,.2)', 0, y, W, h, .05);
      if (w.pair) for (const e of [0, 1]) s.win(x + e * (ww / 2 + .08), sill, ww / 2 - .08, tall, { ...LAY[w.top ?? 'flat'], edge: trim, cols: 1, rows: 3, bar: o.frame ?? '#3f3128', sill: door ? 0 : 1 });
      else s.win(x, sill, ww, tall, { ...LAY[w.top ?? 'flat'], edge: w.edge === undefined ? trim : w.edge, cols: w.cols ?? 2, rows: w.rows ?? 3, bar: o.frame ?? '#3f3128', sill: door ? 0 : 1, rim: w.rim ?? .14 });
      if (w.hood) s.r(x - .3, sill + tall + .24, ww + .6, .2, trim).r(x - .2, sill + tall + .16, ww + .4, .08, 'rgba(30,18,8,.35)');
      if (w.shutter) for (const e of [-1, 1]) s.r(e < 0 ? x - .42 : x + ww + .1, sill, .32, tall, w.shutter).r(e < 0 ? x - .42 : x + ww + .1, sill + tall / 2, .32, .05, 'rgba(0,0,0,.35)');
      if (o.pilasters) s.r(0, y, .26, h, o.pilasters).r(.26, y, .06, h, 'rgba(40,25,10,.3)');
      if (w.balcony) { const a = w.balcony === 'run' ? 0 : Math.max(.05, x - .35), b = w.balcony === 'run' ? W : Math.min(W - .05, x + ww + .35); s.r(a, y - .2, b - a, .24, trim).r(a, y - .34, b - a, .14, 'rgba(30,18,8,.4)').r(a, y + 1.02, b - a, .07, IRON); for (let q = a + .06; q < b; q += .15) s.r(q, y + .04, .035, 1, IRON); }
      if (w.band) s.band(y + h - .12, .24, trim, w.band === 2 ? .45 : 0);
      y += h;
    });
    s.band(y, .46, trim, .55);
    if (o.open) for (let q = .12; q < W; q += .36) s.r(q, y + .5, .18, total - y - .72, 'rgba(45,35,22,.55)');
    s.r(0, total - .18, W, .18, trim).stains(8, .045);
    s.floors = y; return s;
  });
}
/** A wall with no windows in it, for slivers of the outline and yards. */
export const blank = o => once(() => { const s = new Sheet(3, 40, 40); s.tall = true; return o.brick ? s.stone(o.wall, .26, .09, 'rgba(230,210,190,.3)') : s.stone(o.wall, 1.1, .46, 'rgba(70,55,35,.2)', 0, 0, 3, 40, .05); });

/** A shopfront with its name over it, `w` metres wide. */
const shops = new Map();
function shop(w, [name, ground = '#2b2a29', ink = '#f4efe4', font = '700 1px Arial, sans-serif', room = 12]) {
  const k = `${name}|${w.toFixed(1)}|${room}`; let s = shops.get(k); if (s) return s;
  s = new Sheet(w, GF - .1, 60); const n = Math.max(1, Math.round(w / 4.5)), each = w / n;
  s.r(0, 0, w, GF - .1, ground).r(0, 0, w, .3, '#3a3631');
  for (let i = 0; i < n; i++) { const x = i * each + .3, ww = each - .6; s.r(x - .07, .28, ww + .14, 2.89, '#8d8a83').r(x, .35, ww, 2.75, GLASS).room(x, .35, ww, 2.75, room); s.r(x + ww / 2 - .04, .35, .08, 2.75, '#8d8a83'); }
  s.r(0, 3.35, w, 1.05, ground).r(0, 3.3, w, .06, 'rgba(0,0,0,.45)');
  if (name) s.text(name, w / 2, 3.86, .9, ink, font, w - .5);
  shops.set(k, s); return s;
}
/** Shops side by side along a front, from x0,z0 to x1,z1 with the street on the side `front` gives; a number in a name's place is its share. */
export function row(w, [x0, z0, x1, z1], list, out = .14) {
  const F = front(x0, z0, x1, z1), total = list.reduce((a, l) => a + (l[5] ?? 1), 0); let u = -F.w / 2;
  for (const l of list) { const ww = F.w * (l[5] ?? 1) / total, c = Math.cos(F.yaw), s = Math.sin(F.yaw), m = u + ww / 2, y = H(F.x + m * c + s * 1.2, F.z - m * s + c * 1.2) - w.base;
    w.hang(F, shop(ww - .15, l), u + .08, u + ww - .08, y - .15, y + GF - .15, out); u += ww; }
}
/** Stone balcony slabs that stand out from a front, under the painted rails. */
export function ledges(w, [x0, z0, x1, z1], o, up) {
  const F = front(x0, z0, x1, z1), n = Math.max(1, Math.round(F.w / o.bay)), k = F.w / n; let y = GF + up;
  const P = [];
  for (const [h, win = {}] of o.floors) { if (win.balcony) { const wide = win.balcony === 'run' ? F.w : Math.min(k - .1, (win.w ?? o.bay * .46) * k / o.bay + .7); for (let i = 0; i < (win.balcony === 'run' ? 1 : n); i++) { const x = win.balcony === 'run' ? 0 : -F.w / 2 + k * (i + .5); P.push(box(wide, .18, .75, x, y - .08, .38, o.trim ?? '#e6ddc8'), box(wide, .06, .05, x, y + 1.05, .72, IRON)); for (let q = -wide / 2; q <= wide / 2 + .01; q += wide / Math.max(2, Math.round(wide / .42))) P.push(box(.04, 1.05, .04, x + q, y + .5, .72, IRON)); } } y += h; }
  w.put(F, P);
}
/** Every house of a number: walls in bays, low parts at their own height, roofs. Gives how far a unit's wall sits above the drawing's ground. */
function body(w, units, o, sheet, plain, roof = '#a89a86') {
  const most = Math.max(...units.map(u => u.h)), total = () => sheet().H;
  const top = u => u.h < 12 || u.h < most * .62 ? u.h : total();
  const from = (_, lo) => lo < .3 ? -5 : lo;
  for (const u of units) {
    const hi = top(u);
    w.clad([u], sheet(), () => hi, { from, only: F => F.w >= o.bay * .72 });
    w.clad([u], plain(), () => hi, { from, only: F => F.w < o.bay * .72 });
    w.cap(u.ring, u.base - w.base + hi - .03, roof, u.holes);
  }
}
/** Where a house's front stands, over the drawing's ground. */
const lift = (w, [x0, z0, x1, z1]) => H((x0 + x1) / 2, (z0 + z1) / 2) - w.base;

const house = (o, extra, roof) => { const sheet = bay(o), plain = blank(o); return (w, units) => { body(w, units, o, sheet, plain, roof); for (const f of o.fronts ?? []) ledges(w, f, o, lift(w, f)); extra?.(w, sheet().floors); }; };

// ---- turrets, towers, domes
/** A little round temple on a roof: a drum, a ring of columns, a cap and a figure. */
export function lantern(w, x, z, y, r, c) {
  const P = [drum(r * 1.35, r * 1.25, r * 1.1, 0, y, 0, c, 14), drum(r * 1.45, r * 1.45, .3, 0, y + r * 1.1, 0, c, 14), drum(r * .55, r * .55, r * 2.2, 0, y + r * 1.1, 0, '#8d8270', 10)];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.push(drum(r * .14, r * .12, r * 2.1, Math.cos(a) * r, y + r * 1.1 + .3, Math.sin(a) * r, c, 7)); }
  P.push(drum(r * 1.25, r * 1.25, .4, 0, y + r * 3.2 + .3, 0, c, 14), cap(r, r * 1.05, 0, y + r * 3.2 + .7, 0, c, 14), rod([0, y + r * 4.2 + .7, 0], [0, y + r * 4.2 + 2.6, 0], .07, IRON, .05, 5), ball(r * .22, 0, y + r * 4.2 + 2.2, 0, '#5d675f', 1, 2, 1, 7));
  w.put({ x, z, yaw: 0 }, P);
}
/** A dome of slate on a drum with round eyes, ribs and a finial. */
export function dome(w, x, z, y, r, c, ribs = '#c9bfa8', stone = '#d3c9b4') {
  const P = [drum(r * 1.08, r * 1.08, 2.4, 0, y, 0, stone, 16), drum(r * 1.2, r * 1.2, .35, 0, y + 2.4, 0, ribs, 16), cap(r, r * 1.35, 0, y + 2.75, 0, c, 18)];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; P.push(ball(.42, Math.cos(a) * r * 1.07, y + 1.2, Math.sin(a) * r * 1.07, '#2c3846', 1, 1.25, 1, 8)); }
  P.push(drum(r * .26, r * .22, 1.2, 0, y + 2.75 + r * 1.28, 0, stone, 8), cap(r * .24, r * .34, 0, y + 3.95 + r * 1.28, 0, c, 8), rod([0, y + 4 + r * 1.3, 0], [0, y + 6 + r * 1.3, 0], .08, IRON, .04, 5));
  w.put({ x, z, yaw: 0 }, P);
}
/** The face of a clock. */
const clockFace = once(() => { const s = new Sheet(3, 3, 100); s.disc(1.5, 1.5, 1.45, '#3c3830').disc(1.5, 1.5, 1.3, '#f1ecdd'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s.line([[1.5 + Math.cos(a) * 1.05, 1.5 + Math.sin(a) * 1.05], [1.5 + Math.cos(a) * 1.22, 1.5 + Math.sin(a) * 1.22]], .07, '#2a261f'); } return s.line([[1.5, 1.5], [1.5, 2.45]], .09, '#2a261f').line([[1.5, 1.5], [2.15, 1.3]], .11, '#2a261f'); });

/** One face of a square tower: stone, a few windows, and a loggia of tall openings at the top. */
const towerFace = (wall, trim, loggia = 3) => once(() => {
  const s = new Sheet(10, 22, 60); s.stone(wall, 1.1, .46, 'rgba(70,55,35,.2)', 0, 0, 10, 22, .05);
  for (const y of [1.2, 4.8, 8.4]) for (const x of [1.3, 4.3, 7.3]) s.win(x, y, 1.4, 2.3, { edge: trim, cols: 2, rows: 3 });
  s.band(12, .4, trim, .6);
  const k = 8.4 / loggia; for (let i = 0; i < loggia; i++) { const x = .8 + i * k; s.fill(x + .25, 13.2, k - .5, 5.8, 'round', trim).fill(x + .45, 13.2, k - .9, 5.6, 'round', '#4b4335').r(x + .45, 13.2, k - .9, 1, trim); }
  s.band(19.8, .5, trim, .5); for (let x = .2; x < 10; x += .5) s.r(x, 20.6, .24, 1, trim);
  return s;
});
function tower(w, x, z, yaw, y0, y1, side, sheet) {
  for (let i = 0; i < 4; i++) w.hang({ x, z, yaw: yaw + i * Math.PI / 2 }, sheet(), -side / 2, side / 2, y0, y1, side / 2);
  w.put({ x, z, yaw }, [box(side + .7, .45, side + .7, 0, y1, 0, '#e2d9c4'), box(side - .1, .2, side - .1, 0, y1 - .2, 0, '#a89a86')]);
}

// ---- El Triangle, 1998: pale stone in big panels, with the Gothic window of Casa Sicart set into the wall; Café Zurich at the corner
const TRI = { bay: 4.4, wall: '#dcd8cf', trim: '#ebe8e0', base: '#cfcbc2', block: 2.2, course: 1.1, parapet: 1.4, floors: [[3.9, { w: 3.6, h: 1.9, cols: 4, rows: 1, edge: '#a7a49c' }], [3.9, { w: 1.6, h: 2.4, cols: 1 }], [3.9, { w: 1.6, h: 2.4, cols: 1 }], [3.9, { w: 1.6, h: 2.4, cols: 1 }], [3.6, { w: 3.8, h: 2.1, cols: 5, rows: 1, edge: '#a7a49c' }]] };
const sicart = once(() => { const s = new Sheet(6, 6.4, 100), c = '#cbb792', d = '#8d7a58'; s.r(0, 0, 6, 6.4, '#dcd8cf').r(.5, .8, 5, .5, c).r(.5, .72, 5, .1, d); for (let i = 0; i < 3; i++) { const x = .7 + i * 1.56; s.fill(x, 1.3, 1.4, 3.6, 'ogive', c).fill(x + .14, 1.4, 1.12, 3.2, 'ogive', '#8d8068').r(x + .66, 1.4, .08, 2.6, c); for (let j = 0; j < 4; j++) s.disc(x + .7, 4.9 + j * .28, .24 - j * .04, c).disc(x + .7, 4.9 + j * .28, .09 - j * .015, d); } for (let x = .6; x < 5.4; x += .42) s.disc(x + .18, 1.05, .15, d).disc(x + .18, 1.05, .08, c); return s; });
export const triangle = house(TRI, w => {
  const f = [686.2, -473.2, 716.5, -426.8], F = front(...f), up = lift(w, f);
  row(w, f, [['fnac', '#2a2723', '#e8a11c', '800 1px Arial, sans-serif', 2, 2], ['EL TRIANGLE', '#151515', '#f4efe4', '600 1px Georgia, serif', 3, 1.6], ['SEPHORA', '#0e0e0e', '#ffffff', '400 1px Arial, sans-serif', 10, 1.4], ['CAFÉ ZURICH', '#161616', '#f1ead6', '700 1px Georgia, serif', 0, 1]]);
  w.hang(F, sicart(), -4, 2, up + 9, up + 15.4, .18);
  const x = F.w / 2 - 5; w.put(F, [box(9.6, .12, 2.6, x, up + 3.35, 1.4, '#1b1b1b'), box(9.6, .28, .06, x, up + 3.15, 2.72, '#1b1b1b'), ...[-4.6, 0, 4.6].map(d => rod([x + d, up, 2.65], [x + d, up + 3.3, 2.65], .05, IRON, .05, 6))]);
});

// ---- Banco de Bilbao, 1952, now Zara: a tower at the corner with a clock and a globe
const BBVA = { bay: 3.3, wall: '#d8cbb0', trim: '#e8dec6', base: '#c4b496', arches: true, floors: [[4.2, { h: 3, w: 1.6 }], [3.6, { balcony: 'one', w: 1.3 }], [3.6, { w: 1.3 }], [3.6, { w: 1.3 }], [3.6, { w: 1.3, band: 2 }], [3.4, { w: 1.2, top: 'round' }], [3.2, { w: 1.2 }]], fronts: [[649.6, -528.9, 659.7, -513.3]] };
export const bbva = house(BBVA, (w, top) => {
  const x = 652, z = -508.5, yaw = Math.atan2(.84, -.54), y = top + .8;
  tower(w, x, z, yaw, y - 6, y + 9, 9, towerFace('#d8cbb0', '#e8dec6', 3));
  w.put({ x, z, yaw }, [box(6.6, 5, 6.6, 0, y + 11.7, 0, '#d8cbb0'), box(7.2, .4, 7.2, 0, y + 14.4, 0, '#e8dec6'), drum(2.6, 2.2, 3, 0, y + 14.6, 0, '#d8cbb0', 8), drum(2.9, 2.9, .35, 0, y + 17.6, 0, '#e8dec6', 8), cap(2.1, 2, 0, y + 17.9, 0, '#8f8a7c', 12), rod([0, y + 19.8, 0], [0, y + 22.2, 0], .1, IRON, .08, 5), ball(1.05, 0, y + 22.6, 0, '#b9a86a', 1, 1, 1, 12)]);
  for (let i = 0; i < 4; i++) w.hang({ x, z, yaw: yaw + i * Math.PI / 2 }, clockFace(), -1.5, 1.5, y + 10.2, y + 13.2, 3.34);
  row(w, [649.6, -528.9, 659.7, -513.3], [['ZARA', '#e9e2d0', '#151515', '400 1px Georgia, serif', 3]]);
  row(w, [660.2, -508.7, 657.7, -499.7], [['ZARA', '#e9e2d0', '#151515', '400 1px Georgia, serif', 3]]);
});

// ---- Plaça de Catalunya 6, no photograph: a plain stone front of its time
const SIX = { bay: 3, wall: '#cfc3ab', trim: '#e3dac4', floors: [[4, { balcony: 'run', w: 1.3 }], [3.6, { balcony: 'one', w: 1.2 }], [3.6, { balcony: 'one', w: 1.2 }], [3.5, { w: 1.2 }], [3.4, { w: 1.2 }], [3.2, { w: 1.2, band: 1 }]], fronts: [[641.4, -541.4, 649.6, -528.9]] };
export const six = house(SIX, w => row(w, [641.4, -541.4, 649.6, -528.9], [['ZARA', '#2e2b27', '#f3efe6', '400 1px Georgia, serif', 3]]));

// ---- Casa Marcel·lí Jané: red walls, pale stone round the windows, balconies the whole way across; a hotel
const JANE = { bay: 2.7, wall: '#c45f55', trim: '#eadbb5', base: '#dfcda6', floors: [[3.9, { wall: '#dfcda6', balcony: 'run', w: 1.2, h: 2.6 }], [3.4, { balcony: 'run', w: 1.15, shutter: '#8fb0bd' }], [3.4, { balcony: 'one', w: 1.15, shutter: '#8fb0bd', hood: true }], [3.4, { balcony: 'run', w: 1.15, shutter: '#8fb0bd' }], [3.2, { balcony: 'one', w: 1.1, hood: true }]], fronts: [[629.2, -560, 641.4, -541.4]] };
export const jane = house(JANE, w => {
  const f = [629.2, -560, 641.4, -541.4], F = front(...f), up = lift(w, f);
  row(w, f, [['CaixaBank', '#f4f3ef', '#1f4f9a', '700 1px Arial, sans-serif', 11], ['H10 Catalunya Plaza', '#2a2622', '#efe3c2', '400 1px Georgia, serif', 11, 1.3], ['CaixaBank', '#f4f3ef', '#1f4f9a', '700 1px Arial, sans-serif', 11]]);
  const sign = new Sheet(8, 1, 100); sign.r(0, 0, 8, 1, '#3a332b').text('H10  HOTELS', 4, .5, .72, '#f2e7c6', '600 1px Georgia, serif', 7.6);
  w.hang(F, sign, -4, 4, up + GF + .1, up + GF + 1.1, .85);
});

// ---- Casa Bosch i Alsina: grey-gold stone, green shutters, Gothic windows and a glazed gallery
const BOSCH = { bay: 2.8, wall: '#c3b79c', trim: '#ded4bc', base: '#b5a88c', floors: [[4, { balcony: 'run', w: 1.25, top: 'ogive', h: 2.9 }], [3.5, { balcony: 'one', w: 1.1, shutter: '#3f6355' }], [3.5, { balcony: 'one', w: 1.1, shutter: '#3f6355' }], [3.4, { balcony: 'one', w: 1.1, shutter: '#3f6355' }], [3.2, { w: 1.4, top: 'ogive', pair: true, band: 2 }]], fronts: [] };
const gallery = once(() => { const s = new Sheet(7, 3.6, 90); s.r(0, 0, 7, 3.6, '#4d6a5c'); for (let i = 0; i < 8; i++) s.win(.15 + i * .855, .7, .7, 2.3, { top: 'round', edge: null, cols: 1, rows: 3, bar: '#38503f' }); return s.r(0, 3.25, 7, .35, '#38503f').r(0, 0, 7, .5, '#38503f'); });
export const bosch = house(BOSCH, (w, top) => {
  // its long front looks up the Ronda de la Universitat, by the corner of the plaza
  const f = [611.7, -564.5, 629.2, -560], F = front(...f), up = lift(w, f);
  ledges(w, f, BOSCH, up); row(w, f, [['KFC', '#b7262a', '#ffffff', '800 1px Arial, sans-serif', 0], ['Txapela', '#3b2a22', '#f0e2c8', '600 1px Georgia, serif', 0]]);
  w.hang(F, gallery(), -3.5, 3.5, up + GF + .2, up + GF + 3.8, .9).put(F, [box(7.2, .3, 1, 0, up + GF + .05, .5, '#ded4bc'), box(7.2, .25, 1, 0, up + GF + 3.9, .5, '#ded4bc')]);
  const P = []; for (let x = -F.w / 2 + .5; x < F.w / 2; x += 2.8) P.push(box(.34, 1.5, .34, x, up + top + 1.5, -.15, '#ded4bc'), spire(.3, .9, x, up + top + 2.2, -.15, '#ded4bc', 4)); w.put(F, P);
});

// ---- Casa Pich i Pon: great arches below, broad blue windows, two lanterns over the rounded corner
const PICH = { bay: 3.1, wall: '#d9c9a4', trim: '#ece0bf', base: '#cdbb94', arches: true, frame: '#2f3e55', floors: [[3.8, { w: 2, h: 2.6, cols: 3, balcony: 'run' }], [3.5, { w: 2, cols: 3 }], [3.5, { w: 2, cols: 3 }], [3.5, { w: 2, cols: 3, band: 2 }], [3.4, { w: 2.2, pair: true, balcony: 'run' }], [2.6, { w: 1.2, h: 1.6, top: 'round' }]], fronts: [[674.8, -630.3, 644.7, -615.9]] };
export const pichIPon = house(PICH, (w, top) => {
  lantern(w, 645.5, -620, top + .2, 2.1, '#efe6cf'); lantern(w, 627.5, -621.5, top + .2, 2.1, '#efe6cf');
  const f = [674.8, -630.3, 644.7, -615.9]; row(w, f, [['Desigual', '#efe7d2', '#111111', '800 1px Arial, sans-serif', 3, 1.4], ['Desigual', '#efe7d2', '#111111', '800 1px Arial, sans-serif', 3, 1]]);
  const F = front(...f); w.put(F, balusters(-F.w / 2, F.w / 2, lift(w, f) + top + .4, -.2, '#ece0bf', 1.1, .6));
});

// ---- Banco Español de Crédito, 1940s, now a hotel: white stone and the square tower
const BANESTO = { bay: 2.9, wall: '#ded7c5', trim: '#eee9db', base: '#cfc6b0', floors: [[4.2, { h: 3, w: 1.4, hood: true }], [3.5, { w: 1.3 }], [3.5, { w: 1.3 }], [3.5, { w: 1.3 }], [3.5, { w: 1.3, band: 2 }], [3.4, { w: 1.2, balcony: 'one' }], [3, { w: 1.1 }]] };
export const banesto = house(BANESTO, (w, top) => {
  const x = 678.5, z = -637.5, yaw = Math.atan2(.44, .9), y = top + .6;
  tower(w, x, z, yaw, y - 2, y + 20, 11, towerFace('#ded7c5', '#eee9db', 4));
  w.put({ x, z, yaw }, [box(8, 4, 8, 0, y + 22.2, 0, '#ded7c5'), box(8.6, .4, 8.6, 0, y + 24.4, 0, '#eee9db'), ...[-3.4, 3.4].flatMap(a => [-3.4, 3.4].flatMap(b => [drum(.45, .35, 1.4, a, y + 24.6, b, '#eee9db', 8), ball(.45, a, y + 26.4, b, '#eee9db', 1, 1.3, 1, 8)]))]);
  const sign = new Sheet(8, 1.5, 90); sign.r(0, 0, 8, 1.5, '#ded7c5').text('IBEROSTAR', 4, .75, 1.1, '#6d6450', '600 1px Georgia, serif', 7.8);
  w.hang({ x, z, yaw }, sign, -4, 4, y + 8.6, y + 10.1, 5.6);
  row(w, [717, -651.9, 686.3, -636.4], [['Apple', '#d9d4c8', '#222222', '500 1px Arial, sans-serif', 21, 1.3], ['IBEROSTAR PASEO DE GRACIA', '#2c2a27', '#e8dcc0', '500 1px Georgia, serif', 11, 1.3], ['Santander', '#c8102e', '#ffffff', '700 1px Arial, sans-serif', 11]]);
  row(w, [687.1, -634.9, 675.4, -629.2], [['IBEROSTAR', '#2c2a27', '#e8dcc0', '500 1px Georgia, serif', 11]]);
  row(w, [719.2, -659.6, 718, -653.6], [['Apple', '#d9d4c8', '#222222', '500 1px Arial, sans-serif', 21]]);
});

// ---- Cases Rocamora: grey stone, bay windows and pointed turrets tiled in gold
const ROCA = { bay: 3, wall: '#bfb49b', trim: '#d9d0ba', base: '#ab9f85', frame: '#4a3a2a', floors: [[4.2, { w: 1.7, h: 3, top: 'ogive', balcony: 'run' }], [3.6, { balcony: 'one', w: 1.3, top: 'low' }], [3.6, { w: 1.4, pair: true }], [3.6, { balcony: 'one', w: 1.3, top: 'low' }], [3.4, { w: 1.3, top: 'ogive', pair: true, band: 2 }]], fronts: [[777.3, -689.3, 755.3, -712.6], [803.3, -695.3, 787.5, -687.3]] };
export const rocamora = house(ROCA, (w, top) => {
  for (const [x, z, r, h] of [[756.5, -718, 3, 9], [782.5, -690.5, 3.2, 10], [767, -703, 2.2, 6]]) w.put({ x, z, yaw: 0 }, [drum(r, r, 3.4, 0, top - 1, 0, '#bfb49b', 8, .39), drum(r * 1.15, r * 1.15, .35, 0, top + 2.4, 0, '#d9d0ba', 8, .39), spire(r * 1.02, h, 0, top + 2.7, 0, '#b98f4a', 8), ball(.4, 0, top + 2.8 + h, 0, '#d9b96a', 1, 1.4, 1, 8), ...Array.from({ length: 8 }, (_, i) => spire(.28, 1.8, Math.cos(i * .785) * r, top + 2.7, Math.sin(i * .785) * r, '#d9d0ba', 4))]);
  row(w, [777.3, -689.3, 755.3, -712.6], [['Camper', '#f1eee6', '#b3202a', '700 1px Arial, sans-serif', 7], ['adidas', '#111111', '#ffffff', '800 1px Arial, sans-serif', 7, 1.4], ['Farggi', '#5a3324', '#f3e3c4', 'italic 700 1px Georgia, serif', 1]]);
  row(w, [803.3, -695.3, 787.5, -687.3], [['ÓPTICA UNIVERSITARIA', '#17365c', '#ffffff', '600 1px Arial, sans-serif', 22], ['TACO BELL', '#3d1d59', '#ffffff', '800 1px Arial, sans-serif', 0]]);
});

// ---- Telefónica, 1927: tall pale stone with pilasters, stepping up to a tower at the corner of the Portal de l'Àngel
const TELE = { bay: 3, wall: '#d6c9a8', trim: '#e8ddc0', base: '#c2b391', pilasters: '#e0d3b2', frame: '#3a3f3c', floors: [[4.4, { w: 2, h: 3, cols: 3 }], [3.5, { w: 1.7 }], [3.5, { w: 1.7 }], [3.5, { w: 1.7 }], [3.5, { w: 1.7, band: 2 }], [3.4, { w: 1.5, balcony: 'run' }], [3.2, { w: 1.4 }]], fronts: [[895, -537.9, 893.8, -553.8]] };
export const telefonica = house(TELE, (w, top) => {
  const x = 902, z = -545, yaw = Math.atan2(-1, -.07);
  w.put({ x, z, yaw }, [box(13, 5, 11, 0, top + 1, -1, '#d6c9a8'), box(13.6, .4, 11.6, 0, top + 3.6, -1, '#e8ddc0')]);
  tower(w, x, z, yaw, top + 1, top + 14, 7.4, towerFace('#d6c9a8', '#e8ddc0', 3));
  w.put({ x, z, yaw }, [box(4.6, 3, 4.6, 0, top + 15.6, 0, '#d6c9a8'), box(5.2, .35, 5.2, 0, top + 17.2, 0, '#e8ddc0'), rod([0, top + 17.3, 0], [0, top + 22, 0], .09, IRON, .05, 5)]);
  row(w, [895, -537.9, 893.8, -553.8], [['movistar', '#0b9fe0', '#ffffff', '700 1px Arial, sans-serif', 21]]);
  row(w, [893.8, -553.8, 896.5, -558.2], [['movistar', '#0b9fe0', '#ffffff', '700 1px Arial, sans-serif', 21]]);
});

// ---- Banco de España, 1955: heavy rusticated stone, a great door, obelisks on the corner
const BDE = { bay: 3.6, wall: '#bfae8d', trim: '#d6c7a6', base: '#a99776', block: 1.4, course: .62, frame: '#33302a', floors: [[4.8, { w: 1.6, h: 3.2, hood: true }], [3.9, { w: 1.5, hood: true }], [3.9, { w: 1.5 }], [3.9, { w: 1.5 }], [3.8, { w: 1.5, band: 2 }], [3.6, { w: 1.4, top: 'round', balcony: 'one' }]], parapet: 1.8, fronts: [[843.4, -476.3, 861.9, -505.1]] };
export const bancoEspana = house(BDE, (w, top) => {
  const x = 871, z = -505.5, yaw = Math.atan2(-.84, -.54), y = top + lift(w, [843.4, -476.3, 861.9, -505.1]);
  tower(w, x, z, yaw, y - 4, y + 8, 11, towerFace('#bfae8d', '#d6c7a6', 3));
  w.put({ x, z, yaw }, [-4.8, 4.8].flatMap(a => [-4.8, 4.8].flatMap(b => [box(1, 1.2, 1, a, y + 8.8, b, '#d6c7a6'), spire(.6, 3.4, a, y + 9.4, b, '#d6c7a6', 4)])));
  const f = [843.4, -476.3, 861.9, -505.1], F = front(...f), up = lift(w, f);
  const door = new Sheet(9, 8.6, 90); door.stone('#a99776', 1.4, .62, 'rgba(30,20,8,.4)').fill(2.4, 0, 4.2, 6.6, 'round', '#d6c7a6').fill(2.8, 0, 3.4, 6.2, 'round', '#2c2a20'); for (let i = 1; i < 8; i++) door.r(2.8 + i * .425, 0, .07, 5.3, '#4a5744'); door.r(1.2, 6.9, 6.6, 1, '#d6c7a6').text('BANCO DE ESPAÑA', 4.5, 7.4, .55, '#4c4232', '600 1px Georgia, serif', 6.3);
  w.hang(F, door, -4.5, 4.5, up, up + 8.6, .2).put(F, columns(4, -3.9, 3.9, up, 6.6, .34, .55, '#cbbb99'));
});

// ---- Olivia Plaza hotel: a plain grid of big panes in grey-beige stone over a dark base
const OLIVIA = { bay: 2.6, wall: '#bcb4a4', trim: '#cbc4b4', base: '#2c2a2a', block: 1.3, course: .9, frame: '#6a6c6e', floors: Array.from({ length: 10 }, () => [3.4, { w: 2, h: 2.4, cols: 1, rows: 1, edge: '#8f897c' }]), parapet: .8 };
export const olivia = house(OLIVIA, w => row(w, [832.3, -459.1, 843.4, -476.3], [['orange', '#111111', '#ff7900', '800 1px Arial, sans-serif', 21, .7], ['hotel olivia plaza', '#2c2a2a', '#f1ece0', '300 1px Arial, sans-serif', 11, 1.3]]));

// ---- Plaça de Catalunya 20: brick-red offices in long bands of glass
const BRICK = { bay: 3, wall: '#9a5a41', trim: '#b9907a', base: '#6e6660', brick: true, frame: '#2b2624', floors: Array.from({ length: 10 }, () => [3.25, { w: 2.86, h: 1.7, cols: 3, rows: 1, edge: '#5d4a42', rim: .08 }]), parapet: 1 };
export const brick = house(BRICK, w => row(w, [820.8, -441.5, 832.3, -459.1], [['Foot Locker', '#151515', '#ffffff', 'italic 800 1px Arial, sans-serif', 7, 1.4], ['', '#4d4743', '#fff', '700 1px Arial', 3]]));

// ---- Banco de Vizcaya, now Hard Rock Cafe: pale stone over pink granite, with a tower at one side and a figure in its niche
const ROCK = { bay: 2.6, wall: '#cbc2ad', trim: '#ddd5c2', base: '#9c7a70', block: 1.3, course: .6, frame: '#2f3a3a', floors: [[3.6, { wall: '#9c7a70', w: 1.3, h: 2.2, edge: '#b89a8e' }], [3.4, { w: 1.3 }], [3.4, { w: 1.3 }], [3.4, { w: 1.3 }], [3.4, { w: 1.3 }], [3.4, { w: 1.3, band: 2 }], [3.6, { w: 1.4, h: 2.9, pair: true }]], parapet: 1.4, fronts: [] };
export const hardRock = house(ROCK, (w, top) => {
  const f = [812.1, -428.5, 820.8, -441.5], F = front(...f), up = lift(w, f);
  row(w, f, [['Hard Rock Cafe', '#9c7a70', '#2a1d16', 'italic 700 1px Georgia, serif', 0]]);
  w.put(F, [box(4.6, 7, 3, -F.w / 2 + 2.4, up + top + 2.4, -1.4, '#cbc2ad'), box(5, .4, 3.4, -F.w / 2 + 2.4, up + top + 6, -1.4, '#ddd5c2'), drum(.75, .75, .2, 0, 0, 0, '#2c3846', 16).rotateX(Math.PI / 2).translate(-F.w / 2 + 2.4, up + top + 4.6, .12), box(1.5, 3.4, .1, -F.w / 2 + 2.4, up + top + .8, .1, '#3d362c'), drum(.42, .3, 2, -F.w / 2 + 2.4, up + top - .6, .4, '#5b625a', 8), ball(.25, -F.w / 2 + 2.4, up + top + 1.6, .4, '#5b625a', 1, 1.2, 1, 7)]);
  for (const x of [-2.4, 2.4]) w.put(F, [drum(1.2, 1.2, .08, x, up + 2.35, 1.6, '#f0ebdf', 8), spire(1.25, .5, x, up + 2.4, 1.6, '#f0ebdf', 8), rod([x, up, 1.6], [x, up + 2.4, 1.6], .04, IRON, .04, 5)]);
});

// ---- Banca Arnús: rich carved stone, round turrets under slate domes and a clock at the corner
const ARNUS = { bay: 2.8, wall: '#c8bea6', trim: '#e0d8c2', base: '#b0a48a', arches: true, floors: [[4, { balcony: 'run', w: 1.3, top: 'round', h: 2.9 }], [3.6, { balcony: 'one', w: 1.2, hood: true }], [3.6, { w: 1.4, pair: true, band: 2 }], [3.5, { balcony: 'one', w: 1.2, top: 'low' }], [3.2, { w: 1.2, top: 'round' }]], fronts: [[788.2, -391.4, 799.5, -408.7], [806.8, -410.3, 826.5, -397]] };
export const arnus = house(ARNUS, (w, top) => {
  const up = lift(w, [788.2, -391.4, 799.5, -408.7]);
  w.put({ x: 804.4, z: -410.5, yaw: 0 }, [drum(3.4, 3.4, up + top + 2, 0, -3, 0, '#c8bea6', 16), drum(3.7, 3.7, .4, 0, up + GF - .3, 0, '#e0d8c2', 16), drum(3.7, 3.7, .4, 0, up + top - 3.4, 0, '#e0d8c2', 16)]);
  dome(w, 804.4, -410.5, up + top - 1, 3.4, '#6d7270'); dome(w, 789.5, -391.5, up + top - .5, 2.4, '#6d7270');
  const F = { x: 804.4, z: -410.5, yaw: Math.atan2(-.55, -.84) };
  for (const turn of [-.55, 0, .55]) for (let j = 0; j < 4; j++) w.put({ ...F, yaw: F.yaw + turn }, [box(1.1, 2.1, .12, 0, up + GF + 2.2 + j * 3.6, 3.36, '#2c3846'), box(1.3, .18, .3, 0, up + GF + 1.05 + j * 3.6, 3.42, '#e0d8c2')]);
  w.hang(F, clockFace(), -1.1, 1.1, up + top - 3, up + top - .8, 3.6);
  row(w, [788.2, -391.4, 799.5, -408.7], [['', '#2f2b27', '#fff', '700 1px Arial', 3], ['', '#2f2b27', '#fff', '700 1px Arial', 3]]);
});
