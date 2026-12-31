import { Sheet, GLASS, THREE, flat, front, box, rod, tint, hash } from './kit.js';
import { sides, walls, cut, outward } from './shapes.js';
import { areaOf } from '../shared/ring.js';
/* A kind: the market hall. A market is described, not coded: its walls (a painted bay that repeats), its roof (a profile that repeats across the hall), its
   entrances and its name. What a description cannot say, a market draws itself in `extra`. Heights are in metres over the pavement.
   `halls` takes the descriptions by house number and gives the entries for LANDMARKS. */
export { Sheet, GLASS, THREE, flat, front, box, rod, tint, hash, sides, walls };

const sheets = new Map(), kept = (key, make) => { let s = sheets.get(key); if (!s) sheets.set(key, s = make()); return s; };
/** One bay of wall. `skin`: brick | stone | render | planks | slats | panels | tiles | mosaic. `open`: arch | round | low | flat | tall | strip | louvre | glass | none. */
export function bay({ skin = 'brick', color = '#a85a3c', trim = '#d8c6a0', open = 'round', iron = '#3f4a46', w = 5, h = 8, base = 1, basecolor = '#b5a88f', band = null, top = .6, topcolor = trim, stalls = false } = {}) {
  return kept(JSON.stringify(arguments[0]), () => {
    const s = new Sheet(w, h, 72);
    if (skin === 'brick') s.stone(color, .3, .1, 'rgba(80,35,15,.3)', 0, 0, w, h, .14); else if (skin === 'stone') s.stone(color, .9, .4, undefined, 0, 0, w, h); else s.r(0, 0, w, h, color);
    if (skin === 'planks') for (let x = 0; x < w; x += .18) s.r(x, 0, .18, h, `rgba(${hash(x * 50, 1) > .5 ? '255,235,200' : '50,30,10'},${hash(x * 50, 2) * .16})`).r(x, 0, .015, h, 'rgba(40,20,8,.35)');
    if (skin === 'slats') for (let y = 0; y < h; y += .22) s.r(0, y, w, .08, 'rgba(20,12,5,.4)');
    if (skin === 'panels') { for (let x = 0; x < w; x += w / 4) s.r(x, 0, .03, h, 'rgba(40,45,50,.35)'); for (let y = 0; y < h; y += 1.4) s.r(0, y, w, .03, 'rgba(40,45,50,.3)'); }
    if (skin === 'tiles' || skin === 'mosaic') { const q = skin === 'mosaic' ? .22 : .4; for (let y = 0; y < h; y += q) for (let x = 0; x < w; x += q) s.r(x, y, q - .02, q - .02, `rgba(${hash(x * 9, y * 9) > .5 ? '255,255,255' : '0,0,0'},${hash(y * 7, x * 7) * (skin === 'mosaic' ? .3 : .12)})`); }
    s.r(0, 0, w, base, basecolor);
    const ow = w * .72, x = (w - ow) / 2, y = base + .2, oh = h - y - top - .5;
    if (open === 'round' || open === 'arch' || open === 'low' || open === 'flat') s.win(x, y, ow, oh, { top: open === 'arch' ? 'round' : open, edge: trim, rim: .24, cols: 4, rows: 5, bar: iron });
    if (open === 'tall') for (let i = 0; i < 3; i++) s.win(w * (.09 + i * .31), y, w * .2, oh, { edge: trim, rim: .1, cols: 1, rows: 5, bar: iron });
    if (open === 'strip') s.win(.15, h - top - 2, w - .3, 1.6, { edge: trim, rim: .08, cols: 6, rows: 1, bar: iron, sill: 0 });
    if (open === 'louvre') { s.r(x - .15, y, ow + .3, oh, trim).r(x, y, ow, oh, '#2c2f2e'); for (let v = y; v < y + oh - .1; v += .22) s.r(x, v, ow, .13, iron); }
    if (open === 'glass') { s.r(0, base, w, h - base - top, GLASS); for (let i = 0; i <= 4; i++) s.r(Math.min(w - .07, i * w / 4), base, .07, h - base - top, iron); s.r(0, base + 2.9, w, .09, iron); }
    if (stalls) { s.r(x, .05, ow, 2.7, '#2a2420'); const c = ['#c8412f', '#e09a35', '#d9c63d', '#6d9a3f', '#8a3f6a']; for (let i = 0; i < 40; i++) s.disc(x + .2 + hash(i, 1) * (ow - .4), .9 + hash(i, 2) * .5, .1, c[i % 5]); s.r(x, .05, ow, .8, '#b8b4a8'); }
    if (band) s.r(0, band[0], w, band[1], band[2]);
    return s.r(0, h - top, w, top, topcolor).r(0, h - top - .12, w, .12, 'rgba(30,18,8,.35)').stains(8, .05);
  });
}
/** The roof profile over one nave, heights over the eaves at t from 0 to 1 across it. */
const PROFILE = {
  gable: n => [[0, 0], [.5, 1], [1, 0]],
  vault: n => Array.from({ length: 11 }, (_, i) => [i / 10, Math.sin(Math.PI * i / 10) ** .75]),
  saw: n => [[0, 0], [.82, 1], [1, 0]],
  mansard: n => [[0, 0], [.22, .72], [.5, 1], [.78, .72], [1, 0]],
  flat: n => [[0, 0], [1, 0]],
};
/** Naves side by side over any outline. `yaw` turns the direction they are counted in (across the naves), `v0` is where the first one
    starts on that axis, `P` their width. Returns the height of the roof at a point. */
