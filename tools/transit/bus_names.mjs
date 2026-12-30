/* Names for the bus stops, which the timetable has none for: OpenStreetMap's (ODbL), else the one on the post nearby, else the street and
   the crossing one. Usage: [CITY=name] node tools/transit/bus_names.mjs osm_stops.json [--write], with the file of tools/fetch/osm_stops.py   writes public/world/bus_names.json as [x, z, name]; run again after buses.json or the streets change. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { chosen, worldOf } from '../city.mjs';
import { Transit } from '../../src/transit/transit.js';
import { stopIndex } from '../../src/transit/rideLogic.js';
const world = worldOf(chosen()), read = f => JSON.parse(readFileSync(new URL(f, world)));
const posts = [], edges = [], CELL = 100, grid = new Map(), T = 400, tiles = new Set(read('city.json').tiles.map(t => t.join()));
for (const file of readdirSync(world)) {
  if (!/^-?\d+_-?\d+\.json$/.test(file)) continue;
  for (const [k, t] of Object.entries(read(file))) {
    const [i, j] = k.split('_').map(Number), names = new Map((t.names ?? []).map(n => [n[0], n]));
    for (const r of t.things?.flag ?? []) posts.push([r[0] / 10 + i * T, r[1] / 10 + j * T, r[3].split('#')[1]]);
    for (const e of t.edges ?? []) {
      const [, , , , name, p] = e; if (!name) continue; let x = i * T, z = j * T;
      for (let n = 0; n < p.length; n += 2) { x = i * T + p[n] / 10; z = j * T + p[n + 1] / 10; const c = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); (grid.get(c) ?? grid.set(c, []).get(c)).push([x, z, typeof name === 'string' ? name : names.get(name)?.[0]]); }
    }
  }
}
const short = n => n.replace(/^(Carrer|Avinguda|Passeig|Plaça|Ronda|Via|Gran Via|Rambla|Travessera|Passatge) (de les |dels |de la |de l'|del |de |d')?/, (m, kind) => kind === 'Carrer' ? '' : kind === 'Gran Via' ? 'Gran Via ' : kind + ' ').trim();
function corner(x, z) {
  const found = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, name] of grid.get((Math.floor(x / CELL) + i) + ',' + (Math.floor(z / CELL) + j)) ?? []) { const d = Math.hypot(a - x, b - z); if (d < 110 && name) found.push([d, name]); }
  found.sort((a, b) => a[0] - b[0]);
  const first = found[0]?.[1]; if (!first) return '';
  const cross = found.find(f => f[1] !== first)?.[1];
  return cross ? `${short(first)} - ${short(cross)}` : short(first);
}
const osm = JSON.parse(readFileSync(process.argv[2])), used = { osm: 0, post: 0, corner: 0 };
// The stop on the pavement to the right of the way the bus goes, before one across the street.
const mapped = (x, z, right) => { let best = null, d = 34; for (const [a, b, name] of osm) { if (Math.abs(a - x) > 34 || Math.abs(b - z) > 34) continue; const l = Math.hypot(a - x, b - z) + ((a - x) * right[0] + (b - z) * right[1] < 0 ? 9 : 0); if (l < d) { d = l; best = name; } } return best; };
const names = (x, z, right) => { const found = mapped(x, z, right); if (found) { used.osm++; return found; } let best = null, d = 22; for (const p of posts) { const l = Math.hypot(p[0] - x, p[1] - z); if (l < d && p[2]) { d = l; best = p[2]; } } if (best) used.post++; else used.corner++; return best ?? corner(x, z); };
const { stops } = stopIndex(new Transit(read('buses.json')), names, (x, z) => tiles.has(Math.floor(x / T) + ',' + Math.floor(z / T)));
const out = stops.map(s => [Math.round(s.x), Math.round(s.z), s.name]);
console.log(used, out.length, 'stops,', out.filter(s => !s[2]).length, 'without a name', out.slice(0, 6));
if (process.argv.includes('--write')) writeFileSync(new URL('bus_names.json', world), JSON.stringify(out) + '\n');
