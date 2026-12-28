import { METRO } from '#city/facts';
import { THREE, canvas } from '../shared/util.js';
import { ink, short, text } from './signs.js';

const DARK = '#33383d', BLACK = '#15181b', PAST = '#aab2b8', WIDE = 1536;
const word = (g, t, x, y, px, more) => text(g, t, x, y, px, { color: DARK, weight: 500, ...more });

/** The line and where it goes, at the left of each of the two screens. */
function heading(g, line, to) {
  for (const y of [0, 256]) {
    g.fillStyle = '#14171a';
    g.fillRect(0, y, 190, 256);
    g.fillStyle = line.color;
    g.fillRect(34, y + 26, 122, 88);
    text(g, line.line, 95, y + 73, line.line.length > 2 ? 44 : 60, { align: 'center', color: ink(line.color), weight: 800 });
    text(g, METRO.words.direction, 95, y + 152, 27, { align: 'center', weight: 500 });
    text(g, short(to), 95, y + 194, 30, { align: 'center', max: 176 });
  }
}
/** The upper screen: the next stop, the side to get off and the lines one can change to. */
function nextStop(g, name, next, changes) {
  word(g, next ? METRO.words.next : METRO.words.end, 230, 48, 36);
  text(g, short(next ?? name), 230, 118, 82, { color: BLACK, max: 900 });
  if (next) {
    word(g, METRO.words.side, 1500, 48, 34, { align: 'right' });
    word(g, 'Exit on the right', 1500, 92, 28, { align: 'right', color: '#5d656b' });
  }
  if (!changes.length) return;
  word(g, METRO.words.changes, 230, 200, 30);
  changes.forEach((l, i) => {
    g.fillStyle = l.color;
    g.fillRect(500 + i * 104, 172, 92, 56);
    text(g, l.line, 546 + i * 104, 202, 38, { align: 'center', color: ink(l.color), weight: 800 });
  });
}
/** The lower screen: all stops of the line, those behind in gray. */
function lineMap(g, stops, at, color) {
  const step = 1180 / Math.max(1, stops.length - 1), X = i => 236 + i * 1180 / Math.max(1, stops.length - 1), Y = 462;
  g.fillStyle = PAST;
  g.fillRect(X(0), Y - 6, X(at) - X(0), 12);
  g.fillStyle = color;
  g.fillRect(X(at), Y - 6, X(stops.length - 1) - X(at), 12);
  stops.forEach((stop, i) => {
    const now = i === at, past = i < at, tone = past ? PAST : color;
    g.fillStyle = now ? '#ffffff' : tone;
    g.strokeStyle = tone;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(X(i), Y, now ? 13 : 8, 0, 7);
    g.fill();
    g.stroke();
    g.save();
    g.translate(X(i) + 5, Y - 22);
    g.rotate(-Math.PI / 3.4);
    text(g, short(stop), 0, 0, Math.min(30, step * .72), { color: past ? '#8a9298' : BLACK, weight: now ? 800 : 500, max: 200 });
    g.restore();
  });
}

/** The screens above the doors of a train: the next stop, and where on the line one is. */
export function makeScreens(line, way) {
  const pane = canvas(WIDE, 512), map = new THREE.CanvasTexture(pane), stops = line.ways[way].stops.map(s => s[0]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  let was = '';
  function show(name, next, changes = []) {
    const key = name + next;
    if (key === was) return;
    was = key;
    const g = pane.getContext('2d');
    g.fillStyle = '#dfe6ea';
    g.fillRect(0, 0, WIDE, 512);
    heading(g, line, stops.at(-1));
    nextStop(g, name, next, changes);
    lineMap(g, stops, stops.indexOf(next ?? name), line.color);
    map.needsUpdate = true;
  }
  show(stops[0], stops[1]);
  return { map, show };
}
