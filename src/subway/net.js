/* Which stations hang together: the line an entrance in the street leads to, and the passages between lines. No drawing here. */
import { HUBS } from '#city/facts';
import { TILE } from '../shared/land.js';
import { along, rail } from './lines.js';
const hub = n => HUBS[n] ?? n;
/** The other lines one can change to at a station. */
export const links = (lines, line, name) => lines.filter(l => l !== line).flatMap(l => { const s = l.ways[0].stops.find(s => hub(s[0]) === hub(name)); return s ? [{ line: l, name: s[0] }] : []; });
/** Every entrance with stairs or a lift, each with the line whose platforms lie nearest. The rest is reached through the halls. */
export function entrances(lines, metro) {
  const mid = new Map(lines.map(l => { const p = rail(l.ways[0].track); return [l, new Map(l.ways[0].stops.map(s => [s[0], along(p, s[1])]))]; }));
  return metro.flatMap(e => {
    if (e[8] !== 'stairs' && e[8] !== 'lift') return []; let best = null, d = 1e9;
    for (const l of lines) { const c = e[3].includes(l.line) && mid.get(l).get(e[2]), q = c ? Math.hypot(c[0] - e[0], c[1] - e[1]) : 1e9; if (q < d) { d = q; best = l; } } if (!best) return [];
    const x = Math.floor(e[0] / TILE) * TILE + e[5], z = Math.floor(e[1] / TILE) * TILE + e[6], yaw = e[7], w = (e[8] === 'lift' ? .95 : 2.27) + 1.3;
    return [{ line: best, name: e[2], kind: e[8], x, z, front: [x + w * Math.cos(yaw), z - w * Math.sin(yaw)], look: Math.atan2(Math.cos(yaw), Math.sin(yaw)) }];
  });
}