export function naves(w, ring, { type = 'gable', yaw, P, v0, eave, rise, color, gable = color, glaze = null }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), v = p => p[0] * s + p[1] * c, prof = PROFILE[type](), mix = (a, b, t) => a + (b - a) * t;
  const at = t => { let i = 1; while (i < prof.length - 1 && t > prof[i][0]) i++; const [a, b] = [prof[i - 1], prof[i]]; return eave + rise * mix(a[1], b[1], (t - a[0]) / (b[0] - a[0] || 1)); };
  const top = p => at(((((v(p) - v0) / P) % 1) + 1) % 1);
  const r = outward(ring), breaks = (lo, hi) => { const o = []; for (let k = Math.floor((lo - v0) / P); v0 + k * P < hi; k++) prof.forEach(([t]) => { const x = v0 + (k + t) * P; if (x > lo + .01 && x < hi - .01 && !o.some(q => Math.abs(q - x) < .01)) o.push(x); }); return o.sort((a, b) => a - b); };
  for (const f of THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(...p)), [])) {
    const T = f.map(i => r[i]), lo = Math.min(...T.map(v)), hi = Math.max(...T.map(v)), B = [lo, ...breaks(lo, hi), hi];
    for (let i = 0; i < B.length - 1; i++) { let q = cut(cut(T, v, B[i], 1), v, B[i + 1], -1); if (q.length < 3) continue; const t0 = ((((B[i] + B[i + 1]) / 2 - v0) / P) % 1 + 1) % 1, k = Math.floor(((B[i] + B[i + 1]) / 2 - v0) / P), yy = p => at(Math.max(0, Math.min(1, (v(p) - v0) / P - k)));
      let j = 1; while (j < prof.length - 1 && t0 > prof[j][0]) j++; const d = rise * (prof[j][1] - prof[j - 1][1]) / ((prof[j][0] - prof[j - 1][0]) * P), l = Math.hypot(1, d), n = [-s * d / l, 1 / l, -c * d / l]; if (areaOf(q) > 0) q = q.reverse();
      w.add(flat(q.map(p => [p[0], yy(p), p[1]]), n, glaze && type === 'saw' && d < 0 ? glaze : color)); }
  }
  for (const F of sides(ring)) { // the gables over the walls
    const cs = Math.cos(F.yaw), sn = Math.sin(F.yaw), pt = u => [F.x + u * cs, F.z - u * sn], a = v(pt(-F.w / 2)), b = v(pt(F.w / 2)), U = [-F.w / 2, F.w / 2];
    if (Math.abs(b - a) > .2) for (const x of breaks(Math.min(a, b), Math.max(a, b))) U.push(-F.w / 2 + (x - a) / (b - a) * F.w); U.sort((p, q) => p - q);
    for (let i = 0; i < U.length - 1; i++) { const p = pt(U[i]), q = pt(U[i + 1]), h = [p, q].map((e, n) => { const o = n ? p : q; return top([e[0] * .999 + o[0] * .001, e[1] * .999 + o[1] * .001]); }); if (Math.max(...h) - eave < .05) continue; w.add(flat([[p[0], eave, p[1]], [q[0], eave, q[1]], [q[0], h[1], q[1]], [p[0], h[0], p[1]]], [sn, 0, cs], gable)); }
  }
  return top;
}
/** The name over an entrance. */
export const nameboard = (text, width, { bg = '#efe6d2', ink = '#5a2f1d', h = 1 } = {}) => kept('n' + text + width + bg + ink + h, () => new Sheet(width, h, 90).r(0, 0, width, h, bg).text(text, width / 2, h / 2, h * .62, ink, '700 1px Georgia, serif', width - .4));
/** An entrance on the wall nearest to (x, z): doors, a name over them and, if asked, a canopy or a gable. */
export function entrance(w, rings, { x, z, width = 6, height = 4, text = null, canopy = null, frame = '#3f4a46', pediment = null, board = {}, at = null }) {
  let best = null; for (const ring of rings) for (const F of sides(ring)) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), u = Math.max(-F.w / 2, Math.min(F.w / 2, (x - F.x) * c - (z - F.z) * s)), d = Math.hypot(F.x + u * c - x, F.z - u * s - z); if (F.w > width * .8 && (!best || d < best.d)) best = { d, F, u }; }
  if (!best) return null; const { F } = best, u = Math.max(-F.w / 2 + width / 2, Math.min(F.w / 2 - width / 2, best.u));
  const door = kept('d' + width + height + frame, () => { const s = new Sheet(width, height, 80).r(0, 0, width, height, frame).r(.2, 0, width - .4, height - .25, GLASS); for (let i = 1; i < 4; i++) s.r(i * width / 4 - .05, 0, .1, height - .25, frame); return s.r(.2, height - 1.1, width - .4, .1, frame); });
  w.hang(F, door, u - width / 2, u + width / 2, 0, height, .14);
  if (text) { const bw = Math.min(F.w - .4, Math.max(width, text.length * .55)), bu = Math.max(-F.w / 2 + bw / 2, Math.min(F.w / 2 - bw / 2, u)); w.hang(F, nameboard(text, +bw.toFixed(1), board), bu - bw / 2, bu + bw / 2, at ?? height + .35, (at ?? height + .35) + (board.h ?? 1), .2); }
  if (canopy) w.put(F, [box(width + 1.6, .18, canopy.out ?? 1.8, u, height + .15, (canopy.out ?? 1.8) / 2, canopy.color ?? frame)]);
  if (pediment) { const { y, rise, color, depth = .5 } = pediment, W = width + 2, g = new THREE.ExtrudeGeometry(new THREE.Shape([[-W / 2, 0], [W / 2, 0], [0, rise]].map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false }); w.put(F, [tint(g.translate(u, y, 0), color)]); }
  return { F, u };
}
/** A whole market. `eave`: height of the walls; `wall`: a bay() description; `roof`: { type, color, gable, rise, naves (how many across the
    hall), along (true when the naves run across the hall's long axis) }; `doors`: entrance() descriptions; `parapet`: a lip on top of flat roofs.
    `axes`: {x,z,dx,dz,L,W} of the hall. Parts smaller than `annex` m² are drawn as low blocks at their own height. */
