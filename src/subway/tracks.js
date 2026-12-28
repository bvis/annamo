import { WIRE } from './service.js';
import { PIT } from './plan.js';
import { faces } from './fittings.js';
/* The vault of a station, and what lies between its platforms: current rail, ducts, pit and rails. */
const D = [1, -1], PI = Math.PI;
/** Height of the vault, or of a flat ceiling, at a distance from the middle. */
export const arch = (v, w, z) => v.pier ? v.spring + (v.crown - v.spring) * Math.sqrt(Math.max(0, 1 - ((Math.abs(z) - (v.pier + v.wall) / 2) / ((v.wall - v.pier) / 2)) ** 2)) : v.flat ? v.crown : v.spring + (v.crown - v.spring) * Math.sqrt(Math.max(0, 1 - (z / w) ** 2));
export function drawTracks(c) {
  const { K, rows, spec: { duct, ducts } } = c;
  K.under(rows, .13); currentRail(c);
  K.under(rows.map(l => ({ ...l, power: 1.6 })), .015); vault(c);
  if (duct) oneDuct(c); if (ducts) for (const d of D) sideDuct(c, d);
  K.under(rows, .05); pit(c);
}
/** Behind the vault, over the tracks, on its hangers. */
function currentRail({ K, M, p, V }) {
  const { half, wall } = p;
  for (const d of D) {
    const c = d * p.gap / 2; K.block(M.plain, -half - 40, WIRE, c - .05, half + 40, WIRE + .13, c + .05, { color: '#4b4a47', step: 4 });
    for (let x = -half + 4; x < half; x += 9.8) { const h = arch(V, wall - .15, c) - .02; K.block(M.plain, x - .035, WIRE + .13, c - .035, x + .035, h, c + .035, { color: '#3a3937' }); K.block(M.plain, x - .35, h - .05, c - .12, x + .35, h, c + .12, { color: '#2c2b2a' }); K.block(M.plain, x - .06, WIRE + .13, c - .42, x + .06, WIRE + .18, c + .42, { color: '#55534e' }); }
  }
}
function vault({ K, M, p: { half }, V, W }) {
  if (V.pier) return;
  const bow = V.flat ? [[-W, V.spring], [-W, V.crown], [-W, V.crown], [W, V.crown], [W, V.crown], [W, V.spring]] : Array.from({ length: 29 }, (_, i) => { const a = PI * i / 28; return [-W * Math.cos(a), arch(V, W, -W * Math.cos(a))]; });
  K.sweep(M.vault, bow, -half, half, { to: [0, 3], tile: [V.pitch, V.concrete || V.plain ? V.pitch : 1], step: 2.4 });
}
function oneDuct({ K, M, p: { half }, V, rows, spec: { duct } }) {
  const { r } = duct, y = V.crown - r - .1, ring = Array.from({ length: 11 }, (_, i) => { const a = PI * 2 * i / 10; return [.25 + r * Math.cos(a), y + r * Math.sin(a)]; });
  K.under(rows, .2).sweep(M.plain, ring, -half, half, { to: [.25, y], away: true, color: duct.color, step: 2.4 });
}
/** A pipe for fresh air over each platform, with its collars and grilles. */
function sideDuct({ K, M, p: { half, wall }, V, W, rows, spec }, d) {
  const { r, y, off } = spec.ducts, c = d * (wall - off), to = [c, y], ring = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [c - r * Math.sin(PI * 2 * i / n), y - r * Math.cos(PI * 2 * i / n)]);
  K.under(rows, .22).sweep(M.duct, ring(r), -half, half, { to, away: true, color: '#d2d0ca', tile: [1.4, 2 * r * 20 * Math.sin(PI / 20)], step: 2.4 });
  for (let x = -half + 1.5; x < half; x += 3) K.sweep(M.plain, ring(r + .018, 14), x - .035, x + .035, { to, away: true, color: '#8b8f91', step: 9 });
  for (let x = -half + 3; x < half - 1; x += 4.4) { const q = c - d * r * .55, b = y - r * .9; K.block(M.plain, x - .36, b - .07, q - .13, x + .36, b + .1, q + .13, { color: '#8b8f91', skip: '+y' }); K.sheet(M.faces, [x - .33, b - .073, q - .1], [.66, 0, 0], [0, 0, .2], { to: [x, -9, q], uv: faces().at.vent }); }
  for (let x = -half + 4.4; x < half; x += 6) for (const s of [-1, 1]) K.tube(M.plain, [[x, y + r * .5, c + s * r * .85], [x, arch(V, W, c + s * r * .85), c + s * r * .85]], .008, { sides: 4, color: '#3a3c3d' });
}
function pit({ K, M, p: { half, edge, gap } }) {
  const reach = half + 45; K.sheet(M.stones, [-reach, -PIT - .16, -edge], [2 * reach, 0, 0], [0, 0, 2 * edge], { to: [0, 9, 0], uv: [0, 0, reach, edge], step: 2 });
  for (const s of D) {
    const c = s * gap / 2; for (const r of D) { const z = c + r * .836; K.block(M.low, -reach, -PIT - .14, z - .035, reach, -PIT + .05, z + .035, { skip: '-y+y-x+x', color: '#5b4a3c', step: 5 }); K.sheet(M.low, [-reach, -PIT + .05, z - .035], [2 * reach, 0, 0], [0, 0, .07], { to: [0, 9, 0], color: '#c5cbd0', step: 5 }); }
    for (let x = -half - 24; x < half + 24; x += .62) K.block(M.low, x - .11, -PIT - .16, c - 1.2, x + .11, -PIT - .07, c + 1.2, { skip: '-y', color: '#6e675b', step: 3 });
  }
}
