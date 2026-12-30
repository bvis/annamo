import { block, Sheet, GLASS, box, rod, flat, front, sides, entrance, nameboard, hash } from './kit.js';
import { ball, drum, cap, spire } from '../../../../src/landmarks/kit.js';
import { columns, balusters, outward } from '../../../../src/landmarks/shapes.js';
/* Notable buildings, group d. By the number of the house on the map. Heights are in metres over the pavement; x east, z south. */
const once = make => { let s; return () => s ??= make(); };
/** Every showing wall whose outward face looks towards (dx,dz): the front, its foot `lo` and height over the base. */
function* facing(w, units, dx, dz, least = .5) {
  const l = Math.hypot(dx, dz);
  for (const u of units) for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (F.w > .05 && (Math.sin(F.yaw) * dx + Math.cos(F.yaw) * dz) / l > least) yield { F, lo, up: u.base - w.base, u }; }
}
const bays = (F, W) => F.w < W * .5 ? F.w / W : Math.round(F.w / W);
const highest = (units, x, z) => units.reduce((a, u) => Math.hypot(u.x - x, u.z - z) < Math.hypot(a.x - x, a.z - z) ? u : a);

/* Teatre Principal (F. D. Molina, 1848): a bowed front of cream stone on the Rambla, arches below, pedimented windows, busts in round medallions, a balustrade and an attic. */
const theatreBay = once(() => {
  const s = new Sheet(3.6, 14.2, 72).stone('#d3c2a0', 1.2, .45, 'rgba(90,65,35,.22)');
  s.win(.6, .15, 2.4, 3.9, { top: 'round', edge: '#e3d5b6', rim: .24, cols: 3, rows: 4, bar: '#4a1f1c', sill: 0 });
  s.band(4.6, .4, '#e6d9bc');
  s.win(1.05, 5.6, 1.5, 2.9, { edge: '#e6d9bc', rim: .18, cols: 2, rows: 4, bar: '#4a3b2e' }).shape([[.8, 8.85], [2.8, 8.85], [1.8, 9.45]], '#e6d9bc');
  s.disc(0, 10, .55, '#e6d9bc').disc(0, 10, .4, '#a0684a').disc(0, 10.08, .16, '#c38d68').disc(3.6, 10, .55, '#e6d9bc').disc(3.6, 10, .4, '#a0684a').disc(3.6, 10.08, .16, '#c38d68');
  s.band(10.8, .25, '#e6d9bc').win(1.15, 11.3, 1.3, 1.6, { edge: '#e6d9bc', rim: .12, cols: 2, rows: 2 });
  s.r(0, 0, 3.6, .3, '#9a8a70').band(13.5, .5, '#e9ddc2', .45).r(0, 14, 3.6, .2, '#cbb996');
  return s;
});
function theatre(w, units) {
  const own = u => u.x - u.z, plain = { skin: 'flat', color: '#c9b38c', trim: '#dccaa4', shutters: '#6b5540' };
  block(w, units, { wall: plain, ground: { skin: 'flat', color: '#b9a583', open: 'shop' }, crown: { type: 'parapet' } });
  const walls = [...facing(w, units, 1, -1, .35)].filter(q => own(q.F) > 795 && q.lo < .3), H = 14.2;
  for (const { F, up } of walls) {
    w.hang(F, theatreBay(), -F.w / 2, F.w / 2, up, up + H, .12, [0, 0, bays(F, 3.6), 1]);
    w.put(F, [box(F.w + .3, .3, .8, 0, H - .4, .3, '#e9ddc2'), box(F.w + .1, .22, .45, 0, 4.55, .2, '#e6d9bc'), ...(F.w > 1 ? balusters(-F.w / 2, F.w / 2, H, .1, '#e3d5b6', 1, .5) : [])], up);
  }
  if (!walls.length) return;
  const run = walls.reduce((a, q) => a + q.F.w, 0); let t = 0, mid = walls[0]; for (const q of walls) { t += q.F.w; if (t >= run / 2) { mid = q; break; } }
  const { F, up } = mid;
  // the attic over the middle, with its lyre-bearing figure
  w.put(F, [box(7, 2, .6, 0, H + 1, .15, '#dccaa4'), box(7.4, .25, .8, 0, H + 2.1, .15, '#e9ddc2'), box(1, .5, .7, 0, H + 2.45, .15, '#dccaa4'), drum(.42, .22, 1.5, 0, H + 2.7, .15, '#b9a890', 8), ball(.24, 0, H + 4.42, .15, '#b9a890'), rod([.2, H + 3.6, .15], [.7, H + 4.3, .3], .07, '#b9a890', .07, 5)], up);
  for (const s of [-2.8, 2.8]) w.put(F, [drum(.28, .2, .9, s, H + 2.2, .15, '#b9a890', 8), ball(.2, s, H + 3.3, .15, '#b9a890')], up);
  w.hang(F, nameboard('TEATRE PRINCIPAL', 7, { bg: '#dccaa4', ink: '#5a2f1d', h: .9 }), -3.5, 3.5, up + H + .55, up + H + 1.45, .47);
}

