import { Sheet, GLASS, box, ball, rod, drum, cap, front } from '../../../src/landmarks/kit.js';
import { once, balusters, inside } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
import { GF, bay, blank, row, ledges, lantern, dome } from './plaza.js';
import { SHOPS } from './plazaShops.js';
/* The houses round Plaça de la Universitat, Plaça de Francesc Macià and Plaça d'Urquinaona, with their shops. Where Wikimedia Commons has a
   photograph the front follows it (used as reference only); the others are fronts of their time with made-up colors. */

const UNI = [237, -418], MACIA = [-1416, -1184], URQUI = [1047, -807];

/** A classic front of `n` floors over the ground floor, in the colors of `c`. */
const classic = (c, n) => ({
  bay: c.bay ?? 2.9, wall: c.wall, trim: c.trim, base: c.base, brick: c.brick, frame: c.frame, open: c.open,
  floors: Array.from({ length: n }, (_, i) => i === 0 ? [3.9, { balcony: 'run', w: 1.3, h: 2.7, top: c.first }]
    : i === n - 1 ? [3.1, { w: 1.2, top: c.last, band: 1 }]
      : [3.4, { balcony: i % 3 === 2 ? 'run' : 'one', w: 1.15, shutter: c.shutter, hood: c.hood && i % 2 === 1, top: c.mid }]),
});
/** Offices in bands of glass. */
const modern = (c, n) => ({ offices: true, bay: c.bay ?? 3, wall: c.wall, trim: c.trim, base: c.base, frame: c.frame, floors: Array.from({ length: n }, () => [3.3, { w: (c.bay ?? 3) - .18, h: c.h ?? 1.9, cols: 3, rows: 1, edge: c.trim, rim: .06 }]), parapet: 1 });

const P = {
  cream: { wall: '#d8cbab', trim: '#ebe2ca', base: '#c2b393' }, ivory: { wall: '#e0d8c4', trim: '#f0ebdc', base: '#c9c0aa' },
  grey: { wall: '#bfb8a8', trim: '#d8d2c2', base: '#a59e8e' }, ochre: { wall: '#c9a66b', trim: '#e6d5ae', base: '#b39a70' },
  rose: { wall: '#c98d78', trim: '#e8d6c0', base: '#c0a58c' }, brick: { wall: '#a5654a', trim: '#e0ceb0', base: '#b59f7e', brick: true },
  tan: { wall: '#b98d55', trim: '#d8bd8e', base: '#8f7a5c', brick: true }, sand: { wall: '#cbb58e', trim: '#dfd0ae', base: '#a8967a' },
};
const GUESS = [P.cream, P.ochre, P.grey, P.ivory, P.sand, P.rose];

/** How a shop paints its name board; the rest are dark with pale letters. */
const BRAND = {
  'Caixabank': ['#f4f3ef', '#1f4f9a'], 'CaixaBank': ['#f4f3ef', '#1f4f9a'], 'Banco Santander': ['#c8102e', '#ffffff'], "McDonald's": ['#1d3d2f', '#ffc72c'], 'KFC': ['#b7262a', '#ffffff'],
  'Burger King': ['#f2e8d0', '#c8102e'], 'Starbucks': ['#00573b', '#ffffff'], 'Lidl': ['#0050aa', '#fff000'], "Foster’s Hollywood": ['#8a1c1c', '#ffffff'], '100 Montaditos': ['#2f4a2a', '#f2e6c0'], 'La Vanguardia': ['#ffffff', '#111111'],
};
const DARK = [['#2a2725', '#efe9da'], ['#3b2f28', '#f0dfc0'], ['#1f2c38', '#e8edf2'], ['#2f3b30', '#eef0e0'], ['#4a2b2b', '#f4e6d8'], ['#e9e4d8', '#2b2520']];
const look = (name, i, room = 3) => { const b = BRAND[name], [g, ink] = b ?? DARK[(name.length * 7 + i) % DARK.length]; return [name, g, ink, name.length % 3 ? '600 1px Arial, sans-serif' : '600 1px Georgia, serif', room]; };

