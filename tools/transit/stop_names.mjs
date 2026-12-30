/* The names of the stops to record, each once. Tier 1: trams and the H, V, D and X bus lines; tier 2: also the other red TMB lines.
   The yellow lines of the other operator and the blue airport buses have none. Another city has no tiers: all its stops, the busiest first. */
import { readFileSync } from 'node:fs';
import { clip } from '../../src/subway/voice.js';
import { Transit } from '../../src/transit/transit.js';
import { HOME, worldOf } from '../city.mjs';
import { namer, stopIndex, tidy } from '../../src/transit/rideLogic.js';
export function stopNames(tier = 1, city = HOME) {
  const read = f => JSON.parse(readFileSync(new URL(f, worldOf(city))));
  const tiles = new Set(read('city.json').tiles.map(t => t.join())), open = (x, z) => tiles.has(Math.floor(x / 400) + ',' + Math.floor(z / 400));
  const names = namer(read('bus_names.json')), bus = stopIndex(new Transit(read('buses.json')), names, open).stops, tram = new Transit(read('tram.json'));
  const served = test => { const lines = read('buses.json').patterns; return bus.filter(s => s.refs.some(([p]) => lines[p][0] === 'tmb' && test(lines[p][1]))).map(s => s.name); };
  const trams = stopIndex(tram, names, open).stops.map(s => tidy(s.name));
  const busiest = () => [...bus].sort((a, b) => b.lines.size - a.lines.size).map(s => s.name);
  const list = city !== HOME ? [...trams, ...busiest()] : [...trams, ...served(n => /^[HVDX]\d/.test(n)), ...tier > 1 ? served(n => /^\d+$/.test(n)) : []];
  return [...new Map(list.filter(clip).map(n => [clip(n), n])).values()];
}