export function market(w, units, { axes, eave = 8, wall = {}, roof = {}, doors = [], parapet = null, lantern = null, annex = 60, extra = null }) {
  const main = units.filter(u => u.area >= annex), rest = units.filter(u => u.area < annex), rings = main.map(u => u.ring);
  const { type = 'gable', color = '#a5583c', rise = 2.5, naves: n = 1, along = false, gable = wall.color ?? '#a85a3c', glaze = '#6f8792' } = roof;
  const { dx, dz, x, z, L, W } = axes, yaw = along ? Math.atan2(dx, dz) : Math.atan2(-dz, dx), span = along ? L : W, v0 = x * Math.sin(yaw) + z * Math.cos(yaw) - span / 2, sheet = bay({ h: eave, ...wall });
  for (const u of main) { walls(w, u.ring, sheet, 0, eave); walls(w, u.ring, bay({ skin: wall.skin, color: wall.basecolor ?? '#8d8475', open: 'none', w: 4, h: 4, base: 0, top: .01 }), -4, 0);
    for (const h of u.holes) walls(w, h, sheet, 0, eave, true);
    if (type === 'flat') { w.cap(u.ring, eave - .05, color, u.holes); if (parapet) for (const F of sides(u.ring)) w.put(F, [box(F.w + .2, parapet.h ?? .7, .3, 0, eave + (parapet.h ?? .7) / 2, -.1, parapet.color)]); }
    else { naves(w, u.ring, { type, yaw, P: span / n, v0, eave, rise, color, gable, glaze }); }
    for (const F of sides(u.ring)) w.put(F, [box(F.w + .24, .18, .4, 0, eave + .02, .04, wall.trim ?? '#d8c6a0')]);
    if (lantern && u.area > 500) { const { width = 6, height = 1.8, length = L * .7, color: lc = color } = lantern, C = { x, z, yaw: Math.atan2(dx, dz) }, y = eave + (type === 'flat' ? 0 : rise * .9); w.put(C, [box(width, height, length, 0, y + height / 2, 0, '#5d6b6e'), box(width + .6, .25, length + .6, 0, y + height + .12, 0, lc)]); }
  }
  for (const u of rest) { const h = Math.min(u.h, eave); walls(w, u.ring, sheet, 0, h); w.cap(u.ring, h - .05, '#b8bab5'); }
  for (const d of doors) entrance(w, rings, d);
  if (extra) extra(w, units, { eave, axes, rings, sheet });
}
/** {house: description of market()} as entries for LANDMARKS. */
export const halls = descriptions => Object.fromEntries(Object.entries(descriptions).map(([house, d]) => [house, { build: (w, units) => market(w, units, d) }]));