const off = F => [Math.sin(F.yaw), Math.cos(F.yaw)];
/** The walls of a house that look at the square and stand on the pavement, as [x0, z0, x1, z1]. */
function fronts(w, [cx, cz]) {
  const out = [];
  for (const u of w.units) for (const [x0, z0, x1, z1, lo] of u.walls) {
    const F = front(x0, z0, x1, z1), [nx, nz] = off(F), d = Math.hypot(cx - F.x, cz - F.z);
    if (F.w < 4 || lo > .3 || (nx * (cx - F.x) + nz * (cz - F.z)) / d < .5 || w.units.some(v => v !== u && inside(v.ring, F.x + nx, F.z + nz))) continue;
    out.push([x0, z0, x1, z1, u.h]);
  }
  return out;
}
/** A piece of a front, from `a` to `b` metres along it, in the way `row` wants it. */
const piece = (F, a, b) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), u = d => [F.x + (d - F.w / 2) * c, F.z - (d - F.w / 2) * s]; return [...u(b), ...u(a)]; }; // a wall runs from right to left, seen from the street
/** The ground floor of a front: each shop of the map where it is, unnamed windows between them. */
function street(w, f, n) {
  const F = front(...f.slice(0, 4)), c = Math.cos(F.yaw), s = Math.sin(F.yaw);
  const here = SHOPS.map(([x, z, name, room]) => ({ room, u: (x - F.x) * c - (z - F.z) * s + F.w / 2, out: (x - F.x) * s + (z - F.z) * c, name }))
    .filter(p => p.u > -1 && p.u < F.w + 1 && p.out > -9 && p.out < 4).sort((a, b) => a.u - b.u);
  const spans = []; let at = 0;
  here.slice(0, Math.max(1, Math.floor(F.w / 3.5))).forEach((p, i, all) => {
    const before = i ? (all[i - 1].u + p.u) / 2 : 0, after = i < all.length - 1 ? (p.u + all[i + 1].u) / 2 : F.w;
    const a = Math.max(at, before, p.u - 4), b = Math.min(F.w, Math.max(a + 3.5, Math.min(after, p.u + 4)));
    if (b - a < 3) return;
    if (a - at > 2.5) spans.push([at, a, '']);
    spans.push([a, b, p.name, p.room]); at = b;
  });
  if (F.w - at > 2.5) spans.push([at, F.w, '']);
  spans.forEach(([a, b, name, room], i) => row(w, piece(F, a, b), [look(name, i + n, room)], .13));
}

/** A house of one front style: its walls, roof, balconies and shops. `extra` puts on what is its own. */
function house(centre, palette, { style = classic, extra, plainTop = false, floors } = {}) {
  const made = new Map();
  return (w, units) => {
    const most = Math.max(...units.map(u => u.h)), n = floors ?? Math.max(3, Math.min(9, Math.round((most - GF - 1.2) / 3.4)));
    let m = made.get(n); if (!m) { const o = style(palette, n); made.set(n, m = [o, bay(o), blank(o)]); }
    const [o, sheet, plain] = m, total = () => sheet().H, top = u => u.h < 12 || u.h < most * .62 ? u.h : total();
    for (const u of units) {
      const hi = top(u), from = (_, lo) => lo < .3 ? -5 : lo;
      w.clad([u], sheet(), () => hi, { from, only: F => F.w >= o.bay * .5 });
      w.clad([u], plain(), () => hi, { from, only: F => F.w < o.bay * .5 });
      w.cap(u.ring, u.base - w.base + hi - .03, '#a89a86', u.holes);
    }
    const all = fronts(w, centre), main = all.filter(f => top({ h: f[4] }) === total()); // no balconies or roofs in the air over a low part
    all.forEach((f, i) => street(w, f, i));
    if (!plainTop) for (const f of main) ledges(w, f.slice(0, 4), o, H((f[0] + f[2]) / 2, (f[1] + f[3]) / 2) - w.base);
    extra?.(w, main, total());
  };
}
/** The longest of the fronts, with its height over the drawing's ground. */
const chief = (w, fs) => { const f = fs.reduce((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) > Math.hypot(a[2] - a[0], a[3] - a[1]) ? b : a); return [front(...f.slice(0, 4)), H((f[0] + f[2]) / 2, (f[1] + f[3]) / 2) - w.base]; };
/** Big letters over the door of a house of shows. */
const marquee = (text, ground, ink, wide = 14, tall = 1.5) => {
  const sheet = once(() => { const s = new Sheet(wide, tall, 80); s.r(0, 0, wide, tall, ground).text(text, wide / 2, tall / 2, tall * .68, ink, '800 1px Arial, sans-serif', wide - .6); return s; });
  return (w, fs) => { if (!fs.length) return; const [F, up] = chief(w, fs), k = Math.min(wide, F.w - .5) / 2; w.hang(F, sheet(), -k, k, up + GF - .5, up + GF - .5 + tall, .9).put(F, [box(k * 2, .2, 1, 0, up + GF - .6, .45, '#2b2b2e')]); };
};

