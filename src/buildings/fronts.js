import { hash, pick } from '../shared/hash.js';
import * as FACTS from '#city/facts';
/* How the front of a house is composed: which bays share a balcony, where the glazed bays rise, what frames the windows.
   Real fronts are not one window repeated. They are symmetrical and follow the custom of their time:
   - Until the war: the long balcony is on the main floor, or joins the middle windows; balconies get shallower towards the top;
     mouldings run along the floors, and dressed stone marks the corners.
   - Since the fifties: loggias take turns with plain windows, the edges of the slabs show in brick walls, piers run up the front.
   Everything of one house follows from its number, so all its walls agree, and it keeps to one color of awning.
   Openings and balconies as in tools/world/facades.md. Houses read from photographs keep the balconies and openings that were read. */
const mirror = (n, on) => Array.from({ length: n }, (_, j) => on(Math.min(j, n - 1 - j)));
/** Neighbours in a list that are alike, as [first, past the last, what]. */
export const runsOf = l => { const o = []; l.forEach((v, i) => { const e = o.at(-1); if (e && e[2] === v) e[1]++; else o.push([i, i + 1, v]); }); return o; };
/** Awnings of flats: the faded canvas one sees, one color a house. */
export const CANVAS = ['#667158', '#b39f74', '#8c8d84', '#a07a5a'];

/* A city's own rules for its older houses, for those not read from photographs:
   kin: which openings a look may take turns with; floors: by the opening of a house, those of its first floor, the ones between and the last;
   doors: what an opening is where one steps out on a balcony; balcony, second: how many houses without balconies have one in the middle after
   all, and how many of these another above it; courses, quoins: how many have them; eaves: how far the cornice stands out, in metres. */
/** look: {open, balc, trib, old, stuff, known}; period as in quarters.js, -1 if unknown.
    rects: [first bay, past the last, first floor, past the last, opening]; balconies: a list a floor of [first bay, past the last, kind, share of the depth];
    glazed: the bays with a glazed column; heads: a floor's openings have a moulding above; the rest is on or off. */
