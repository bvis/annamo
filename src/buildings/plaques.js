import * as FACTS from '#city/facts';
import { THREE, canvas } from '../shared/util.js';
import { hang, plates } from '../street/signs.js';
/* Stone plates with the street's name on the corners of houses, for a city that has them: PLAQUES in its facts.js. */
export const SIZE = [.98, .56];
const PLAQUES = FACTS.PLAQUES;
const W = 196, H = 112, IN = .62; // dots, and how far from the corner the middle of a plate is
/** The street a front looks at, from a point on it: the nearest one that runs along it. `names` as in a tile: [name, lines]. */
export function streetOf(names, x, z, { dx, dz, nx, nz }, reach = 24) {
  let best = null, near = reach;
  for (const [name, lines] of names) for (const p of lines) for (let i = 0; i + 3 < p.length; i += 2) {
    const a = p[i + 2] - p[i], b = p[i + 3] - p[i + 1], l = Math.hypot(a, b); if (l < .5 || Math.abs(a * dx + b * dz) < .9 * l) continue;
    const k = Math.max(-9, Math.min(l + 9, ((x - p[i]) * a + (z - p[i + 1]) * b) / l)), X = p[i] + a / l * k - x, Z = p[i + 1] + b / l * k - z, d = Math.hypot(X, Z); // the line ends at the crossing, not at the corner
    if (d < near && X * nx + Z * nz > .8 * d) { near = d; best = name; }
  }
  return best;
}
/** Where plates go: on both sides of every corner that sticks out, one for each name. Fronts run from x, z along -dx, -dz (see raise() in city.js). */
export function placePlaques(fronts, names, hoods) {
  const out = [], key = (x, z) => Math.round(x * 5) + ',' + Math.round(z * 5), ends = new Map();
  for (const f of fronts) for (const [s, x, z] of [[0, f.x, f.z], [1, f.x - f.dx * f.len, f.z - f.dz * f.len]]) { const k = key(x, z); (ends.get(k) ?? ends.set(k, []).get(k)).push([f, s, x, z]); }
  for (const l of ends.values()) {
    if (l.length !== 2 || l[0][1] === l[1][1]) continue; const [[f, s], [g]] = l;
    const away = s ? 1 : -1; // from the corner outward along f
    if (Math.abs(f.dx * g.dx + f.dz * g.dz) > .82 || (g.nx * f.dx + g.nz * f.dz) * -away < .5) continue; // hardly a corner, or one that goes in
    const two = [];
    for (const [q, side, x, z] of l) {
      if (q.len < 2.6 || q.top < q.y + 1.2 || !hoods[q.hood]) continue; const in_ = side ? IN : -IN, X = x + q.dx * in_, Z = z + q.dz * in_, name = streetOf(names, X, Z, q); if (name) two.push({ x: X + q.nx * .035, y: q.y + .62, z: Z + q.nz * .035, yaw: Math.atan2(q.nx, q.nz), name, hood: hoods[q.hood] });
    }
    if (two.length === 2 && two[0].name !== two[1].name) out.push(...two.filter(p => !out.some(o => o.name === p.name && Math.hypot(o.x - p.x, o.z - p.z) < 9))); // elsewhere it is a bay, not a street corner
  }
  return out;
}
/** A name as it is cut into the stone: in capitals, with a number at the end as `numerals` has it. */
export const written = (name, numerals = {}) => name.replace(/ (\p{L}+)$/u, (all, n) => numerals[n] ? ' ' + numerals[n] : all).toUpperCase();
/** A name in two or three lines of about one length. */
export function lines(name) {
  const w = name.split(' ').filter(Boolean), n = name.length > 24 ? 3 : name.length > 9 ? 2 : 1; if (w.length <= n) return w;
  let best = null, least = 1e9; const cut = (i, l) => { if (l.length === n - 1) { const all = [...l, w.slice(i).join(' ')], long = Math.max(...all.map(s => s.length)); if (long < least) { least = long; best = all; } return; } for (let j = i + 1; j < w.length; j++) cut(j, [...l, w.slice(i, j).join(' ')]); }; cut(0, []); return best;
}
function paint(g, x, y, { name, hood }) {
  g.save(); g.translate(x, y); g.fillStyle = '#e9e5da'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(120,110,95,.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, H * .7); g.bezierCurveTo(W * .3, H * .5, W * .5, H * .9, W, H * .3); g.stroke(); // a vein in the marble
  g.strokeStyle = '#a39c8d'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3); g.fillStyle = '#26231f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const l = lines(written(name, PLAQUES.numerals)), px = Math.min(27, 74 / l.length); g.font = `700 ${px}px "Times New Roman", "Liberation Serif", Georgia, serif`; l.forEach((s, i) => g.fillText(s, W / 2, 50 + (i - (l.length - 1) / 2) * px * 1.06, W - 18));
  g.textAlign = 'right'; g.font = '700 13px "Times New Roman", "Liberation Serif", Georgia, serif'; g.fillText(hood, W - 9, H - 12); g.restore();
}
export function* hangPlaques(t) {
  const fronts = t.fronts; t.fronts = null; if (!PLAQUES || !fronts) return;
  const l = placePlaques(fronts, t.W.names, PLAQUES.hoods); yield; if (!l.length) return;
  const at = new Map(); for (const p of l) { const k = p.name + '#' + p.hood; if (!at.has(k)) at.set(k, [at.size, p]); } // one picture for all plates that say the same
  const cols = Math.ceil(Math.sqrt(at.size * H / W)), rows = Math.ceil(at.size / cols), w = cols * (W + 4), h = rows * (H + 4), c = canvas(w, h), g = c.getContext('2d'), cell = i => [i % cols * (W + 4) + 2, (i / cols | 0) * (H + 4) + 2];
  for (const [i, p] of at.values()) { paint(g, ...cell(i), p); if (i % 8 === 7) yield; }
  const map = new THREE.CanvasTexture(c), mat = plates(map), geos = hang(t, mat, l.map(p => { const [x, y] = cell(at.get(p.name + '#' + p.hood)[0]); return [p.x, p.y, p.z, p.yaw, ...SIZE, x / w, 1 - (y + H) / h, (x + W) / w, 1 - y / h]; }), 90, false);
  t.dropPlaques = () => { for (const q of geos) { for (const a of ['position', 'normal', 'uv']) q.deleteAttribute(a); q.setIndex(null); q.dispose(); } mat.dispose(); map.dispose(); t.dropPlaques = null; }; yield;
}