// ---- towers, at the heights of the map
/** A floor that repeats to any height. */
const storey = paint => once(() => { const s = new Sheet(3, 3.3, 80); s.tall = true; paint(s); return s; });
function tower(centre, sheet, roof, extra) {
  return (w, units) => {
    for (const u of units) { w.clad([u], sheet(), () => u.h, { from: (_, lo) => lo < .3 ? -3.3 : lo }); w.cap(u.ring, u.base - w.base + u.h - .03, roof, u.holes); }
    const main = fronts(w, centre); main.forEach((f, i) => street(w, f, i));
    extra?.(w, units, main);
  };
}
// Torre Urquinaona, 1970: brown granite, windows in narrow upright slots
const granite = storey(s => s.stone('#7d5c52', .6, .55, 'rgba(30,15,10,.35)', 0, 0, 3, 3.3, .1).r(.25, .35, .85, 2.6, '#2c2a2c').r(.3, .4, .75, 2.5, GLASS).r(1.9, .35, .85, 2.6, '#2c2a2c').r(1.95, .4, .75, 2.5, GLASS).home(.3, .4, .75, 2.5).home(1.95, .4, .75, 2.5).r(0, 0, 3, .16, '#5f443d'));
// Edifici Fàbregas, 1944: orange brick over pale bands
const fabrega = storey(s => { s.lived = 'home'; s.stone('#b86c49', .26, .09, 'rgba(240,220,200,.3)', 0, 0, 3, 3.3, .1).win(.8, .9, 1.4, 1.7, { edge: '#e6dac6', cols: 2, rows: 2, bar: '#5a4638' }).r(0, 0, 3, .22, '#e6dac6'); });
// Torre Macià, 1983: copper-colored glass with a green-blue band every few floors
const copper = storey(s => { s.r(0, 0, 3, 3.3, '#b08a5c'); for (let i = 0; i < 3; i++) s.r(i + .06, .9, .88, 2.34, ['#b98a55', '#c99a62', '#ad8050'][i]).r(i + .06, .1, .88, .72, '#8a6440').home(i + .06, .9, .88, 2.34, 'tinted'); s.r(0, 0, 3, .08, '#d8c7a8'); });
// Edifici Winterthur: rounded, a white slab and a band of dark glass to each floor
const rings = storey(s => { s.r(0, 0, 3, 3.3, GLASS); for (let x = 0; x < 3; x += .75) s.r(x, .55, .06, 2.75, '#9aa3aa').home(x + .06, .65, .69, 2.65, 'office'); s.r(0, 0, 3, .55, '#e4e2dc').r(0, .55, 3, .1, 'rgba(0,0,0,.35)'); });

export const torreUrquinaona = tower(URQUI, granite, '#5f443d', (w, units) => { const tall = units.reduce((a, u) => u.h > a.h ? u : a), x = tall.x, z = tall.z, y = tall.base - w.base + tall.h; w.put({ x, z, yaw: 0 }, [drum(4, 3.4, 3.5, 0, y, 0, '#7d5c52', 8, .39), drum(3.6, 3.6, .4, 0, y + 3.5, 0, '#5f443d', 8, .39), rod([0, y + 3.8, 0], [0, y + 8, 0], .09, '#3a3a3a', .05, 5)]); });
export const fabregas = tower(URQUI, fabrega, '#a89a86');
export const torreMacia = tower(MACIA, copper, '#3f7c80', (w, units) => { const most = Math.max(...units.map(u => u.h)); for (const u of units) if (u.h > most * .8) for (const k of [.36, .7, .97]) for (const [a, b, c, d] of u.walls) { const F = front(a, b, c, d); if (F.w > 1) w.put(F, [box(F.w, 1.8, .24, 0, u.base - w.base + u.h * k - .5, .06, '#5f9ea0')]); } });
export const winterthur = tower(MACIA, rings, '#c9c6bd');

// ---- Plaça de la Universitat
export const carbonell = house(UNI, P.sand, { extra: (w, fs, top) => { if (!fs.length) return; const [F, up] = chief(w, fs); w.put(F, balusters(-F.w / 2, F.w / 2, up + top + .1, -.25, '#dfd0ae', 1.1, .6)); } });
export const casademunt = house(UNI, { ...P.brick, shutter: '#6d4032' });
export const aribau = house(UNI, { ...P.ivory, shutter: '#7d837d' }, { extra: marquee('ARIBAU MULTICINES  5 SALES', '#1c1b1a', '#f4f1e8', 16, 1.3) });
export const uniGrey = house(UNI, P.grey), uniCream = house(UNI, { ...P.cream, shutter: '#5d6b52' }), uniOchre = house(UNI, P.ochre), uniRose = house(UNI, { ...P.rose, shutter: '#4f6a63' }), uniIvory = house(UNI, P.ivory);
/** The narrow house at the point between Ronda de la Universitat and Carrer dels Tallers. */
export const uniPoint = house(UNI, { ...P.cream, first: 'round', last: 'round', hood: true }, { extra: (w, fs, top) => { if (!fs.length) return; const [F, up] = chief(w, fs); lantern(w, F.x - off(F)[0] * 2, F.z - off(F)[1] * 2, up + top - .3, 1.5, '#e6dcc4'); } });

