import { H as ground } from '../../../../src/shared/land.js';
import { Sheet, GLASS, THREE, box, tint, flat, hash, sides, walls, naves, nameboard, entrance } from '../../../../src/landmarks/market.js';
/* Markets, group d. By the number of the house on the map. */
const once = make => { let s; return () => s ??= make(); };
const foot = once(() => new Sheet(4, 4, 24).r(0, 0, 4, 4, '#77716a'));
/** Walls of every unit from the pavement to `top(u)`, and down into any slope. */
const shell = (w, units, sheet, top) => { for (const u of units) { walls(w, u.ring, sheet, 0, top(u)); walls(w, u.ring, foot(), -4, 0); for (const h of u.holes) walls(w, h, sheet, 0, top(u), true); } };
/** A band standing out from every wall, between y0 and y1. */
const fascia = (w, ring, y0, y1, color, out = .5) => { for (const F of sides(ring)) w.put(F, [box(F.w + out * 1.4, y1 - y0, out, 0, (y0 + y1) / 2, out / 2 - .1, color)]); };
const inRing = (ring, x, z) => ring.reduce((n, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) ? !n : n; }, false);
/** The wall nearest to (x,z) that is at least `min` long, and how far along it that is. */
const nearest = (units, x, z, min) => { let best = null; for (const u of units) for (const F of sides(u.ring)) { if (F.w < min) continue; const c = Math.cos(F.yaw), s = Math.sin(F.yaw), a = Math.max(-F.w / 2, Math.min(F.w / 2, (x - F.x) * c - (z - F.z) * s)), d = Math.hypot(F.x + a * c - x, F.z - a * s - z); if (!best || d < best.d) best = { d, F, u: a }; } return best; };
const sign = (w, F, at, y, text, width, o) => { const bw = Math.min(width, F.w - .3), a = Math.max(-F.w / 2 + bw / 2, Math.min(F.w / 2 - bw / 2, at)); w.hang(F, nameboard(text, +bw.toFixed(1), o), a - bw / 2, a + bw / 2, y, y + (o.h ?? 1), .5); };

/* Felip II (Anglada, Gelabert and Ribas, 1966): a low shell of pale stone slabs under a deep boarded-concrete fascia, grey shutters, and dark pyramid skylights. */
const slabs = once(() => { const s = new Sheet(5, 4.4, 70).r(0, 0, 5, 4.4, '#bdb6a5'); for (let x = 0, i = 0; x < 5; x += .5, i++) for (let y = 0, j = 0; y < 4.4; j++) { const h = .5 + hash(i, j, 2) * 1.3; s.r(x, y, .49, h - .02, `rgba(${hash(i, j) > .5 ? '255,250,235' : '75,65,50'},${hash(j, i) * .2})`).r(x, y, .5, .02, 'rgba(60,52,40,.4)'); y += h; } return s.r(0, 0, 5, .25, '#8b857a').stains(10, .08); });
const boarded = once(() => { const s = new Sheet(4, 1.3, 70).r(0, 0, 4, 1.3, '#6f685d'); for (let x = 0; x < 4; x += .16) s.r(x, 0, .16, 1.3, `rgba(${hash(x * 30, 1) > .5 ? '230,220,200' : '20,15,10'},.18)`).r(x, 0, .02, 1.3, 'rgba(20,15,10,.45)'); return s.r(0, 1.18, 4, .12, '#585148'); });
const shutter = once(() => { const s = new Sheet(3.4, 3.8, 60).r(0, 0, 3.4, 3.8, '#8f9294'); for (let y = 0; y < 3.8; y += .12) s.r(0, y, 3.4, .045, '#72767a'); return s.r(0, 0, .1, 3.8, '#55595c').r(3.3, 0, .1, 3.8, '#55595c'); });
function felip(w, units) {
  const H = 4.4, T = 5.7, main = units.reduce((a, u) => u.area > a.area ? u : a);
  shell(w, units, slabs(), () => H);
  for (const u of units) { w.cap(u.ring, T - .1, '#99968e', u.holes); walls(w, u.ring, boarded(), H, T); for (const F of sides(u.ring)) w.put(F, [box(F.w + .2, .14, .5, 0, T, 0, '#57514a'), box(F.w + .2, .12, .45, 0, H, .05, '#57514a')]); }
  const d = Math.SQRT1_2; // the plan lies at 45 degrees
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = i * 12, b = j * 12, x = 2027 + (a - b) * d, z = -4465 + (a + b) * d; if (![[4, 0], [-4, 0], [0, 4], [0, -4]].every(([p, q]) => inRing(main.ring, x + p, z + q))) continue;
    w.add(tint(new THREE.CylinderGeometry(.55, 3.4, 2.7, 4, 1, true).translate(x, T + 1.25, z), '#77787a'), tint(new THREE.CylinderGeometry(.4, .4, 1.3, 8).translate(x, T + 3.1, z), '#5c5e60'), tint(new THREE.CylinderGeometry(.65, .65, .18, 8).translate(x, T + 3.8, z), '#4a4c4e')); }
  const b = nearest(units, 2013.1, -4439, 8); if (!b) return; const { F } = b;
  for (const k of [-1, 0]) w.hang(F, shutter(), b.u + k * 3.5, b.u + k * 3.5 + 3.4, 0, 3.8, .12);
  sign(w, F, b.u, H + .25, 'MERCAT DE FELIP II', 11, { bg: '#6f685d', ink: '#f4f1e8', h: .95 });
}

