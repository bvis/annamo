import { hash, pick } from '../shared/hash.js';
import { QUARTERS } from '#city/facts';
import * as FACTS from '#city/facts';
import { listAt, bySquare } from '../shared/lists.js';
/* How a house looks: read from its photograph where there is one (tools/world/facades.md); beside photographed houses, after one of them of about
   its height and age; elsewhere after the period it was built in, its quarter and its size. Codes as in tools/world/facades.md. */
let SEEN = {}, near = new Map(), all = [], built = new Map(), coats = new Map();
export function setSeen(d, years = new Map()) { SEEN = d; built = new Map(Object.entries(d).map(([b, s]) => [s, years.get(+b) ?? 0])); all = Object.values(d); near = bySquare(all, 250, [6, 7]);
  coats = new Map(); for (const s of all) { const p = periodOf(built.get(s)); if (p >= 0) { const k = p + s[0][1]; const c = calm(s[5]); if (c) listAt(coats, k).push(c); } } }
/** A photographed color for a house of which there is no photograph: a quarter grayer, so that no guess stands out, and no greens, which are rare. */
export function calm(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), m = .3 * r + .59 * g + .11 * b; return g > r && g > b ? null : '#' + [r, g, b].map(v => Math.round(v + (m - v) * .28).toString(16).padStart(2, '0')).join(''); }
/** The colors that photographed houses of the period and the material have, if there are enough of them to choose from. */
const coatOf = (year, stuff) => { const l = coats.get(periodOf(year) + stuff); return l?.length > 9 ? l : null; };
const WARM = ['#e6d2ad', '#dcc08f', '#e3b996', '#d9a57f', '#cfc7b6', '#e9dfc9', '#d7c9b4', '#c7cbb4', '#e8c9a8', '#d8b3a0', '#e2c27f', '#cf9d78', '#b9c3b4', '#d99f86', '#efe5cf'], PALE = ['#ece4d4', '#e0d6c4', '#d8cfbf', '#e9dcc3', '#cfc8ba', '#ddd0bb'], CLAY = ['#a9705a', '#96614e', '#b57f66', '#8d5a49', '#b98a6d', '#a1725c'], CONC = ['#c9c5ba', '#b7b3a8', '#d5d0c4', '#a9a69d', '#dedad0'], COOL = ['#c5ccd0', '#aeb7bd', '#dfe2e2', '#8f999f', '#e8e8e4', '#6f7a82'];
/* weight, openings-stuff-balconies, bay, crowns, share with a glazed bay, colours */
const LOOK = {
  beach: [[5,'dpi',2.45,'fff',0,['#f0dfc8','#e3b697','#efcf9e','#d1d8ce']],
    [2,'dpm',2.55,'f',0,PALE],[1,'wpi',2.65,'f',0,WARM]],
  mills: [[4,'wbn',3.3,'f',0,CLAY],[2,'wpn',3.6,'f',0,CONC],[2,'dsi',2.9,'fb',0,WARM]],
  village: [[4,'dpi',2.62,'ffb',0,['#cfa684','#d3c692','#cbcec1','#ebcba8']],
    [3,'dpm',2.85,'fb',0,WARM],[2,'wpi',2.8,'f',0,PALE]],
  old: [[6, 'dpi', 2.5, 'fffb', 0, WARM], [2, 'dpm', 2.6, 'f', 0, WARM], [2, 'wpi', 2.7, 'f', 0, WARM], [1, 'dsi', 2.7, 'fb', 0, PALE], [1, 'wpn', 2.6, 'f', 0, WARM]], // the old towns and the villages the city took in
  low: [[4, 'wpn', 2.9, 'f', 0, WARM], [3, 'dpi', 2.8, 'ffb', 0, WARM], [2, 'wpi', 2.9, 'f', 0, PALE], [1, 'wbn', 3, 'f', 0, CLAY]],
  grid: [[7, 'dpi', 3.1, 'ffbbg', .16, WARM], [3, 'dsi', 3.1, 'fbbg', .22, PALE], [1, 'api', 3.2, 'fb', .1, PALE], [1, 'dpc', 3.1, 'f', 0, WARM], [1, 'wps', 3.3, 'f', 0, PALE], [1, 'WpS', 3.6, 'f', 0, CONC], [1, 'Wbs', 3.6, 'f', 0, CLAY]],
  mid: [[4, 'wbs', 3.2, 'f', 0, CLAY], [3, 'WbS', 3.6, 'f', 0, CLAY], [3, 'wps', 3.2, 'f', 0, PALE], [2, 'wpr', 3.2, 'f', 0, PALE], [2, 'wbn', 3, 'f', 0, CLAY], [1, 'wtn', 3.3, 'f', 0, CONC], [2, 'dpi', 2.9, 'f', 0, WARM]], // the sixties and seventies
  up: [[4, 'WbS', 3.9, 'f', 0, CLAY], [3, 'WpS', 3.9, 'f', 0, PALE], [2, 'Wbr', 3.8, 'f', 0, CLAY], [2, 'WsS', 3.9, 'f', 0, PALE], [1, 'dsi', 3.2, 'bbg', .1, PALE], [1, 'Wtr', 3.8, 'f', 0, CONC]], // above the Diagonal
  now: [[4, 'gtn', 3.4, 'f', 0, COOL], [3, 'Wtr', 3.6, 'f', 0, COOL], [3, 'WpS', 3.7, 'f', 0, CONC], [2, 'wtn', 3.3, 'f', 0, CONC], [2, 'Wpr', 3.6, 'f', 0, PALE], [1, 'WbS', 3.7, 'f', 0, CLAY]], // glass and panels
  shed: [[3, 'wpn', 4.6, 'f', 0, PALE], [2, 'wbn', 4.4, 'f', 0, CLAY], [1, 'wtn', 4.8, 'f', 0, CONC]],
};
Object.assign(LOOK, FACTS.LOOKS); // a city's own
/* By period: from which year, then as above. The weights follow the photographed houses, whose years are known: tall windows with
   iron balconies on 7 in 10 until the war, on 1 in 5 of the newer ones too, because the year is that of the last great reform. */