// ---- Plaça d'Urquinaona
export const h10 = house(URQUI, { ...P.cream, shutter: '#6b7f86', hood: true });
export const rodo = house(URQUI, { ...P.ivory, shutter: '#5d7a62', first: 'round', last: 'low' });
export const masana = house(URQUI, P.tan, { style: (c, n) => ({ ...modern({ ...c, bay: 3.1, h: 1.7, frame: '#3a2c1e' }, n), brick: true }), plainTop: true, extra: (w, fs, top) => { if (!fs.length) return; const [F, up] = chief(w, fs), [nx, nz] = off(F); w.put({ x: F.x - nx * 5, z: F.z - nz * 5, yaw: F.yaw }, [box(9, 4, 7, 0, up + top + 2, 0, '#b98d55'), box(6, 2.6, 5, 0, up + top + 5.3, 0, '#b98d55'), box(6.4, .3, 5.4, 0, up + top + 6.75, 0, '#d8bd8e')]); } });
export const borras = house(URQUI, { ...P.rose, shutter: '#5c8078', hood: true }, { extra: marquee('Teatre Borràs', '#17202b', '#f4f4f4', 9, 1.7) });
export const esteve = house(URQUI, { ...P.brick, wall: '#c0765a', first: 'round', shutter: '#59705c', hood: true }, { extra: (w, fs, top) => { for (const f of fs) { const F = front(...f.slice(0, 4)), up = H(F.x, F.z) - w.base, Q = []; for (let x = -F.w / 2 + 1; x < F.w / 2; x += 2.9) Q.push(box(1.1, .7, .3, x, up + top + .25, -.1, '#e0ceb0'), ball(.3, x, up + top + .8, -.1, '#e0ceb0', 1, 1.2, 1, 7)); w.put(F, Q); } } });
export const urquiGrey = house(URQUI, P.grey), urquiCream = house(URQUI, { ...P.cream, shutter: '#6d5a44' }), urquiOchre = house(URQUI, P.ochre), urquiSand = house(URQUI, P.sand);

// ---- Plaça de Francesc Macià: the long curved houses of the 1940s, with mansards, domes and little temples
const FERRER = { ...P.ivory, shutter: '#8a8a7c', hood: true, open: false };
const slate = once(() => { const s = new Sheet(3.2, 3.2, 90); s.r(0, 0, 3.2, 3.2, '#59606b').r(0, 0, 3.2, .3, '#e8e0cc').fill(.95, .55, 1.3, 2.05, 'round', '#e8e0cc').win(1.15, .65, .9, 1.7, { top: 'round', edge: null, cols: 2, rows: 3, bar: '#e8e0cc' }).r(0, 3.05, 3.2, .15, '#cfc6b0').home(1.23, .65, .82, 1.6); return s; });
/** A sloping attic of slate with dormers over every front. */
function mansard(w, fs, top) { for (const [a, b, c, d] of fs) { const F = front(a, b, c, d), up = H(F.x, F.z) - w.base + top, [nx, nz] = off(F), n = Math.max(1, Math.round(F.w / 3.2)); w.hang(F, slate(), -F.w / 2, F.w / 2, up, up + 3.2, -1, [0, 0, n, 1]); w.put(F, [box(F.w, .25, 2.2, 0, up + 3.25, -2, '#59606b'), ...balusters(-F.w / 2, F.w / 2, up - .1, -.2, '#e8e0cc', 1, .55)]); } }
const attic = crown => (w, fs, top) => { mansard(w, fs, top); if (!fs.length || !crown) return; const [F, up] = chief(w, fs), [nx, nz] = off(F), x = F.x - nx * 3, z = F.z - nz * 3; if (crown === 'dome') dome(w, x, z, up + top + 1, 3.2, '#4d5460'); else lantern(w, x, z, up + top + 2.4, 1.9, '#e8e0cc'); };
export const ferrerA = house(MACIA, FERRER, { extra: attic('dome') }), ferrerB = house(MACIA, FERRER, { extra: attic('temple') }), ferrerC = house(MACIA, FERRER, { extra: attic() });
export const maciaCream = house(MACIA, P.sand, { style: (c, n) => modern({ ...c, bay: 3.2, h: 1.8, trim: '#dfd0ae', frame: '#3a3a36' }, n), plainTop: true });