/* Trinitat (1977): yellow-brown brick, shop windows under awnings, a strip of windows and a very deep dark brown fascia with white lettering. */
const trinBay = once(() => { const s = new Sheet(5, 5.6, 80).stone('#b4834f', .28, .09, 'rgba(235,215,180,.45)', 0, 0, 5, 5.6, .2);
  s.r(.55, .25, 3.9, 2.7, '#d8d4cc').win(.75, .45, 1.65, 2.2, { edge: null, cols: 2, rows: 1, bar: '#e8e6e0' }).win(2.6, .45, 1.65, 2.2, { edge: null, cols: 2, rows: 1, bar: '#e8e6e0' }).r(.4, 2.75, 4.2, .5, '#e9e4da').r(.4, 2.68, 4.2, .09, 'rgba(30,18,8,.4)');
  s.win(.35, 4.05, 4.3, 1.1, { edge: '#6c4a33', rim: .1, cols: 5, rows: 1, bar: '#3a3330', sill: 0 }); return s.r(0, 0, 5, .2, '#6d5a48').r(0, 5.4, 5, .2, 'rgba(30,15,8,.4)'); });
function trinitat(w, units) {
  const H = 5.6, T = 8.1, main = units.filter(u => u.area > 100), rest = units.filter(u => u.area <= 100);
  shell(w, main, trinBay(), () => H);
  for (const u of main) { w.cap(u.ring, T - .35, '#a9a59c', u.holes); fascia(w, u.ring, H, T, '#55382b', .55); }
  shell(w, rest, trinBay(), () => 4.6); for (const u of rest) w.cap(u.ring, 4.55, '#a9a59c');
  const b = nearest(main, 1909.7, -7372.4, 20); if (!b) return; const { F } = b;
  sign(w, F, b.u + 10, H + .65, 'Mercat de la Trinitat', 13, { bg: '#55382b', ink: '#f6f3ee', h: 1.3 }); sign(w, F, b.u - 13, H + .7, 'consum', 6, { bg: '#55382b', ink: '#ef6a1f', h: 1.3 });
  for (let a = -F.w / 2 + 3; a < F.w / 2 - 2; a += 4.5) w.put(F, [box(.08, .08, 1.1, a, T + .25, .5, '#33312f'), box(.4, .14, .3, a, T + .22, 1.1, '#d8d8d4')]);
  const o = nearest(main, 1925, -7336, 8); if (o) entrance(w, main.map(u => u.ring), { x: o.F.x, z: o.F.z, width: 6, height: 3.4, text: 'MERCAT DE LA TRINITAT', canopy: { color: '#55382b' }, board: { bg: '#55382b', ink: '#f6f3ee' } });
}