const PERIODS = [
  [0, 'walls', [[7, 'dpi', 2.75, 'fffb', 0, WARM], [1, 'dpc', 2.8, 'f', 0, WARM], [1, 'wpi', 2.7, 'f', 0, WARM], [1, 'dsi', 2.9, 'fb', 0, PALE]]], // master builders: flat plaster, one window like the other
  [1888, 'modernisme', [[7, 'dpi', 3.05, 'ffbbg', .2, WARM], [3, 'dsi', 3.1, 'fbbg', .28, PALE], [1, 'dbi', 3.05, 'fb', .1, CLAY], [1, 'api', 3.2, 'bg', .15, PALE], [1, 'dpc', 3.1, 'fb', .1, WARM]]],
  [1918, 'noucentisme', [[6, 'dpi', 3.1, 'fffbb', .2, WARM], [3, 'dsi', 3.15, 'ffbb', .24, PALE], [2, 'dpc', 3.1, 'fb', .12, PALE], [1, 'dps', 3.2, 'f', 0, PALE], [1, 'wps', 3.3, 'f', 0, PALE]]],
  [1940, 'postwar', [[4, 'dpi', 3, 'fffb', .06, PALE], [2, 'wpn', 2.9, 'f', 0, PALE], [2, 'wpi', 2.95, 'f', 0, WARM], [2, 'wbs', 3.1, 'f', 0, CLAY], [1, 'sBn', 2.9, 'f', 0, CLAY], [1, 'dsi', 3.1, 'fb', .06, PALE], [1, 'wbn', 3, 'f', 0, CLAY]]],
  [1960, 'boom', [[4, 'WpS', 3.7, 'f', 0, PALE], [4, 'WbS', 3.7, 'f', 0, CLAY], [3, 'wbs', 3.2, 'f', 0, CLAY], [2, 'Wbs', 3.6, 'f', 0, CLAY], [2, 'wps', 3.2, 'f', 0, CONC], [1, 'wpn', 3.1, 'f', 0, PALE], [1, 'wtn', 3.3, 'f', 0, CONC], [1, 'wpr', 3.2, 'f', 0, PALE]]],
  [1982, 'late', [[3, 'WbS', 3.6, 'f', 0, CLAY], [3, 'WpS', 3.6, 'f', 0, PALE], [2, 'Wbs', 3.5, 'f', 0, CLAY], [2, 'Wpr', 3.6, 'f', 0, PALE], [2, 'wtn', 3.3, 'f', 0, CONC], [1, 'gtn', 3.4, 'f', 0, COOL]]],
  [2002, 'recent', [[4, 'Wtr', 3.6, 'f', 0, COOL], [3, 'Wpr', 3.6, 'f', 0, PALE], [3, 'WpS', 3.7, 'f', 0, CONC], [2, 'wtn', 3.3, 'f', 0, CONC], [2, 'gtn', 3.4, 'f', 0, COOL], [1, 'Wbr', 3.7, 'f', 0, CLAY]]],
];
/** These quarters have colors of their own, and no photographed houses. */
const OWN = new Set([LOOK.beach, LOOK.mills, LOOK.village, LOOK.old, ...QUARTERS.flatMap(q => (q[2] ?? []).flat().map(k => LOOK[k]))]);
/** Low houses since the sixties. Older ones follow their quarter. */
const SMALL = [[3, 'wpn', 3, 'f', 0, PALE], [2, 'wbn', 3, 'f', 0, CLAY], [2, 'wps', 3.2, 'f', 0, PALE], [2, 'Wpr', 3.5, 'f', 0, PALE], [1, 'Wtn', 3.6, 'f', 0, COOL]];
export const periodOf = y => y ? PERIODS.findLastIndex(p => y >= p[0]) : -1;
/** Houses that may look alike: of the same time, or next to it in years. */
const akin = (a, b) => !a || !b || periodOf(a) === periodOf(b) || Math.abs(a - b) <= 6;
function ofPeriod(year, k, n, m, b) {
  let p = periodOf(year); const quarter = ['beach', 'village', 'old'].find(q => m.includes(q));
  if (p >= 5 && n > 3 && n < 8 && (quarter || m.includes('grid')) && hash(b, 48) < .22) p = 1; // an old front with a new house behind
  if (p < 3) return n <= 3 ? LOOK[quarter ?? 'low'] : p < 1 && quarter ? LOOK[quarter] : quarter && n < 6 ? LOOK[quarter] : PERIODS[p][2];
  if (n <= 3) return p === 3 ? LOOK.low : SMALL;
  return p === 4 && m[1] === 'up' ? LOOK.up.filter(q => q[1][2] !== 'i') : PERIODS[p][2];
}
/** The row of QUARTERS in the city's facts.js that a house goes by: its quarter's name, and for a name found twice, how far east it stands. */
const rowOf = (hood, x) => QUARTERS.find(([names, , , east = -Infinity]) => x > east && names.some(n => hood.includes(n)));
/** What a quarter was mostly built as, by its name. */
export const mix = (hood, quarters = QUARTERS) => quarters.find(([names]) => names.some(n => hood.includes(n)))[1];
/** [style, known]: style is openings-stuff-balconies, bay, floors, crown, glazed bay, colour */
export function styleOf(b, x, z, n, hood, year = 0) {
  if (SEEN[b]) return [SEEN[b], true];
  const I = Math.floor(x / 250), J = Math.floor(z / 250), l = []; for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) for (const s of near.get(i + ',' + j) ?? []) { const d = Math.hypot(s[6] - x, s[7] - z); if (d < 230 && Math.abs(s[8] - n) < 3 && akin(built.get(s), year)) l.push([d + Math.abs(s[8] - n) * 60, s]); }
  if (l.length > 4) { l.sort((p, q) => p[0] - q[0]); l.length = 5; const t = pick(l, hash(b, 11))[1], c = pick(l, hash(b, 12))[1]; return [[...t.slice(0, 5), c[0][1] === t[0][1] ? c[5] : t[5]], false]; }
  const [, m, eras] = rowOf(hood, x), own = eras?.[periodOf(year)]?.[n <= 3 ? 0 : n <= 8 ? 1 : 2]; let k = m[n <= 3 ? 0 : n <= 8 ? 1 : 2]; if (k === 'mixed') k = hash(b, 41) < .45 ? 'old' : 'mid';
  const L = own ? LOOK[own] : year ? ofPeriod(year, k, n, m, b) : LOOK[k]; let r = hash(b, 43) * L.reduce((a, q) => a + q[0], 0), q = L[0]; for (q of L) if ((r -= q[0]) < 0) break;
  return [[q[1], q[2] * (.9 + hash(b, 44) * .22), n, pick([...q[3]], hash(b, 45)), hash(b, 46) < q[4] ? 1 : 0, pick(!OWN.has(L) && coatOf(year, q[1][1]) || q[5], hash(b, 47))], false];
}
