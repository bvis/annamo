import { Sheet, GLASS, front, box, flat, flags, rod } from './kit.js';
/* Buildings of the last decades, after street photographs. */
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; };
const STONE = '#b9b8b3', SLATE = '#5a5d60', PALE = '#cfcac0';
const slabs = (s, c, w, h, x0 = 0, y0 = 0, W = s.W, H = s.H) => s.stone(c, w, h, 'rgba(50,50,48,.22)', x0, y0, W, H, .05);

/* Hospital de Sant Pau, the building of 2009: pale stone with few deep windows on the street, rows of them in the wards behind. */
const street = once(() => { const s = new Sheet(24, 8.4, 60); s.tall = true; slabs(s, STONE, 1.6, .7); for (const [x, y, w] of [[2.2, 1.3, 3.6], [10.6, 1.3, 2.4], [16.4, 1.3, 4.6], [5.6, 5.5, 4.8], [14.2, 5.5, 2.4], [19.8, 5.5, 3]]) s.r(x, y, w, 2.1, '#2b2a28').r(x, y, .45, 2.1, '#cdbf92').r(x + .45, y, w - .45, 1.85, GLASS).r(x + .45, y, w - .45, .5, '#4b4c4b').r(x + w * .55, y, .07, 1.85, '#3b3b3a'); return s; });
const ward = once(() => { const s = new Sheet(7.2, 4.2, 70); s.tall = true; slabs(s, '#c9c7c0', 1.8, .7); s.r(.5, 1, 6.2, 2.1, '#3a3a38').r(.62, 1.1, 5.96, 1.85, GLASS); for (const x of [1.95, 3.5, 5.05]) s.r(x, 1, .09, 2.1, '#dadad5'); s.r(.62, 2.3, 1.33, .65, '#dcd9cf').r(3.59, 1.8, 1.46, 1.15, '#d3cfc2').r(0, 0, 7.2, .12, 'rgba(40,40,38,.35)'); return s; });
const hall = once(() => { const s = new Sheet(9, 7.6, 70); s.r(0, 0, 9, 7.6, '#6c706f').r(.1, .1, 8.8, 7.4, GLASS); for (let i = 0; i <= 6; i++) s.r(i * 1.48 - .04, 0, .1, 7.6, '#8f9492'); for (const y of [2.6, 5]) s.r(0, y, 9, .12, '#8f9492'); s.r(3, 0, 2.95, 2.5, '#20262a').r(4.42, 0, .1, 2.5, '#a9adab').r(2.9, 2.5, 3.2, .3, '#c4c6c2'); return s; });
const name = once(() => slabs(new Sheet(27, 5, 40), STONE, 1.6, .7).text('HOSPITAL', 23.5, 3.6, .95, '#6d6b65', '700 1px Arial, sans-serif', 6).text('DE LA SANTA CREU I SANT PAU', 13.6, 2.2, .95, '#6d6b65', '700 1px Arial, sans-serif', 26));
export function hospital(w, units) {
  const T = u => u.h, back = F => Math.cos(F.yaw) < -.3 || Math.sin(F.yaw) < -.9;
  w.clad(units, street(), T, { from: (u, lo) => lo < .3 ? -16 : lo, only: back }).clad(units, ward(), T, { from: (u, lo) => lo < .3 ? -16 : lo, only: F => !back(F) }).roofs(units, T, '#a6a59f');
  let E = null; // the wall to the north-west that ends nearest to the corner of Sant Quintí
  for (const u of units) for (const [x0, z0, x1, z1, lo] of u.walls) { const F = front(x0, z0, x1, z1); if (lo > 1 || F.w < 9 || F.x > 1135 || Math.sin(F.yaw) > -.5 || Math.cos(F.yaw) > -.5) continue; const k = F.x - F.z; if (!E || k > E.k) E = { ...F, k, h: u.h, up: u.base - w.base }; }
  if (!E) return; const W = Math.min(27, E.w - 1), c = W < 27 ? 0 : -E.w / 2 + 14; w.hang(E, name(), c - W / 2, c + W / 2, E.up + 4, E.up + 4 + W / 5.4, .06); const door = c + W / 2 + 5.5;
  if (door + 5 < E.w / 2) w.hang(E, hall(), door - 4.5, door + 4.5, E.up, E.up + 7.6, .08); w.put(E, [box(W + 13, .28, 6.4, c + 5, 9.4, 2.9, '#4a4643'), box(W + 13, .1, 6.5, c + 5, 9.6, 2.9, '#8d8a84')], E.up);
}

