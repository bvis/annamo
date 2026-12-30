import { Sheet as Painted, GLASS, THREE, flat, front, box, rod, tint, hash } from '../../../../src/landmarks/kit.js';
import { sides, walls } from '../../../../src/landmarks/shapes.js';
import { entrance, nameboard } from '../../../../src/landmarks/market.js';
/* A building of many parts is described, not coded: a ground floor, one storey that repeats up to each part's own height, what crowns
   the walls and what covers them. The map gives every part its height and the walls that show. Heights are in metres. */
export { GLASS, THREE, flat, front, box, rod, tint, hash, sides, walls, entrance, nameboard };

/* Behind the glass of these buildings there are rooms: homes or offices, as index.js says while each one is built. Every pane
   painted in GLASS gets them, by the window or by the rectangle, a room to each 3 m or so of a long one. */
let living = 'office';
export const livingAs = kind => living = kind;
export class Sheet extends Painted {
  lived = living;
  r(x, y, w, h, c) { super.r(x, y, w, h, c); if (c === GLASS && w >= .5 && h >= .5) this.home(x, y, w, h, this.lived); return this; }
  home(x, y, w, h, kind) {
    const n = Math.max(1, Math.round(w / 3.2));
    for (let i = 0; i < n; i++) { const at = x + i * w / n; if (!this.homes?.some(([a, b]) => Math.abs(a - at) < .01 && Math.abs(b - y) < .01)) super.home(at, y, w / n, h, kind); }
    return this;
  }
}
const sheets = new Map(), kept = (key, make) => { let s = sheets.get(key); if (!s) sheets.set(key, s = make()); return s; };
const surface = (s, skin, color, w, h) => {
  if (skin === 'brick') s.stone(color, .3, .1, 'rgba(80,35,15,.3)', 0, 0, w, h, .14); else if (skin === 'stone') s.stone(color, .9, .4, undefined, 0, 0, w, h); else s.r(0, 0, w, h, color);
  if (skin === 'panels') for (let x = 0; x < w; x += w / 3) s.r(x, 0, .03, h, 'rgba(40,45,50,.35)');
  if (skin === 'slats') for (let x = 0; x < w; x += .24) s.r(x, 0, .09, h, 'rgba(20,12,5,.35)');
  return s;
};
/** One bay of one storey, repeated along and up the wall. `window`: rect | arch | pair | strip | curtain | small | deep | none. */
export function storey({ skin = 'stone', color = '#c9b48c', trim = '#ddcba6', window = 'rect', iron = '#3f3a33', glass = GLASS, w = 3.2, h = 3.4, band = null, pier = null, balcony = false, shutters = null } = {}) {
  return kept('s' + living + JSON.stringify(arguments[0]), () => {
    const s = surface(new Sheet(w, h, 80), skin, color, w, h), ww = Math.min(1.4, w * .5), x = (w - ww) / 2, wh = h * .62, y = h * .2;
    const o = { edge: trim, rim: .14, cols: 2, rows: 3, bar: iron, glass };
    if (window === 'rect') s.win(x, y, ww, wh, o); if (window === 'arch') s.win(x, y, ww, wh, { ...o, top: 'round' }); if (window === 'small') s.win((w - .8) / 2, h * .3, .8, 1.2, { ...o, cols: 1 });
    if (window === 'pair') for (const q of [.14, .56]) s.win(w * q, y, w * .3, wh, { ...o, rim: .09, cols: 1, top: 'round' });
    if (window === 'deep') s.r(w * .12, h * .14, w * .76, h * .72, trim).win(w * .2, h * .2, w * .6, h * .62, { ...o, edge: null, deep: .35 });
    if (window === 'strip') { s.r(0, h * .3, w, h * .5, glass).r(0, h * .3, w, .07, iron).r(0, h * .8 - .07, w, .07, iron); for (let i = 0; i < 3; i++) s.r(i * w / 3, h * .3, .06, h * .5, iron); }
    if (window === 'curtain') { s.r(0, 0, w, h, glass).r(0, 0, w, .28, color); for (let i = 0; i < 3; i++) s.r(i * w / 3, 0, .06, h, iron); }
    if (shutters) s.r(x, y + wh * .45, ww / 2, wh * .55, shutters);
    if (balcony) { s.r(x - .35, y - .12, ww + .7, .14, trim).r(x - .35, y + .85, ww + .7, .05, iron); for (let i = 0; i <= 12; i++) s.r(x - .35 + i * (ww + .68) / 12, y, .025, .87, iron); }
    if (band) s.r(0, h - band[0], w, band[0], band[1]);
    if (pier) s.r(0, 0, pier[0], h, pier[1]).r(w - pier[0], 0, pier[0], h, pier[1]);
    s.tall = true; return s;
  });
}
/** One bay of the ground floor. `open`: arch | door | shop | glass | window | grille | none. */
export function base({ skin = 'stone', color = '#b3a284', trim = '#d4c29e', open = 'window', iron = '#2f2b26', w = 3.6, h = 4.2, plinth = '#8d8069' } = {}) {
  return kept('b' + living + JSON.stringify(arguments[0]), () => {
    const s = surface(new Sheet(w, h, 80), skin, color, w, h), ow = w * .66, x = (w - ow) / 2, o = { edge: trim, rim: .16, cols: 2, rows: 4, bar: iron };
    if (open === 'arch') s.win(x, .1, ow, h - .6, { ...o, top: 'round', sill: 0 }); if (open === 'door') s.fill(x, 0, ow, h - .7, 'flat', iron).r(w / 2 - .03, 0, .06, h - .7, trim);
    if (open === 'window') s.win(w * .28, 1.3, w * .44, h - 2.1, o); if (open === 'grille') { s.win(w * .28, 1.1, w * .44, h - 1.8, o); for (let i = 0; i <= 8; i++) s.r(w * .28 + i * w * .055, 1.1, .03, h - 1.8, iron); }
    if (open === 'shop' || open === 'glass') { s.r(open === 'glass' ? 0 : x, 0, open === 'glass' ? w : ow, h - .7, GLASS); for (let i = 0; i <= 3; i++) s.r((open === 'glass' ? 0 : x) + i * (open === 'glass' ? w - .07 : ow - .07) / 3, 0, .07, h - .7, iron); }
    return s.r(0, 0, w, .35, plinth).r(0, h - .28, w, .28, trim).r(0, h - .36, w, .08, 'rgba(30,18,8,.35)');
  });
}
/** Describes each part of a building. spec: { wall, ground, crown, roof, doors, extra } where `wall` is a storey() description, `ground`
    a base() description or null, `crown` { type: cornice | parapet | eaves | battlement | none, color }, `roof` { type: flat | tile, color }.
    `part(u)` may return changes to the spec for one part (a tower, a wing), or false to leave that part out. */
