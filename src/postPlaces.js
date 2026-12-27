/** A row of the square's file, [kind, x, z, ..., dx, dz, ...] with `n` numbers a post, as places in metres. */
export function unpack(row, n) {
  const out = []; let x = 0, z = 0;
  for (let i = 1; i + n <= row.length; i += n) { x += row[i]; z += row[i + 1]; out.push(n > 2 ? [x * .1, z * .1, row[i + 2] * .01] : [x * .1, z * .1]); }
  return out;
}
/** A stretch [x, z, x, z] as its middle, its length and the way a panel lying along x has to turn. */
export const along = ([a, b, c, d]) => ({ x: (a + c) / 2, z: (b + d) / 2, l: Math.hypot(c - a, d - b), yaw: Math.atan2(-(d - b), c - a) });
export function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
}
/** The fence round a dog area, in stretches of about two metres, with a way in at the middle of its longest side. */
export function fence(ring) {
  const sides = []; for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; sides.push([ring[i], ring[i + 1], ring[j], ring[j + 1]]); }
  const long = s => Math.hypot(s[2] - s[0], s[3] - s[1]), widest = sides.reduce((a, b) => long(b) > long(a) ? b : a), rails = []; let gate = null;
  for (const s of sides) {
    const l = long(s); if (l < .3) continue; const n = Math.max(1, Math.round(l / 2)), at = k => [s[0] + (s[2] - s[0]) * k / n, s[1] + (s[3] - s[1]) * k / n];
    for (let k = 0; k < n; k++) {
      const r = [...at(k), ...at(k + 1)];
      if (s === widest && k === n >> 1) { const m = along(r), nx = Math.sin(m.yaw), nz = Math.cos(m.yaw), out = inRing(ring, m.x + nx * .4, m.z + nz * .4) ? -1 : 1; gate = { x: r[0] + nx * out * .12, z: r[1] + nz * out * .12, yaw: out > 0 ? m.yaw : m.yaw + Math.PI }; }
      else rails.push(r);
    }
  }
  return { rails, gate };
}