/* Palau Desvalls, in the Laberint d'Horta: cream render worn down to the brick, Moorish arches, a portal on four white columns under a green iron balcony, a clock gable and a round battlemented turret. */
const moorish = once(() => {
  const s = new Sheet(4.2, 7.2, 72).r(0, 0, 4.2, 7.2, '#ddcfae');
  for (let i = 0; i < 9; i++) s.disc(hash(i, 3) * 4.2, hash(i, 4) * 7.2, .12 + hash(i, 5) * .4, i % 3 ? 'rgba(170,110,70,.35)' : 'rgba(120,105,80,.25)');
  s.win(1.45, .9, 1.3, 2.4, { top: 'ogive', edge: '#b98a63', rim: .18, cols: 2, rows: 3 });
  for (const x of [1.35, 2.2]) s.win(x, 4.2, .65, 1.9, { top: 'round', edge: '#e9ddc0', rim: .1, cols: 1, rows: 3, sill: 0 });
  s.r(1.2, 4.05, 1.9, .18, '#e9ddc0').stains(12, .1); s.tall = true; return s;
});
const horseshoe = (s, x, y, w, h, c) => s.r(x, y, w, h - w * .55, c).disc(x + w / 2, y + h - w * .55, w * .56, c);
const portal = once(() => {
  const s = new Sheet(10, 14, 56).r(0, 0, 10, 14, '#e4d7b8');
  horseshoe(s, 3.55, 0, 2.9, 5.6, '#b07a52'); horseshoe(s, 3.85, 0, 2.3, 5.25, '#3d4a40');
  s.r(4.96, 0, .08, 5.2, '#232b25');
  s.win(4.05, 8.2, 1.9, 3.1, { top: 'ogive', edge: '#c9a27a', rim: .25, cols: 3, rows: 3 });
  s.disc(5, 12.4, .55, '#a9825c').disc(5, 12.4, .3, '#cdb58c');
  for (const x of [1.2, 8]) { s.win(x, 8, .35, 1.9, { top: 'round', edge: '#e9ddc0', rim: .1, bar: null, sill: 0 }).win(x + .5, 8, .35, 1.9, { top: 'round', edge: '#e9ddc0', rim: .1, bar: null, sill: 0 }); s.win(x + .1, 4.2, .7, 1.8, { top: 'round', edge: '#c9a27a', rim: .15, cols: 1 }); s.disc(x + .45, 12, .34, '#b98a63').disc(x + .45, 12, .2, '#2a221b'); }
  s.stains(16, .09); return s;
});
const merlons = (w, F, y, up, c = '#d9c8a2') => { for (let x = -F.w / 2 + .5; x < F.w / 2 - .3; x += 1) w.put(F, [box(.5, .5, .3, x, y + .25, -.05, c), box(.24, .3, .3, x, y + .65, -.05, c)], up); };
function temple(w, u) { // the little round temples of the gardens
  const up = u.base - w.base, F = { x: u.x, z: u.z, yaw: 0 }, c = '#e6ddc6';
  w.put(F, [drum(3, 3, .5, 0, 0, 0, '#c6baa0', 12), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return drum(.19, .16, 2.9, Math.cos(a) * 2.4, .5, Math.sin(a) * 2.4, c, 7); }), drum(2.85, 2.85, .45, 0, 3.4, 0, c, 16), cap(2.6, 1.3, 0, 3.85, 0, '#cdbf9f', 12), ball(.22, 0, 5.3, 0, c)], up);
}
function desvalls(w, units) {
  const near = units.filter(u => u.x > -1240), far = units.filter(u => u.x <= -1240);
  for (const u of far) { if (u.area < 60 && u.ring.length > 8) temple(w, u); else block(w, [u], { wall: { skin: 'flat', color: '#d8c8a4', window: 'arch', w: 2.6, h: 2.8 }, ground: null, roof: { type: 'tile' } }); }
  for (const u of near) {
    const up = u.base - w.base, main = u.h > 12, H = u.h;
    for (const [x0, z0, x1, z1, lo] of u.walls) {
      const F = front(x0, z0, x1, z1); if (F.w < .05 || H - lo < .2) continue;
      w.hang(F, moorish(), -F.w / 2, F.w / 2, (lo < .3 ? -4 : lo) + up, H + up, 0, [0, (lo < .3 ? -4 : lo) / 7.2, bays(F, 4.2), H / 7.2]);
      w.put(F, [box(F.w + .2, .25, .4, 0, H - .1, .05, '#d9c8a2')], up); if (F.w > 1.5) merlons(w, F, H, up);
    }
    w.cap(u.ring, H + up - .05, '#b4815f', u.holes);
  }
  const main = near.find(u => u.h > 12 && u.h < 16); if (!main) return;
  // the front stands as a porch across the bowed wall of the court
  const F = front(-1177, -6352.8, -1186.6, -6356.7), up = main.base - w.base, H = main.h, W = 9.6, white = '#f1ecdf', green = '#4f8272';
  w.put(F, [box(W, H + 3, 1.6, 0, H / 2 - 1.5, -.82, '#ddcfae')], up); merlons(w, F, H, up);
  w.hang(F, portal(), -W / 2, W / 2, up, up + H, .02);
  const cols = [-2.3, -1.65, 1.65, 2.3].flatMap(x => columns(1, x, x, .9, 4.9, .2, .75, white));
  w.put(F, [...cols, box(5.8, .9, 1.5, 0, .45, .7, '#b9ab90'), box(3.6, .5, 1, 0, .25, 1.8, '#b9ab90'), box(5.6, .55, 1.5, 0, 6.1, .65, '#d9ccab'), box(5.8, .18, 1.7, 0, 6.5, .7, green), box(5.8, .12, .12, 0, 7.55, 1.5, green)], up);
  for (let x = -2.8; x <= 2.81; x += .4) w.put(F, [box(.07, 1, .07, x, 7, 1.5, green)], up);
  // the clock gable and the turret behind it
  w.put(F, [box(5, 1.2, .7, 0, H + .6, -.2, '#e0d2b0'), cap(2.1, 1.5, 0, H + 1.15, -.2, '#e0d2b0', 14)], up);
  const face = new Sheet(1.6, 1.6, 60).r(0, 0, 1.6, 1.6, '#e0d2b0').disc(.8, .8, .78, '#8a6a48').disc(.8, .8, .64, '#f4f0e4').line([[.8, .8], [.8, 1.3]], .07, '#222').line([[.8, .8], [1.12, .8]], .07, '#222');
  const tx = 1.6, tz = -3.2; w.put(F, [drum(1.6, 1.6, 3.6, tx, H, tz, '#dccda9', 12), drum(1.85, 1.85, .4, tx, H + 3.6, tz, '#c9a67e', 12), ...Array.from({ length: 10 }, (_, i) => box(.45, .7, .45, tx + Math.cos(i * .628) * 1.6, H + 4.3, tz + Math.sin(i * .628) * 1.6, '#dccda9'))], up);
  w.put(F, [box(1.7, 1.7, 2.2, 0, H + 1.15, -.9, '#e0d2b0'), rod([0, H + 2.6, -.2], [0, H + 6, -.2], .04, '#3a3a36', .02, 4)], up);
  w.hang(F, face, -.8, .8, up + H + .55, up + H + 2.15, .24);
}