export function compose(b, look, bays, floors, period = -1, rules = FACTS.FRONTS) {
  const { open, balc, trib, old, known } = look, r = k => hash(b, 60 + k), all = [[0, bays, 0, floors, open]];
  const o = { rects: all, balconies: [], glazed: [], heads: Array(floors).fill(false), courses: false, quoins: false, slabs: false, piers: [], canvas: null };
  const middle = (bays - 1) / 2 | 0, tall = trib > 1 ? Math.min(trib, floors) : Math.max(1, floors - 1);
  if (trib) o.glazed = !known && bays > 5 && r(1) < .5 ? [1, bays - 2] : [middle];
  const taken = (f, j) => f < tall && o.glazed.includes(j);
  // what a floor would have by its code alone, cut where a glazed bay stands
  const cut = (f, spans) => { const l = []; for (const [a, e, k, d = 1] of spans) { let s = a; for (let j = a; j <= e; j++) if (j === e || taken(f, j)) { if (j > s) l.push([s, j, k, d]); s = j + 1; } } return l; };
  const each = (k, d = 1, on = () => true) => Array.from({ length: bays }, (_, j) => j).filter(on).map(j => [j, j + 1, k, d]);
  const usual = f => balc === 'n' ? [] : 'cSr'.includes(balc) ? [[0, bays, balc]] : balc === 'm' ? each('m', 1, j => !((j + (bays >> 1)) % 2)) : each(balc === 's' && old ? f ? 'i' : 'u' : balc);

  if (old && rules && !known) {
    const n = bays % 2 ? 1 : 2, low = (bays - n) / 2, own = rules.floors[open], out = balc === 'n' && low >= 1 && floors > 1 && r(2) < rules.balcony ? r(3) < rules.second && floors > 2 ? 2 : 1 : 0;
    for (let f = 0; f < floors; f++) o.balconies.push(cut(f, f < out ? [[low, low + n, 'c', 1]] : usual(f)));
    if (own) o.rects = o.balconies.flatMap((l, f) => { const at = own[!f ? 0 : f < floors - 1 ? 1 : 2]; return runsOf(Array.from({ length: bays }, (_, j) => l.some(([a, e]) => j >= a && j < e) ? rules.doors[at] : at)).map(([a, e, k]) => [a, e, f, f + 1, k]); });
    o.courses = r(5) < rules.courses; o.quoins = r(6) < rules.quoins; return o;
  }
  if (old) {
    const scheme = known || balc !== 'i' || bays < 2 ? 0 : r(2) < .28 ? 0 : r(2) < .56 ? 1 : r(2) < .8 ? 2 : 3, joined = bays % 2 ? 3 : 2, low = (bays - joined) / 2;
    const flat = !known && floors > 3 && balc === 'i' && r(3) < .4; // the top floor has a railing in front of the window and nothing to stand on
    for (let f = 0; f < floors; f++) {
      let l = usual(f);
      if (scheme & 1 && !f) l = [[0, bays, 'c', 1]];
      else if (scheme & 2 && low >= 1) l = [...each('i', 1, j => j < low || j >= low + joined), [low, low + joined, 'c', 1]].sort((p, q) => p[0] - q[0]);
      if (flat && f === floors - 1) l = each('i', .3);
      o.balconies.push(cut(f, l));
    }
    const arched = 'aA'.includes(open), rich = look.stuff === 2 || period === 1 || period === 2;
    if (!arched && open !== 'o') { const h = r(4); o.heads = o.heads.map((_, f) => h < (rich ? .45 : .2) ? true : h < (rich ? .75 : .45) ? !f : false); }
    o.courses = r(5) < (rich ? .65 : .35); o.quoins = r(6) < (look.stuff === 1 ? .15 : rich ? .5 : .25);
    if (!known && 'dDG'.includes(open) && period === 1 && floors > 2 && r(7) < .16) o.rects = [[0, bays, 0, 1, 'a'], [0, bays, 1, floors, open]], o.heads[0] = false;
    return o;
  }
  // Loggias beside plain windows. Bands of glass and houses with balconies from end to end stay as they are.
  const wide = 'WU'.includes(open), house = 'wsRP'.includes(open) || !!rules?.kin.w.includes(open);
  let loggia = null;
  if (!known && bays > 2 && 'Ssr'.includes(balc) && (wide || house) && r(2) < (wide ? .55 : .6)) {
    const k = r(8); loggia = mirror(bays, i => k < .45 ? i % 2 === 0 : k < .75 ? i === 0 || bays > 6 && i === 3 : i > 0);
    if (loggia.every(Boolean)) loggia = null;
  }
  if (loggia) {
    const window = wide ? rules ? rules.kin.w[r(9) * rules.kin.w.length | 0] : pick(['w', 'R', 'P'], r(9)) : open, door = wide ? open : 'W';
    o.rects = runsOf(loggia).map(([a, e, on]) => [a, e, 0, floors, on ? door : window]);
    for (let f = 0; f < floors; f++) o.balconies.push(cut(f, runsOf(loggia).filter(q => q[2]).map(([a, e]) => [a, e, balc])));
  } else for (let f = 0; f < floors; f++) o.balconies.push(cut(f, usual(f)));
  if (period >= 3 || period < 0) {
    o.slabs = look.stuff === 1 && floors > 2 && r(5) < .5;
    if ((loggia || !'cSr'.includes(balc)) && floors > 2 && bays > 1 && r(6) < ('g'.includes(open) ? .45 : .28)) o.piers = loggia ? runsOf(loggia).slice(1).map(q => q[0]) : Array.from({ length: bays + 1 }, (_, j) => j);
    if ('Ssr'.includes(balc) && r(10) < .36) o.canvas = pick(CANVAS, r(11));
  }
  return o;
}
/** Shades of the blinds let down over a railing: green, wood, sand and faded white, one color a house. */
export const PERSIANAS = ['#64765c', '#64765c', '#90795a', '#b5a583', '#cbc7b8'];
/** What a house adds to its front besides its openings: \`rates\` is DRESS in a city's facts.js, the share of houses that have each.
    surround: a painted band round the openings. sgraffito: a pattern scratched in the plaster, on old houses of plaster only.
    persiana: the color of the blinds hung over balcony railings, or null. A house read from a photograph is left as it was read. */
export function dress(b, look, period = -1, rates) {
  const o = { surround: false, sgraffito: false, persiana: null }, r = k => hash(b, 80 + k);
  if (!rates || look.known) return o;
  if (look.old && look.stuff === 0 && r(1) < rates.sgraffito) o.sgraffito = true;
  if (r(2) < (look.old ? rates.surround : rates.surround / 2)) o.surround = true;
  if (r(3) < (look.old ? rates.persiana : period === 3 ? rates.persiana / 2 : 0)) o.persiana = pick(PERSIANAS, r(4));
  return o;
}
