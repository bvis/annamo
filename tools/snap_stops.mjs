/* Buses halt where their shelter or post stands. The timetable's stop positions are often some meters off, so this moves each stop along its route to the
   nearest one the game draws on the kerb side. Usage: [CITY=name] node tools/snap_stops.mjs [--write]. Run after build_transit.py or bus_stops.py. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { chosen, worldOf } from './city.mjs';
import { Transit, point } from '../src/transit.js';
import { SHAPES } from '../src/rideLogic.js';

/** `props` are [x, z] of shelters and posts. Returns the new distances along `points` for a pattern's stops. */
export function snap(points, dist, props) {
  // The middle of a bus stands this far short of the sign, which puts it between the two front doors.
  const short = (SHAPES.bus.doors[0] + SHAPES.bus.doors[1]) / 2, end = points.at(-1)[2], out = [];
  for (const [i, s] of dist.entries()) {
    const [x, z] = point(points, s); let best = null, score = 40;
    const near = props.filter(p => Math.hypot(p[0] - x, p[1] - z) < 60);
    if (near.length) for (let t = Math.max(0, s - 40); t <= Math.min(end, s + 40); t += .5) {
      const [a, b] = point(points, t - 3), [u, v] = point(points, t + 3), l = Math.hypot(u - a, v - b) || 1, fx = (u - a) / l, fz = (v - b) / l, [px, pz] = point(points, t);
      for (const p of near) {
        const dx = p[0] - px, dz = p[1] - pz, right = fx * dz - fz * dx;
        if (Math.abs(dx * fx + dz * fz) > .26 || right < 0 || right > 16) continue;
        const q = Math.abs(t - s) + right;
        if (q < score) { score = q; best = t; }
      }
    }
    let to = best === null ? s : Math.max(0, Math.round((best - short) * 10) / 10);
    // Never past a neighbour: two stops keep their order.
    if (i && to < out[i - 1] + 5 || i + 1 < dist.length && to > dist[i + 1] - 5) to = s;
    out.push(to);
  }
  return out;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const world = worldOf(chosen()), props = [];
  for (const f of readdirSync(world)) if (/^-?\d+_-?\d+\.json$/.test(f)) for (const [k, t] of Object.entries(JSON.parse(readFileSync(new URL(f, world))))) {
    const [a, b] = k.split('_').map(v => v * 400);
    for (const s of [...t.things?.bus ?? [], ...t.things?.flag ?? []]) props.push([a + s[0] / 10, b + s[1] / 10]);
  }
  const file = new URL('buses.json', world), data = JSON.parse(readFileSync(file)), transit = new Transit(data);
  let moved = 0, total = 0;
  for (const p of data.patterns) { const next = snap(transit.paths[p[2]], p[3], props); next.forEach((s, i) => { total++; if (Math.abs(s - p[3][i]) > 1) moved++; }); p[3] = next; }
  console.log(moved, 'of', total, 'stops moved by more than a meter');
  if (process.argv.includes('--write')) writeFileSync(file, JSON.stringify(data) + '\n');
}