/* Edificis Trade (Coderch, 1968): four waving towers, a skin of dark glass cut into narrow upright strips. */
const tradeSkin = once(() => { const s = new Sheet(1.8, 3.3, 72).r(0, 0, 1.8, 3.3, '#1d2c40').r(0, 0, 1.8, .7, '#152030'); for (const x of [0, .9]) s.r(x, 0, .09, 3.3, '#aab3bc'); s.r(0, .7, 1.8, .06, '#8b96a2').r(0, 0, 1.8, .06, '#8b96a2'); s.tall = true; return s; });
function trade(w, units) {
  for (const u of units) {
    const up = u.base - w.base, H = u.h;
    for (const [x0, z0, x1, z1, lo] of u.walls) {
      const F = front(x0, z0, x1, z1); if (F.w < .05 || H - lo < .2) continue; const y0 = Math.max(lo, lo < .3 ? 1.1 : lo), n = Math.max(1, Math.round(F.w / .9)) / 2;
      w.hang(F, tradeSkin(), -F.w / 2, F.w / 2, y0 + up, H + up, 0, [0, y0 / 3.3, n, H / 3.3]);
      if (lo < .3) w.put(F, [box(F.w + .05, 5.1, .2, 0, -1.45, -.1, '#8c877d')], up);
      w.put(F, [box(F.w + .08, .35, .2, 0, H, 0, '#59616b')], up);
    }
    w.cap(u.ring, H + up - .03, '#74777a', u.holes);
  }
}