export function block(w, units, spec) {
  for (const u of units) {
    const own = spec.part?.(u); if (own === false) continue; const S = { ...spec, ...own }, wall = storey(S.wall), gs = S.ground === null ? null : base(S.ground), up = u.base - w.base, top = Math.max(2.8, S.height ?? u.h), gh = gs ? Math.min(gs.H, top) : 0;
    const crown = S.crown ?? { type: 'cornice' }, roof = S.roof ?? { type: 'flat' }, trim = crown.color ?? S.wall?.trim ?? '#ddcba6';
    for (const [x0, z0, x1, z1, lo] of u.walls) {
      const F = front(x0, z0, x1, z1); if (F.w < .05 || top - lo < .2) continue; const h = F.w / 2, n = s => F.w < s.W * .5 ? F.w / s.W : Math.round(F.w / s.W), foot = lo < .3;
      if (foot) { w.hang(F, wall, -h, h, up - 6, up, 0, [0, 0, .02, .02]); if (gs) w.hang(F, gs, -h, h, up, up + gh, 0, [0, 0, n(gs), gh / gs.H]); }
      const y0 = Math.max(foot ? gh : lo, gs ? gh : 0);
      if (top > y0 + .05) { const floors = (top - gh) / wall.H, k = Math.max(1, Math.round(floors)) / Math.max(floors, .01); w.hang(F, wall, -h, h, y0 + up, top + up, 0, [0, (y0 - gh) / wall.H * k, n(wall), (top - gh) / wall.H * k]); } // whole storeys under the crown
      if (F.w < .5) continue;
      if (crown.type === 'cornice') w.put(F, [box(F.w + .3, .28, .55, 0, top - .02, .08, trim), box(F.w + .15, .2, .3, 0, top - .3, .08, trim)], up);
      if (crown.type === 'parapet') w.put(F, [box(F.w + .1, 1, .24, 0, top + .5, -.08, trim)], up);
      if (crown.type === 'eaves') w.put(F, [box(F.w + .5, .16, 1, 0, top + .08, .3, crown.color ?? '#9c5a3c')], up);
      if (crown.type === 'battlement') { w.put(F, [box(F.w + .1, .5, .35, 0, top + .25, -.05, trim)], up); for (let x = -h + .5; x < h - .3; x += 1.3) w.put(F, [box(.7, .6, .35, x, top + .8, -.05, trim)], up); }
    }
    if (roof.type === 'tile' && u.ring.length <= 8) w.ridge(u, top + up, roof.rise ?? 1.8, roof.color ?? '#a9593f');
    else w.cap(u.ring, top + up - .04, roof.color ?? (roof.type === 'tile' ? '#a9593f' : '#a8a39a'), u.holes);
  }
  const rings = units.map(u => u.ring);
  for (const d of spec.doors ?? []) entrance(w, rings, d);
  spec.extra?.(w, units, { rings });
}
