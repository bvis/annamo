/* Where the traffic is. public/world/traffic.json has the vehicles a day the city counted, by street name (cities/barcelona/tools/traffic.py);
   a street without a count gets a guess by its lanes, and so does a city without counts. A city whose figures are estimates for every
   street (README, "More than one city") says under * what the streets it does not list have, by lanes. */
const GUESS = [3000, 7000, 11000], REACH = 1500; // vehicles a day with one, two, three or more lanes; how far a count holds along its street
const HOUR = .07, SPEED = 25000; // the share of a day's vehicles in a busy hour, and the metres they drive in it

export function flow(e, counts) {
  let best = REACH, n = null;
  for (const [x, z, v] of counts?.[e.name] ?? []) { const d = Math.hypot(x - e.cx, z - e.cz); if (d < best) { best = d; n = v; } }
  const guess = counts?.['*'] ?? GUESS;
  return n ?? guess[Math.min(e.lan.length, 3) - 1] ?? guess[0];
}

/** How many cars drive within `far` metres in a busy hour, where the figures cover every street. Elsewhere there is no telling: as many as there are. */
export function present(streets, counts, x, z, far) {
  if (!counts?.['*']) return Infinity;
  let n = 0; for (const e of streets) if (e.lan.length && Math.hypot(e.cx - x, e.cz - z) < far) n += e.L * e.flow / (e.pace ?? 1);
  return n * HOUR / SPEED;
}

/** One of the list, the heavier the likelier. `r` runs from 0 to 1. */
export function busiest(list, weight, r) {
  let total = 0; for (const o of list) total += weight(o);
  let left = r * total; for (const o of list) if ((left -= weight(o)) < 0) return o;
  return list.at(-1);
}

/** Draws from a long list by weight, without going through it each time. */
export function draw(list, weight) {
  const sums = new Float64Array(list.length); let total = 0;
  list.forEach((o, i) => sums[i] = total += weight(o));
  return r => { let a = 0, b = list.length - 1; const at = r * total; while (a < b) { const i = (a + b) >> 1; if (sums[i] > at) b = i; else a = i + 1; } return list[a]; };
}