/* Edifici Mas de Miquel (Sugrañes, 1929): monumental Beaux-Arts stone, stacked balconies, and twin domes where it turns the corner. */
function mas(w, units) {
  const stone = { skin: 'stone', color: '#cdbb98', trim: '#e2d3b2' };
  block(w, units, { wall: { ...stone, w: 2.9, h: 3.1, balcony: true, shutters: '#6d7560', pier: [.22, '#dcccaa'] }, ground: { ...stone, color: '#b9a889', open: 'arch', h: 5.2 }, crown: { type: 'cornice', color: '#e2d3b2' } });
  for (const [x, z] of [[-682.2, -1461.2], [-684.4, -1450.6]]) {
    const u = highest(units, x, z), up = u.base - w.base, H = 35.9, F = { x, z, yaw: 0 }, c = '#dccbaa', slate = '#6f7c80';
    w.put(F, [drum(2.9, 2.9, 3.4, 0, H - 2.6, 0, c, 14), drum(3.3, 3.3, .45, 0, H + .8, 0, '#e8dabb', 14), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return drum(.2, .17, 2.6, Math.cos(a) * 2.35, H + 1.25, Math.sin(a) * 2.35, '#e8dabb', 6); }),
      drum(1.9, 1.9, 2.6, 0, H + 1.25, 0, '#4d5258', 8), drum(2.75, 2.75, .4, 0, H + 3.85, 0, '#e8dabb', 14), cap(2.65, 3.3, 0, H + 4.25, 0, slate, 14), drum(.55, .5, 1.1, 0, H + 7.4, 0, c, 8), cap(.65, .7, 0, H + 8.5, 0, slate, 8), spire(.16, 1.6, 0, H + 9.1, 0, '#b59a55', 5)], up);
  }
}