/* Lesseps (1974): the market fills the foot of a block of flats; grey walls, glass doors with the red band of the city's markets, pierced metal over them. */
const lessFoot = once(() => { const s = new Sheet(4.4, 5, 80).r(0, 0, 4.4, 5, '#77746f').r(.5, 0, 3.4, 3.1, '#c9c9c6').r(.6, 0, 3.2, 3, GLASS); for (let i = 0; i <= 3; i++) s.r(.58 + i * 1.06, 0, .07, 3, '#d5d5d2'); s.r(.6, 1.15, 3.2, .38, '#d8452f').r(.5, 3.25, 3.4, 1.2, '#2b2d2f'); for (let y = 3.3; y < 4.4; y += .1) for (let x = .55; x < 3.85; x += .1) s.r(x, y, .04, .04, '#8b9093'); return s.r(0, 4.65, 4.4, .35, '#a8a49c').stains(8, .08); });
const flats = once(() => { const s = new Sheet(4, 3.1, 70).stone('#a8623f', .28, .09, 'rgba(240,220,195,.3)', 0, 0, 4, 3.1, .14); s.win(.55, .15, 1.6, 2.35, { edge: '#d9d5cb', rim: .08, cols: 2, rows: 1, bar: '#e6e3da', sill: 0 }).r(.55, 2.1, 1.6, .4, '#7d8b70').win(2.7, 1, .85, 1.5, { edge: '#d9d5cb', rim: .08, cols: 2, rows: 1, bar: '#e6e3da' }).r(.3, 0, 2.1, .18, '#cfcabd'); for (let x = .35; x < 2.4; x += .16) s.r(x, .18, .03, .85, '#33312f'); s.r(.3, 1.02, 2.1, .07, '#33312f').r(0, 2.92, 4, .18, '#cfcabd'); s.tall = true; return s; });
function lesseps(w, units) {
  const H = 5, down = F => Math.min(0, Math.max(-3.5, ground(F.x + Math.sin(F.yaw) * 1.5, F.z + Math.cos(F.yaw) * 1.5) - w.base)); // the street falls away below the block
  for (const u of units) { const floors = Math.max(0, Math.round((u.h - H) / 3.1)), top = H + floors * 3.1;
    for (const F of sides(u.ring)) { const g = down(F), sheet = lessFoot(), n = F.w < sheet.W * .5 ? F.w / sheet.W : Math.round(F.w / sheet.W);
      w.hang(F, sheet, -F.w / 2, F.w / 2, g, g + H, 0, [0, 0, n, 1]); w.hang(F, foot(), -F.w / 2, F.w / 2, -4, g, 0); if (g < -.05) w.hang(F, foot(), -F.w / 2, F.w / 2, g + H, H, 0); }
    if (u.area > 500 || u.h > 15) walls(w, u.ring, flats(), H, top); else walls(w, u.ring, foot(), H, top);
    w.cap(u.ring, top - .05, '#a9755c', u.holes); for (const F of sides(u.ring)) w.put(F, [box(F.w + .2, .7, .22, 0, top + .3, -.05, '#c9c3b5'), box(F.w + .2, .3, .4, 0, H, .08, '#a8a49c')]); }
  const b = nearest(units, -753.6, -2997.4, 10); if (!b) return; const { F } = b, g = down(F);
  w.put(F, [box(Math.min(F.w, 14), .2, 1.6, 0, g + 4.55, .8, '#c8402c')]);
  sign(w, F, 0, g + 4.66, 'MERCAT DE LESSEPS', 11, { bg: '#f2efe8', ink: '#c23a27', h: .95 });
}

