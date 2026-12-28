import { WORDS } from '#city/facts';
import { THREE, canvas, merge, box, rod } from '../shared/util.js';
import { plates, hang } from '../street/signs.js';
import { WIDE, HIGH, SIZE, sheet, placeStops } from './stopPlaces.js';
/* Bus stops without a shelter: a grey post with a sign on the side away from the road, readable both ways, and a case with the timetable below it.
   Each sign has the stop's own code, name and lines (tools/bus_stops.py). The signs of a square share one sheet. */
const grey = '#74797d', red = '#d2232a', ink = '#17181a';
const lineColor = l => /^H\d/.test(l) ? '#1f4694' : /^V\d/.test(l) ? '#5a9a3b' : /^D\d/.test(l) ? '#7d3f8c' : /^N\d/.test(l) ? '#20264d' : red;
let post = null;
export function stopPost() {
  const steel = '#6b7175';
  return merge([rod([0, -.1, 0], [0, 3.28, 0], .042, steel, .042, 10), rod([0, 0, 0], [0, .03, 0], .085, '#565b5e', .085, 10),
    box(.016, SIZE[1] + .012, SIZE[0] + .012, 0, 2.72, SIZE[0] / 2 + .05, '#8d9296'), box(.05, .05, .05, 0, 3.1, .05, steel), box(.05, .05, .05, 0, 2.34, .05, steel),
    box(.05, .86, .4, 0, 1.55, .24, '#8d9296'), box(.056, .76, .34, 0, 1.55, .24, '#eceae3'), ...[0, 1, 2, 3, 4, 5].map(i => box(.058, .018, .27, 0, 1.78 - i * .085, .24, i ? '#9aa0a3' : red))]);
}
function paint(g, x, y, text) {
  const [code, name, lines] = text.split('#'), W = WIDE, H = HIGH, fit = (t, cx, cy, px, max, col, align = 'center', b = 700) => { g.font = `${b} ${px}px Arial, Helvetica, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, cx, cy, max); };
  const fill = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  g.save(); g.translate(x, y);
  fill('#f4f4f1', 0, 0, W, H); fill(grey, 0, 0, W, 48);
  if (code) { fit(WORDS.stopCode, 9, 12, 11, 90, '#fff', 'left', 400); fit(code, 9, 32, 24, 100, '#fff', 'left'); }
  g.fillStyle = red; g.beginPath(); g.arc(W - 30, 24, 18, 0, 7); g.fill(); fit('BUS', W - 30, 25, 14, 30, '#fff');
  // the bus from the front
  g.fillStyle = ink; g.beginPath(); g.roundRect(W / 2 - 30, 62, 60, 62, 8); g.fill(); g.fillRect(W / 2 - 24, 120, 11, 12); g.fillRect(W / 2 + 13, 120, 11, 12); g.fillRect(W / 2 - 36, 78, 5, 18); g.fillRect(W / 2 + 31, 78, 5, 18);
  fill('#f4f4f1', W / 2 - 18, 67, 36, 7); fill('#f4f4f1', W / 2 - 24, 79, 48, 26); g.fillStyle = '#f4f4f1'; for (const s of [-20, 20]) { g.beginPath(); g.arc(W / 2 + s, 114, 3.4, 0, 7); g.fill(); }
  const [a, ...rest] = name.split(' - '), b = rest.join(' - '); if (b) { fit(a, W / 2, 147, 17, W - 14, ink); fit(b, W / 2, 167, 17, W - 14, ink); } else fit(a, W / 2, 157, 17, W - 14, ink);
  // a grid of lines, at least two rows of three
  const L = lines ? lines.split(' ') : [], rows = Math.max(2, Math.ceil(L.length / 3)), top = 182, h = 74 / rows, w = W / 3; fill(grey, 0, top - 3, W, 80);
  for (let i = 0; i < rows * 3; i++) { const X = i % 3 * w + 2, Y = top + (i / 3 | 0) * h; fill(L[i] ? lineColor(L[i]) : '#f4f4f1', X, Y, w - 4, h - 3); if (L[i]) fit(L[i], X + w / 2 - 2, Y + h / 2 - .5, Math.min(22, h * .72), w - 10, '#fff'); }
  fill(red, 0, 259, W, H - 259); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(28, 282, 13, 0, 7); g.stroke(); fit('B', 28, 283, 17, 20, '#fff'); fit(WORDS.stopFoot, 50, 282, 15, W - 58, '#fff', 'left');
  g.restore();
}
export function* setStops(t, hi) {
  const rows = t.W.things.flag; if (!rows.length) return;
  post ??= [stopPost(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 }), { far: 170, cell: 100 }];
  const s = sheet(rows.length), c = canvas(s.w, s.h), g = c.getContext('2d'); let n = 0;
  for (const [x, y] of s.at) { paint(g, x, y, rows[n][3]); if (++n % 4 === 0) yield; }
  const { posts, faces } = placeStops(rows, (x, z) => t.height(x, z), s); t.many(post, posts); yield;
  const map = new THREE.CanvasTexture(c), mat = plates(map), geos = hang(t, mat, faces, 110, hi);
  t.dropStops = () => { for (const q of geos) { for (const a of ['position', 'normal', 'uv']) q.deleteAttribute(a); q.setIndex(null); q.dispose(); } mat.dispose(); map.dispose(); t.dropStops = null; };
}