/* Casa Olano, Passeig de Gràcia 60: a symmetrical academic front of pale stone, Elcano in his niche, columned bays either side, green shutters. */
const olanoFront = once(() => {
  const W = 22, H = 20.6, s = new Sheet(W, H, 56).stone('#d9ceb6', 1.5, .5, 'rgba(90,70,45,.2)', 0, 0, W, H, .05);
  const xs = [0, 1, 2, 3, 4, 5].map(i => 1.9 + i * 3.64);
  for (const x of xs) s.win(x - .75, .2, 1.5, 4, { top: 'round', edge: '#c9bda3', rim: .25, cols: 2, rows: 4, bar: '#2f3a34', sill: 0 });
  s.band(5, .45, '#e8dfca', .5);
  const floors = [5.6, 9.6, 13.4, 17];
  floors.forEach((y, f) => {
    const h = f === 0 ? 3 : f === 3 ? 1.9 : 2.6;
    xs.forEach((x, i) => {
      if (f === 0 && (i === 2 || i === 3)) return;
      s.r(x - .98, y, .28, h + .35, '#e9e0cc').r(x + .7, y, .28, h + .35, '#e9e0cc').r(x - 1, y + h + .35, 2, .28, '#e9e0cc');
      s.win(x - .55, y, 1.1, h, { edge: '#ece4d2', rim: .12, cols: 2, rows: 1, bar: '#8d8a72' });
      s.r(x - .7, y, .2, h, '#687b69').r(x + .5, y, .2, h, '#687b69');
      if (f < 3) { s.r(x - .9, y + .8, 1.8, .14, '#efe8d8').r(x - .9, y - .05, 1.8, .14, '#efe8d8'); for (let k = 0; k < 8; k++) s.r(x - .82 + k * .22, y, .09, .85, '#ece4d2'); }
    });
    s.band(y - .3, .28, '#e8dfca', .4);
  });
  for (let i = 0; i < 6; i++) s.r(9.5 + .02 * i, 5.6 + i * .6, 3, .04, 'rgba(120,95,65,.35)');
  s.r(10, 6.6, 2, 1.9, '#a2937a').disc(11, 8.5, 1, '#a2937a').r(10.3, 5.5, 1.4, 1.05, '#e9e0cc').text('ELCANO', 11, 6.35, .24, '#4a4034');
  s.band(19.8, .5, '#ece4d2', .5).r(0, 0, W, .35, '#958a76');
  return s;
});
function olano(w, units) {
  const stone = { skin: 'stone', color: '#d3c7ae', trim: '#e6dcc6' };
  block(w, units, { wall: { ...stone, shutters: '#687b69', w: 3 }, ground: { ...stone, color: '#c4b79d', open: 'window' }, crown: { type: 'parapet', color: '#d8cdb5' } });
  const x0 = 298.3, z0 = -1203, x1 = 314, z1 = -1187, walls = [...facing(w, units, -1, 1, .8)].filter(q => q.lo < .3 && Math.abs((q.F.x - x0) * .71 - (q.F.z - z0) * .71) < 5);
  if (!walls.length) return;
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
  const along = F => (F.x - x0) * ux + (F.z - z0) * uz, lo = Math.min(...walls.map(q => along(q.F) - q.F.w / 2)), hi = Math.max(...walls.map(q => along(q.F) + q.F.w / 2)), H = 20.6;
  for (const { F, up } of walls) {
    const c = Math.cos(F.yaw), s = -Math.sin(F.yaw), at = u => ((F.x + u * c - x0) * ux + (F.z + u * s - z0) * uz - lo) / (hi - lo);
    w.hang(F, olanoFront(), -F.w / 2, F.w / 2, up, up + H, .14, [at(-F.w / 2), 0, at(F.w / 2), 1]);
    w.put(F, [box(F.w + .2, .35, .9, 0, H - .55, .35, '#ece4d2'), box(F.w + .1, .25, .7, 0, 5, .3, '#e8dfca'), ...(F.w > 1 ? balusters(-F.w / 2, F.w / 2, H, .05, '#e6dcc6', 1.1, .5) : [])], up);
  }
  const { F, up } = walls.reduce((a, q) => q.F.w > a.F.w ? q : a), mid = (lo + hi) / 2 - along(F), sign = Math.sign(Math.cos(F.yaw) * ux - Math.sin(F.yaw) * uz), m = mid * sign, span = hi - lo, stoneC = '#e2d9c4';
  // Elcano
  w.put(F, [box(1.3, .5, .7, m, 6.55, .4, stoneC), drum(.42, .26, 1, m, 6.8, .42, '#bdb6a6', 8), drum(.3, .36, .6, m, 7.8, .42, '#bdb6a6', 8), ball(.22, m, 8.65, .45, '#bdb6a6')], up);
  for (const k of [-1, 1]) { // the columned bays
    const x = m + k * span * .25;
    w.put(F, [drum(.6, 1.7, 1.1, x, 4.2, .1, '#d3c7ae', 8), box(3.4, .35, 1.3, x, 5.45, .55, stoneC), box(3.2, 3.2, .12, x, 7.3, .2, '#3a4a50'), ...columns(3, x - 1.35, x + 1.35, 5.6, 3.4, .17, 1.05, stoneC), box(3.4, .6, 1.3, x, 9.3, .55, stoneC), ...balusters(x - 1.6, x + 1.6, 9.6, 1.05, stoneC, .8, .35)], up);
  }
}