/* Carmel (1969): a low plinth of shops with a taller hall on it. No photograph of the outside was to be had: concrete frame, brick infill, north lights and sun panels. */
const carmelBay = once(() => { const s = new Sheet(5, 4.6, 70).stone('#ad6a48', .28, .09, 'rgba(230,205,175,.3)', 0, 0, 5, 4.6, .14); s.win(.7, .3, 3.6, 2.5, { edge: '#c9c4b8', rim: .12, cols: 4, rows: 2, bar: '#4a5052', sill: 0 }).r(.55, 2.95, 3.9, .25, '#2f6f4e'); s.win(.5, 3.45, 4, .65, { edge: '#c9c4b8', rim: .08, cols: 6, rows: 1, sill: 0 }); return s.r(0, 0, .35, 4.6, '#bfbab0').r(0, 4.25, 5, .35, '#bfbab0').r(0, 0, 5, .2, '#8d877c').stains(10, .07); });
const carmelHall = once(() => { const s = new Sheet(5, 8, 60).r(0, 0, 5, 8, '#cbc6b9'); for (let y = .4; y < 8; y += .8) s.r(0, y, 5, .025, 'rgba(60,55,45,.25)'); s.win(.45, 5.2, 4.1, 1.8, { edge: '#8f8a80', rim: .1, cols: 5, rows: 2, bar: '#4a5052' }); return s.r(0, 0, .35, 8, '#aaa498').r(0, 7.6, 5, .4, '#9c968a').stains(12, .09); });
function carmel(w, units) {
  const hall = units.filter(u => u.h > 9), mid = units.filter(u => u.h > 6 && u.h <= 9), low = units.filter(u => u.h <= 6);
  shell(w, low, carmelBay(), () => 4.6); shell(w, mid, carmelHall(), () => 7.6); shell(w, hall, carmelHall(), () => 8);
  for (const u of low) { w.cap(u.ring, 4.55, '#b3afa5', u.holes); for (const F of sides(u.ring)) w.put(F, [box(F.w + .2, .8, .25, 0, 4.9, -.05, '#bfbab0')]);
    const dx = -.8114, dz = .5846, C = { yaw: Math.atan2(dx, dz) }; // rows of sun panels on the plinth
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = -433.8 + i * 9 * dx - j * 5 * dz, z = -4633.2 + i * 9 * dz + j * 5 * dx; if (![[5, 0], [-5, 0], [0, 5], [0, -5]].every(([p, q]) => inRing(u.ring, x + p, z + q) && !hall.concat(mid).some(h => inRing(h.ring, x + p, z + q)))) continue; w.put({ ...C, x, z }, [tint(new THREE.BoxGeometry(2.2, .08, 7).rotateZ(.25), '#2b3a55').translate(0, 4.95, 0)]); } }
  for (const u of mid) w.cap(u.ring, 7.55, '#b3afa5', u.holes);
  for (const u of hall) naves(w, u.ring, { type: 'saw', yaw: Math.atan2(-.5846, -.8114), P: 9, v0: -433.8 * Math.sin(Math.atan2(-.5846, -.8114)) - 4633.2 * Math.cos(Math.atan2(-.5846, -.8114)), eave: 8, rise: 1.8, color: '#a7a9a6', gable: '#cbc6b9', glaze: '#5f7884' });
  const b = nearest(units, -458.6, -4615.3, 10); if (b) entrance(w, units.map(u => u.ring), { x: -458.6, z: -4615.3, width: 7, height: 3.3, text: 'MERCAT DEL CARMEL', canopy: { color: '#2f6f4e' }, board: { bg: '#2f6f4e', ink: '#f4f1e8' } });
}

/* Abaceria (Torras, 1892; rebuilt 2026): the old iron hall's section again, a high nave with a clerestory between two curved aisle roofs, now covered in ceramic
   of yellow to red, its walls glass and wooden lattice, a deep porch towards Desemparats and a planted roof over the shops on Torrijos. */
const tiles = once(() => { const s = new Sheet(12, 12, 40), c = ['#e8bd45', '#e0a12e', '#d67f22', '#c65a20', '#ae3b22', '#eccf6a'];
  for (let j = 0; j < 30; j++) for (let i = -1; i < 24; i++) { const x = i * .5 + (j % 2) * .25, y = j * .4, t = Math.sin((i % 24) * Math.PI / 6 + Math.sin(j * Math.PI / 7.5) * 2) * 1.6 + 2.2 + hash((i + 24) % 24, j) * 2.4; s.r(x, y, .5, .4, c[Math.max(0, Math.min(5, Math.floor(t)))]).r(x, y, .5, .05, 'rgba(60,20,5,.35)').r(x, y, .03, .4, 'rgba(60,20,5,.3)'); }
  s.tall = true; return s; });
