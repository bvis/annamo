import { balconies, repeatedBays } from './recess.js';
import { hash } from '../shared/util.js';
/* The photograph of a front, hung on its wall, and what stands out from it: balconies, sills, awnings, shutters. */
/** `P` is the photograph and the part of it this wall shows, from `lo` to `hi`. */
export function showPhoto(w, P, lo, hi) {
  const [photo, left, right] = P, { pics } = w.site, from = [w.x1, w.z1], to = [w.x0, w.z0], scale = w.len / (right - left);
  const { windows, juts } = pics.quad(photo, from, to, lo, hi, left, right, w.normal, w.base); // juts: the balconies the picture itself has in relief
  /** The middle of a stretch of the picture in metres from the left end of the wall, how wide it is, and where that is. */
  const place = (l, r) => { const s = ((l + r) / 2 - left) * scale, [X, , Z] = w.at(s, 0, 0); return { s, wide: (r - l) * scale, X, Z }; };
  const runs = juts.length ? [] : balconies(photo, left, right, lo, hi);
  if (!juts.length && !runs.length && !w.house.pub) runs.push(...repeatedBays(windows, left, right, scale));
  const glass = photo.sheet === 37 && Math.max(photo.uv[0], photo.uv[2]) <= 1081;
  for (const [l, r, y] of runs) balcony(w, place(l, r), y, glass);
  for (const [l, r, y] of juts) airing(w, place(l, r), y);
  for (const [l, sill, r, top] of windows) if (!hidden(juts, l, r, sill)) dressWindow(w, place(l, r), sill, top, runs.some(([a, b, y]) => a < r && b > l && Math.abs(y - sill) < .45));
  if (Math.abs(hi - photo.top) < 1.2 && hi > w.hi) pics.ledge(photo, from, to, hi, left, right, w.normal, w.base);
}
/** The foot of a window can be behind a balcony. */
const hidden = (juts, l, r, sill) => juts.some(([a, b, y, Y]) => a < r && b > l && sill < Y + .15 && sill > y - .45);
function airing({ yaw, site: { things } }, { wide, X, Z }, y) {
  if (wide > 2 && hash(X * 10, y * 10, Z * 10) < .1) things.laundry.push([X, y, Z, yaw, [1, 1, Math.min(.78, wide * .42)]]);
}
function balcony({ nx, nz, yaw, site: { things } }, { wide, X, Z }, y, glass) {
  const depth = Math.min(.94, wide * .33), shape = [wide, 1, depth], chance = hash(X * 10, y * 10, Z * 10);
  things.slab.push([X, y, Z, yaw, shape]);
  if (glass) things.glassy.push([X, y, Z, yaw, shape]); else things.rail.push([X, y, Z, yaw, shape, Math.max(1, Math.round(wide / 1.9))]);
  if (chance < .32) things.pots.push([X + nx * depth * .51, y + .11, Z + nz * depth * .51, yaw, [.8, .8, .8], '#fff']);
  else if (chance < .48 && wide > 2) things.laundry.push([X, y, Z, yaw, [1, 1, depth]]);
  else if (chance > .89 && wide > 3) things.ac.push([X, y + .55, Z, yaw, 1]);
}
/** `open`: the window leads out to a balcony. */
function dressWindow(w, place, sill, top, open) {
  shade(w, place, sill, top, open); if (open) return;
  const { len, yaw, site: { things } } = w, { s, wide, X, Z } = place, tall = top - sill, clear = by => s > wide / 2 + by && s < len - wide / 2 - by; // of the ends of the wall
  if (sill > 2.7 && clear(.1)) things.sill.push([X, sill, Z, yaw, [wide + .16, 1, 1]]);
  if (sill > 3 && wide < 1.6 && tall > 1.4 && hash(X, Z, sill * 10) < .24 && clear(.24)) things.louver.push([X, sill, Z, yaw, [wide, tall, 1]]);
}
/** Awnings over a balcony or a shop. */
function shade({ yaw, site: { things } }, { wide, X, Z }, sill, top, open) {
  if (open && top - sill > 1.9 && hash(X * 13, Z * 11, sill * 10) < .22) things.awn.push([X, top + .08, Z, yaw, [wide + .25, .74, .83], hash(X, Z) < .5 ? '#787252' : '#65796b']);
  if (sill < 1 && top > 2.65 && wide > 1.6 && hash(X, Z) < .35) things.awn.push([X, top, Z, yaw, [wide, 1, 1], '#697967']);
}