/* Arxiu de la Corona d'Aragó (1993): a closed box of grey metal in long courses, rows of small portholes. */
const archive = once(() => {
  const s = new Sheet(13, 14.2, 56).r(0, 0, 13, 14.2, '#8e9398');
  for (let y = 0, j = 0; y < 14.2; y += .9, j++) s.r(0, y, 13, .9, `rgba(${j % 3 ? '255,255,255' : '0,0,0'},.05)`).r(0, y, 13, .05, '#5f6469');
  s.r(0, 0, .05, 14.2, '#666b70');
  for (const y of [5.4, 10.4]) for (let i = 0; i < 8; i++) s.disc(1.6 + i * 1.3, y, .3, '#c3c8cc').disc(1.6 + i * 1.3, y, .23, GLASS);
  return s;
});
function arxiu(w, units) {
  for (const u of units) {
    const up = u.base - w.base, H = u.h;
    for (const [x0, z0, x1, z1, lo] of u.walls) {
      const F = front(x0, z0, x1, z1); if (F.w < .05 || H - lo < .2) continue; const n = F.w < 8 ? F.w / 13 * .1 : Math.max(1, Math.round(F.w / 13)), a = F.w < 8 ? .01 : 0;
      w.hang(F, archive(), -F.w / 2, F.w / 2, (lo < .3 ? -4 : lo) + up, H + up, 0, [a, (lo < .3 ? -4 : lo) / 14.2, a + n, H / 14.2]);
      w.put(F, [box(F.w + .15, .22, .3, 0, H, 0, '#5d6267')], up);
    }
    w.cap(u.ring, H + up - .05, '#9a9c9c', u.holes);
  }
  const big = units.reduce((a, u) => u.area > a.area ? u : a), door = entrance(w, [big.ring], { x: 2106, z: -1405, width: 5, height: 3.4, frame: '#3f4448' });
  if (door) w.hang(door.F, nameboard("ARXIU DE LA CORONA D'ARAGÓ", 11, { bg: '#8e9398', ink: '#f2f2ee', h: .9 }), door.u - Math.min(5.5, door.F.w / 2), door.u + Math.min(5.5, door.F.w / 2), 3.6, 4.5, .2);
}