const lattice = once(() => { const s = new Sheet(4, 2.2, 80).r(0, 0, 4, 2.2, GLASS); for (let x = 0; x < 4; x += .22) s.r(x, 0, .09, 2.2, '#a8753f'); for (const y of [0, 1.05, 2.08]) s.r(0, y, 4, .12, '#6e4a2a'); return s.r(0, 0, .18, 2.2, '#3d4644'); });
const abaFoot = once(() => { const s = new Sheet(6, 4.6, 70).r(0, 0, 6, 4.6, GLASS); for (let x = 0; x <= 6; x += 1.5) s.r(x - .04, 0, .08, 4.6, '#3d4644'); for (let x = 3; x < 6; x += .2) s.r(x, .3, .09, 3.3, '#a8753f'); s.r(0, 3.6, 6, .14, '#6e4a2a').r(0, 3.74, 6, .1, '#3d4644'); for (let x = 0; x < 6; x += .2) s.r(x, 3.84, .09, .7, '#a8753f'); return s.r(0, 0, .22, 4.6, '#3d4644').r(0, 0, 6, .3, '#8e8a82').r(0, 4.5, 6, .1, '#3d4644'); });
/** Whether these points go round the wrong way for a face that looks along n. */
const back = ([a, b, c], n) => { const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]); return (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0; };
const AW = 45, AH = 13.4, UP = 1; // the hill rises some two metres towards Travessera: the hall stands a metre higher for it
const PROF = [[-22.5, 4.6], [-20, 6], [-17, 7], [-13, 7.6], [-13, 9.6], [-10, 11.4], [-6, 12.6], [0, 13.2], [6, 12.6], [10, 11.4], [13, 9.6], [13, 7.6], [17, 7], [20, 6], [22.5, 4.6]];
const gableEnd = once(() => { const s = new Sheet(AW, AH, 36).r(0, 0, AW, AH, '#8a5f36'), c = AW / 2;
  for (let x = .2; x < AW; x += 1.1) s.r(x, 4.9, .82, AH, GLASS); for (let x = 0; x < AW; x += .36) s.r(x, 4.9, .07, AH, 'rgba(168,117,63,.8)');
  for (const y of [4.6, 7.4, 9.5]) s.r(0, y, AW, .3, '#3d4644'); for (const x of [c - 13, c - 4.5, c + 4.5, c + 13]) s.r(x - .2, 0, .4, AH, '#3d4644');
  s.disc(c, 11.3, 1.25, '#3d4644').disc(c, 11.3, .95, GLASS).r(c - .05, 10.35, .1, 1.9, '#3d4644').r(c - .95, 11.25, 1.9, .1, '#3d4644');
  s.line(PROF.map(([t, y]) => [t + c, y - .15]), .5, '#3d4644'); for (let x = 0; x < AW; x += 3) { s.r(x + .15, 0, 2.7, 3.9, GLASS).r(x + 1.45, 0, .1, 3.9, '#3d4644'); } return s.r(0, 3.9, AW, .7, '#8a5f36'); });
