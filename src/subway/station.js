/* A station drawn from its plan (plan.js) and its look (stations.js). x runs along the tracks, y is 0 on the platform. */
import { METRO } from '#city/facts';
import { THREE } from '../shared/util.js';
import { Kit } from './light.js';
import { sheet } from './signs.js';
import { doors } from './doors.js';
import { STYLES } from './platforms.js';
import { sideOf } from './net.js';
import { surfaces } from './surfaces.js';
import { drawDecks, drawThings } from './deck.js';
import { arch, drawTracks } from './tracks.js';
import { endWall, wayUp } from './ends.js';
import { drawHall } from './hall.js';
import { hangBoards, hangGates, roller, tunnels, waiting } from './fixtures.js';
const D = [1, -1];
export function build(p, lines) {
  const c = begin(p, lines), { K, M, S, rows, spec, style, group } = c;
  if (style) style.draw({ K, M, p, spec, S, rows, arch }); else drawDecks(c);
  drawTracks(c);
  for (const e of D) { endWall(c, e); for (const d of D) wayUp(c, e, d); drawHall(c, e); }
  K.under(rows, .12); if (!style) drawThings(c);
  const screens = spec.doors ? doors(K, M, p, spec.doors) : null; if (screens) group.add(screens.group);
  const seen = K.meshes(); for (const m of seen) group.add(m);
  group.add(mirrored(seen, M));
  const dig = tunnels(group, p, seen.find(m => m.material === M.cap)), boards = hangBoards(c), gates = hangGates(group, p), people = waiting(c);
  return { group, boards, gates, people, dig, roll: roller(c.belts), slide: screens?.slide, sky: group.userData.sky, dispose() {
    group.traverse(o => o.geometry?.dispose());
    for (const m of [...seen.map(m => m.material), ...(screens ? [screens.rim] : []), ...boards]) { if (!m.map?.userData?.shared) m.map?.dispose(); m.dispose?.(); }
  } };
}
/** What all parts of a station share while it is drawn. */
function begin(p, lines) {
  const { spec, line, half, edge, wall, lamp } = p, V = spec.vault, style = STYLES[spec.style], tiles = spec.floor.tone ? spec.floor : null, high = 2.1; // tiles: a floor of raised ones
  spec.at = p; spec.links = p.links; spec.exits = p.exits.map(k => ({ ...k, label: `${spec.halls?.[k.e] ?? spec.name} · ${k.kind === 'lift' ? METRO.words.lift : sideOf(-k.d * p.uz, k.d * p.ux)}` }));
  const S = sheet(line, spec, lines), M = surfaces(spec, { signs: S.map, high, style, raised: tiles, line }); if (V.pier) V.wall = wall;
  return { K: new Kit(), M, S, p, spec, V, W: wall - .15, style, tiles, high, group: new THREE.Group(), lid: spec.room.lid ?? '#d5d3cb', beam: spec.beam ?? '#6a5636', belts: [], // belts: the steps of the escalators
    rows: D.map(d => ({ along: 'x', a: -half, b: half, y: spec.tubes ?? 2.72, c: d * lamp, power: spec.power ?? 2.1, pit: edge })) };
}
/** What the polished floor shows: the station once more, upside down. The slab's own face hides it from across the tracks. */
function mirrored(seen, M) {
  const below = new THREE.Group(), not = [M.floor, M.feel, M.guide2, M.grooves, M.edge, M.tread, M.stones, M.hall, M.dark, M.cap, M.low, M.roof, M.tile, M.pane, M.guide]; below.scale.y = -1;
  for (const m of seen) if (!not.includes(m.material)) { const c = new THREE.Mesh(m.geometry, m.material); c.matrixAutoUpdate = false; c.userData.mirror = true; below.add(c); }
  return below;
}