/* Biblioteca Jaume Fuster (Llinàs, 2005): a low glass front with orange boards under a sharp zinc canopy, pale render above, tall slim glazing and sloping zinc roofs. */
const lowSkin = once(() => { const s = new Sheet(9, 4.6, 64).r(0, 0, 9, 4.6, '#d5b27c').r(0, .7, 5.6, 3, GLASS).r(5.6, 0, 3.4, 3.7, '#c4672f'); for (let x = 0; x < 5.6; x += .62) s.r(x, .7, .08, 3, '#c9ced0'); for (let x = 5.6; x < 9; x += .3) s.r(x, 0, .03, 3.7, 'rgba(70,30,8,.45)'); return s.r(0, 0, 5.6, .7, '#9a9a96'); });
const render = once(() => new Sheet(6, 6, 24).r(0, 0, 6, 6, '#d8c9ab').r(0, 4.6, 6, 1.4, 'rgba(120,112,98,.3)').stains(14, .12));
const slim = once(() => { const s = new Sheet(2.8, 3, 48).r(0, 0, 2.8, 3, GLASS); for (let x = 0; x < 2.8; x += .7) s.r(x, 0, .1, 3, '#cdd2d2'); return s.r(0, 0, 2.8, .12, '#70767a').r(0, 2.85, 2.8, .15, '#70767a'); });
function fuster(w, units) {
  const low = units.reduce((a, u) => u.area > a.area ? u : a), zinc = '#80878c';
  for (const u of units) {
    const up = u.base - w.base, tall = u.h > 9;
    if (u === low) {
      for (const [x0, z0, x1, z1, lo] of u.walls) {
        const F = front(x0, z0, x1, z1); if (F.w < .05) continue;
        w.hang(F, lowSkin(), -F.w / 2, F.w / 2, lo + up, 4.6 + up, 0, [0, 0, bays(F, 9), 1]); if (lo < .3) w.put(F, [box(F.w, 4, .2, 0, -2, -.1, '#8f8d86')], up);
        if (F.w > 4 && Math.cos(F.yaw) > .2) { const h = F.w / 2, P = (x, y, z) => [x, y, z]; w.put(F, [flat([P(-h, 3.9, 0), P(h, 3.9, 0), P(h, 4.25, 2.8), P(-h, 3.6, 2.2)], [0, -1, 0], '#a4513a'), flat([P(-h, 3.6, 2.2), P(h, 4.25, 2.8), P(h, 4.45, 2.8), P(-h, 3.8, 2.2)], [0, 0, 1], '#5d6468'), flat([P(-h, 3.8, 2.2), P(h, 4.45, 2.8), P(h, 4.7, 0), P(-h, 4.7, 0)], [0, 1, 0], zinc)], up); }
      }
      w.cap(u.ring, 4.6 + up - .03, zinc, u.holes); continue;
    }
    upper(w, u.ring, tall ? 9 : u.h, tall ? 3.2 : 1, up);
  }
  // the reading rooms rise out of the low roof
  const n = low.ring.length, cx = low.ring.reduce((a, p) => a + p[0], 0) / n, cz = low.ring.reduce((a, p) => a + p[1], 0) / n;
  upper(w, outward(low.ring.map(([x, z]) => [cx + (x - cx) * .68, cz + (z - cz) * .68])), 7.4, 2.4, low.base - w.base);
}
/** Pale walls, slim glazing above them and a zinc roof rising towards the north. */
function upper(w, ring, H, rise, up) {
  const zs = ring.map(p => p[1]), a = Math.min(...zs), b = Math.max(...zs), top = z => H + rise * (b - z) / Math.max(1, b - a);
  for (const F of sides(ring)) {
    const c = Math.cos(F.yaw), s = Math.sin(F.yaw), P = [-F.w / 2, F.w / 2].map(q => [F.x + q * c, F.z - q * s]), n = [s, 0, c];
    w.hang(F, render(), -F.w / 2, F.w / 2, 4.5 + up, H + up, 0, [0, 0, bays(F, 6), 1]);
    const [p, q] = P, hp = top(p[1]), hq = top(q[1]), m = Math.max(1, Math.round(F.w / 2.8));
    w.tri(slim(), [[p[0], H + up, p[1]], [q[0], H + up, q[1]], [q[0], hq + up, q[1]], [p[0], hp + up, p[1]]], [[0, 0], [m, 0], [m, Math.max(.02, (hq - H) / 3)], [0, Math.max(.02, (hp - H) / 3)]], n);
  }
  w.cap(ring, 0, '#80878c'); const roof = w.solid[w.solid.length - 1].attributes.position; // a flat cap, then tipped
  for (let i = 0; i < roof.count; i++) roof.setY(i, top(roof.getZ(i)) + up);
}