/* Escola Diputació: slate above pale stone, long windows, wide gridded panes at street level and slatted shutters at one end. */
const school = once(() => { const s = new Sheet(24, 20.6, 60); slabs(s, SLATE, 1.5, .75); slabs(s, PALE, 1.4, .8, 0, 0, 24, 4.5); const slats = (x, y, w, h) => { s.r(x - .08, y - .08, w + .16, h + .16, '#c9ccca').r(x, y, w, h, '#83868a'); for (let j = 0; j < h / .13; j++) s.r(x, y + j * .13, w, .055, '#54575b'); };
  for (let i = 0; i < 3; i++) { const x = .9 + i * 5.7; s.r(x - .75, 0, .75, 4.5, '#8593a1').r(x, .5, 4.9, 3.75, '#3a3f43').r(x + .06, .56, 4.78, 3.6, GLASS); for (let k = 0; k <= 4; k++) s.r(x + k * 1.2 - .02, .5, .1, 3.75, '#bcc2c5'); for (let j = 0; j < 5; j++) s.r(x, .5 + j * .9, 4.9, .08, '#bcc2c5'); }
  s.r(7.8, 0, 2.5, 2.95, '#bcc2c5').r(7.92, 0, 1.08, 2.8, '#2f4d63').r(9.1, 0, 1.08, 2.8, '#2f4d63').r(17.35, 0, .6, 4.5, '#8593a1'); slats(19.6, .9, 1.9, 3);
  for (let f = 0; f < 4; f++) { const y = 5.9 + f * 3.75; s.r(.5, y - .1, 16.6, 2.2, '#c9ccca'); for (let i = 0; i < 9; i++) { const x = .62 + i * 1.83; s.r(x, y, 1.72, 2, GLASS); const b = [1.2, .5, 2, 0, .8, 1.5, .4, 2, .9][(i + f * 4) % 9]; s.r(x, y + 2 - b, 1.72, b, (i + f) % 4 ? '#dfe3e2' : '#c98457'); } slats(19.6, y - .3, 1.9, 2.6); s.r(0, y - 1.5, 24, .07, 'rgba(20,20,22,.5)'); }
  return s.text('ESCOLA DIPUTACIÓ', 8.8, 5.08, .62, '#e6e8e6', '600 1px Arial, sans-serif').band(20.3, .3, '#8d9092'); });
const yard = once(() => { const s = new Sheet(6, 20.6, 40); s.r(0, 0, 6, 20.6, '#c9c4b8').stains(14, .06); for (let f = 0; f < 5; f++) s.r(.5, 1.1 + f * 3.95, 5, 2, '#c0c4c4').r(.6, 1.2 + f * 3.95, 1.55, 1.8, GLASS).r(2.23, 1.2 + f * 3.95, 1.55, 1.8, GLASS).r(3.86, 1.2 + f * 3.95, 1.54, 1.8, f % 2 ? '#dfe3e2' : GLASS); return s; });
export function diputacio(w, units) {
  const T = u => u.h, F = { x: -444.7, z: 38.9, yaw: -Math.PI * 3 / 4 }, main = f => Math.cos(f.yaw - F.yaw) > .98 && f.w > 18;
  w.clad(units, yard(), T, { only: f => !main(f) }).roofs(units, T, '#a9a6a0'); for (const u of units) for (const [a, b, c, d] of u.walls) { const f = front(a, b, c, d); if (main(f)) w.hang(f, school(), -f.w / 2, f.w / 2, 0, u.h, .02).hang(f, school(), -f.w / 2, f.w / 2, -3, 0, .02, [0, .002, 1, .01]).put(f, flags(6, 5.4, .15, 3)); }
}
