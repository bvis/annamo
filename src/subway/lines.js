/* The metro's lines as tools/metro_lines.py wrote them: which way the tracks run, and where a station lies along them. No drawing here. */
/** The packed track as [x, z, metres so far]. */
export function rail(delta) {
  const p = []; let x = 0, z = 0, d = 0;
  for (let i = 0; i < delta.length; i += 2) { x += delta[i] / 10; z += delta[i + 1] / 10; if (i) d += Math.hypot(delta[i], delta[i + 1]) / 10; p.push([x, z, d]); }
  return p;
}
/** A place on a track and the way it runs there: [x, z, ux, uz]. */
export function along(p, d) {
  let i = 1; while (i < p.length - 1 && p[i][2] < d) i++; const a = p[i - 1], b = p[i], l = b[2] - a[2] || 1, t = (d - a[2]) / l;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
}
/** Where a station lies on a line: its middle between the two tracks, the way the first of them runs, and what the map knows of
    its platforms. x runs along the tracks and z to the right of them, so the first track is the one on the right. */
export function site(line, name) {
  const at = line.ways.map(w => { const s = w.stops.find(s => s[0] === name); return s && { spot: along(rail(w.track), s[1]), decks: s[2] ?? [] }; });
  if (!at[0] || !at[1]) return null;
  const [[ax, az, ux, uz], [bx, bz]] = at.map(a => a.spot), off = (bx - ax) * ux + (bz - az) * uz, sx = bx - off * ux, sz = bz - off * uz; // both at the same height along the line
  return { x: (ax + sx) / 2, z: (az + sz) / 2, ux, uz, gap: Math.hypot(ax - sx, az - sz), decks: at.map(a => a.decks[0] ? { half: (a.decks[0][2] - a.decks[0][1]) / 2, edge: a.decks[0][3], wide: a.decks[0][4], side: a.decks[0][0] } : null) };
}
export const inside = (q, X, Z) => { const x = X - q.x, z = Z - q.z; return [x * q.ux + z * q.uz, -x * q.uz + z * q.ux]; };
export const outside = (q, s, t) => [q.x + s * q.ux - t * q.uz, q.z + s * q.uz + t * q.ux];