/* Media-TIC (Cloud 9, 2010): a cube hung from a pale green steel frame; triangular ETFE cushions on the south-east, upright ones on the south-west, glass behind the lattice elsewhere. */
const frameColor = '#b9cf8a', H = 32, floor = 4.6;
const lattice = (s, W, t = .16) => { for (let y = floor; y <= H + .1; y += (H - floor) / 6) s.r(0, y - .16, W, .32, frameColor); for (let x = -W; x < W * 2; x += W / 4) for (const k of [1, -1]) s.line([[x, floor], [x + k * (H - floor) * .58, H]], t, frameColor); return s; };
const glassFace = once(() => { const W = 22.5, s = new Sheet(W, H, 40).r(0, 0, W, H, '#1f3348'); for (let y = floor; y < H; y += 3.9) s.r(0, y, W, .5, '#4a5660'); lattice(s, W); s.r(0, floor - .3, W, .6, frameColor); return s; });
const cushions = once(() => {
  const W = 45, s = new Sheet(W, H, 32).r(0, 0, W, H, '#2a3a44'); lattice(s, W, .28);
  const a = 4.4, h = (H - floor) / 8;
  for (let j = 0; j < 8; j++) for (let i = -1; i < W / a * 2; i++) {
    const x = i * a / 2 + (j % 2) * a / 2, y = floor + j * h, up = (i + 2) % 2 === 0;
    if (hash(i, j, 9) < .1 || (j > 4 && i > 6 && i < 11)) continue;
    const T = up ? [[x, y], [x + a, y], [x + a / 2, y + h]] : [[x, y + h], [x + a, y + h], [x + a / 2, y]], cx = x + a / 2, cy = y + (up ? h / 3 : h * 2 / 3), pale = i > 11 || (j < 3 && i < 6);
    const at = k => T.map(([px, py]) => [cx + (px - cx) * k, cy + (py - cy) * k]);
    s.shape(at(.93), pale ? '#b9c79a' : '#cfd6d6').shape(at(.66), pale ? '#c9d5ac' : '#e4e8e8').shape(at(.32), pale ? '#d9e2c0' : '#f7f8f6');
  }
  for (let x = 0; x < W; x += 1) s.disc(x, floor, .12, frameColor);
  return s;
});
const lenses = once(() => { const W = 45, s = new Sheet(W, H, 32).r(0, 0, W, H, '#26384a'); lattice(s, W); for (let x = .4; x < W; x += 2.5) for (let y = floor; y < H - 1; y += (H - floor) / 3) { s.fill(x, y + .3, 1.9, (H - floor) / 3 - .6, 'flat', '#c6cfc6').r(x + .4, y + .3, 1.1, (H - floor) / 3 - .6, '#dfe5de').r(x + .8, y + .3, .3, (H - floor) / 3 - .6, '#f4f6f2'); } return s; });
const lobby = once(() => { const s = new Sheet(7.5, floor, 48).r(0, 0, 7.5, floor, '#16232f'); for (let x = 0; x < 7.5; x += 1.5) s.r(x, 0, .08, floor, '#55606a'); return s; });
const signTic = once(() => new Sheet(9, 1.2, 60).r(0, 0, 9, 1.2, '#1f3348').text('media-tic', 4.5, .6, .9, frameColor, '700 1px sans-serif', 8.4));
function mediaTic(w, units) {
  const C = [[2785.3, -2308], [2817, -2276.4], [2785.6, -2245], [2754, -2276.8]], up = units.reduce((a, u) => Math.min(a, u.base), Infinity) - w.base;
  const skins = [glassFace(), cushions(), lenses(), glassFace()]; // north-east, south-east, south-west, north-west
  C.forEach((a, i) => {
    const b = C[(i + 1) % 4], F = front(b[0], b[1], a[0], a[1]), cx = 2785.5, cz = -2276.5;
    if (Math.sin(F.yaw) * (F.x - cx) + Math.cos(F.yaw) * (F.z - cz) < 0) F.yaw += Math.PI;
    const h = F.w / 2, S = skins[i];
    w.hang(F, S, -h, h, up + floor, up + H, 0, [0, floor / H, bays(F, S.W), 1]);
    w.hang(F, lobby(), -h + 1.2, h - 1.2, up, up + floor, -1.2, [0, 0, 6, 1]);
    w.hang(F, lobby(), -h + 1.2, h - 1.2, up - 3, up, -1.2, [0, 0, 6, .01]);
    w.put(F, [box(F.w, .5, 1.5, 0, floor, -.7, frameColor), box(F.w + .2, .5, .5, 0, H, 0, frameColor)], up);
    for (let x = -h + .4; x < h; x += (F.w - .8) / 4) { w.put(F, [rod([x, -2, -.3], [x, floor, -.3], .2, frameColor, .2, 6)], up); if (x + (F.w - .8) / 4 < h) w.put(F, [rod([x, floor, -.3], [x + (F.w - .8) / 8, 0, -.3], .1, frameColor, .1, 5), rod([x + (F.w - .8) / 4, floor, -.3], [x + (F.w - .8) / 8, 0, -.3], .1, frameColor, .1, 5)], up); }
    w.put(F, [rod([h, floor, .15], [h, H, .15], .28, frameColor, .28, 6)], up);
    if (i === 1) w.hang(F, signTic(), -4.5, 4.5, up + 3.2, up + 4.4, .12);
  });
  w.cap(C, up + H - .05, '#8c9290');
}

export const BUILDINGS = {
  89734: { build: theatre },
  2305199: { build: desvalls },
  4997383: { build: trade },
  1912387: { build: mas },
  1238552: { build: olano },
  1375815: { build: arxiu },
  4381378: { build: fuster },
  8109195: { build: mediaTic },
};