function abaceria(w) {
  const O = [-119.4, -2225.8], e = [.7717, -.636], f = [.636, .7717], L = 84, a = -L / 2, b = L / 2, hallEnd = b - 5;
  const at = (s, t) => [O[0] + e[0] * s + f[0] * t, O[1] + e[1] * s + f[1] * t], P = (s, t, y) => { const [x, z] = at(s, t); return [x, y > 0 ? y + UP : y, z]; };
  const quad = (sheet, p, uv, n) => back(p, n) ? w.tri(sheet, [...p].reverse(), [...uv].reverse(), n) : w.tri(sheet, p, uv, n);
  const face = (p, n, color) => w.add(flat(back(p, n) ? [...p].reverse() : p, n, color));
  const wall = (s0, t0, s1, t1, sheet, y0, y1, n) => { const l = Math.hypot(s1 - s0, t1 - t0), m = Math.round(l / sheet.W) || 1, N = [e[0] * n[0] + f[0] * n[1], 0, e[1] * n[0] + f[1] * n[1]]; quad(sheet, [P(s0, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t0, y1)], [[0, 0], [m, 0], [m, 1], [0, 1]], N); };
  for (const t of [-22.5, 22.5]) { wall(a, t, b, t, abaFoot(), 0, 4.6, [0, Math.sign(t)]); wall(a, t, b, t, foot(), -4, 0, [0, Math.sign(t)]); }
  wall(b, -22.5, b, 22.5, abaFoot(), 0, 4.6, [1, 0]); wall(b, -22.5, b, 22.5, foot(), -4, 0, [1, 0]); wall(a, -22.5, a, 22.5, foot(), -4, 0, [-1, 0]);
  wall(a + 6, -22.5, a + 6, 22.5, abaFoot(), 0, 4.6, [-1, 0]); // the porch: its back wall, its ceiling and its iron columns
  face([P(a, -22.5, 4.55), P(a, 22.5, 4.55), P(a + 6, 22.5, 4.55), P(a + 6, -22.5, 4.55)], [0, -1, 0], '#a8753f');
  for (let t = -22.2; t <= 22.3; t += 7.4) { const [x, z] = at(a + .25, t); w.add(tint(new THREE.CylinderGeometry(.16, .2, 4.6 + UP, 8).translate(x, (4.6 + UP) / 2, z), '#3d4644')); }
  let run = 0; // the roofs, profile by profile
  for (let i = 0; i < PROF.length - 1; i++) { const [t0, y0] = PROF[i], [t1, y1] = PROF[i + 1], l = Math.hypot(t1 - t0, y1 - y0);
    if (t0 === t1) { wall(a, t0, hallEnd, t0, lattice(), Math.min(y0, y1), Math.max(y0, y1), [0, Math.sign(t0)]); continue; }
    const nt = -(y1 - y0) / l, ny = (t1 - t0) / l, U = (hallEnd - a + 1) / 12;
    quad(tiles(), [P(a - .6, t0, y0), P(hallEnd + .4, t0, y0), P(hallEnd + .4, t1, y1), P(a - .6, t1, y1)], [[0, run / 12], [U, run / 12], [U, (run + l) / 12], [0, (run + l) / 12]], [f[0] * nt, ny, f[1] * nt]); run += l;
    for (const s of [a - .6, hallEnd + .4]) face([P(s, t0, y0 - .3), P(s, t1, y1 - .3), P(s, t1, y1 + .06), P(s, t0, y0 + .06)], [e[0] * Math.sign(s), 0, e[1] * Math.sign(s)], '#3d4644');
  }
  const shape = [...PROF].reverse().map(([t, y]) => [t, y]), poly = [[-22.5, 4.6], [22.5, 4.6], ...shape.slice(1, -1)], tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(...p)), []);
  for (const [s, k] of [[a, -1], [hallEnd, 1]]) for (const tr of tris) { const q = tr.map(i => poly[i]); quad(gableEnd(), q.map(([t, y]) => P(s, t, y)), q.map(([t, y]) => [(k > 0 ? AW / 2 - t : t + AW / 2) / AW, y / AH]), [e[0] * k, 0, e[1] * k]); }
  for (const s of [a - .6, hallEnd + .4]) { const [x, z] = at(s, 0); w.put({ x, z, yaw: Math.atan2(e[0], e[1]) }, [box(.5, .8, .3, 0, 13.5 + UP, 0, '#3d4644')]); }
  // the planted roof over the outer shops on Torrijos
  face([P(hallEnd, -22.5, 4.65), P(b, -22.5, 4.65), P(b, 22.5, 4.65), P(hallEnd, 22.5, 4.65)], [0, 1, 0], '#77706a');
  const g = { x: at(b - 2.4, 0)[0], z: at(b - 2.4, 0)[1], yaw: Math.atan2(e[0], e[1]) };
  for (let t = -20; t <= 20; t += 4) w.put(g, [box(3.4, .35, 3.4, t, 4.85 + UP, 0, hash(t, 3) > .5 ? '#5f7a37' : '#71873f')]);
  w.put(g, [box(45.2, .7, .2, 0, 4.95 + UP, 2.35, '#3d4644')]);
  // PV panels high on the south-east side of the nave
  for (let s = a + 6; s < hallEnd - 6; s += 5) face([P(s, 1.5, 13.2), P(s + 4, 1.5, 13.2), P(s + 4, 5, 12.95), P(s, 5, 12.95)], [f[0] * .08, 1, f[1] * .08], '#2b3a55');
  const name = nameboard("MERCAT DE L'ABACERIA", 17, { bg: '#3d4644', ink: '#f3e9d0', h: 1.1 });
  const hang = (s, t, n, y) => { const N = [e[0] * n[0] + f[0] * n[1], e[1] * n[0] + f[1] * n[1]], [x, z] = at(s, t); w.hang({ x, z, yaw: Math.atan2(N[0], N[1]), w: 17 }, name, -8.5, 8.5, y + UP, y + UP + 1.1, .25); };
  hang(a, 0, [-1, 0], 4.75); hang(b, 0, [1, 0], 3.2); hang(0, -22.5, [0, -1], 3.2); hang(20, 22.5, [0, 1], 3.2);
}

export const MARKETS = {
  4482807: { build: felip },
  6951207: { build: trinitat },
  8353012: { build: lesseps },
  8996718: { build: carmel },
  5691198: { build: abaceria },
};
