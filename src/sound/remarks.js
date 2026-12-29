import * as FACTS from '#city/facts';
import { hot } from '../sky/season.js';
/* What a passer-by talks about besides their own affairs: the weather, a sight, a shop window, the lizard.
   A city has such lines only if it says so: REMARKS in cities/<city>/facts.js. */
const { REMARKS = {}, SIGHT_REMARKS = {}, SIGHTS = [] } = FACTS;
export const remarks = Object.fromEntries(Object.entries(REMARKS).map(([k, n]) => [k, Array.from({ length: n }, (_, i) => k + '-' + String(i + 1).padStart(2, '0'))]));

/** Lines that sound wrong in some weather. */
const WET = new Set(['ca-27', 'coast-02', 'park-01', 'terrace-04']), WARM = new Set(['chat-07']);
export const fits = (name, { rain, ground }, hour) => !((rain > .1 || ground > .25) && WET.has(name)) && !(WARM.has(name) && !hot(hour));

/** The occasion the weather offers, or null. sky: {kind, rain, ground, gust}; r: a random number. */
export function weatherTopic({ kind, rain, ground, gust }, hour, r) {
  if (kind === 'calima' || kind === 'snow') return kind;
  if (kind !== 'clear') return rain < .7 ? 'drizzle' : gust > 1 && r < .35 ? 'gust' : r < .65 ? 'downpour' : 'shelter';
  if (ground > .25) return 'after';
  return hot(hour) ? 'heat' : null;
}
/** Weather is the talk of the street when it has just changed, and less so after a few minutes. */
export const weatherShare = seconds => seconds < 60 ? .7 : seconds < 180 ? .5 : .25;

/** What there is to say about where one is, or null. q: the one who speaks. */
export function placeTopic(q, me, r) {
  if (me.travel === 'lizard') return r < .7 ? 'lizard' : null;
  if (q.stop?.kind === 'window') return r < .7 ? 'window' : null;
  const sight = SIGHTS.find(([name, x, z, wide, off]) => SIGHT_REMARKS[name] && Math.hypot(q.x - x, q.z - z) < wide + off + 15);
  return sight && r < .5 ? SIGHT_REMARKS[sight[0]] : null;
}
