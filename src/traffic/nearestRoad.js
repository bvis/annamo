import { clamp, lerp } from '../shared/numbers.js';

/** The place on a road nearest to (X, Z), facing along it: on the road called `name` if one is asked for,
    and on a street rather than on what runs under it. `built(x, z)` tells whether the city is built there. */
export function nearestRoad(streets, X, Z, name, built) {
  let least = 1e9, found = null;
  for (const e of streets) for (let i = 1; i < e.p.length; i++) {
    const [ax, az] = e.p[i - 1], dx = e.p[i][0] - ax, dz = e.p[i][1] - az, l = Math.hypot(dx, dz);
    if (l < (e.ys ? 1 : 9)) continue;
    const t = clamp(((X - ax) * dx + (Z - az) * dz) / l / l, .15, .85), x = ax + dx * t, z = az + dz * t;
    const wish = name && e.name === name ? -60 : e.ys ? 12 : 0;
    const cost = Math.hypot(x - X, z - Z) + (built(x, z) ? 0 : 500) + wish;
    if (cost >= least) continue;
    least = cost;
    found = { x, z, yaw: Math.atan2(dx, -dz), gy: e.ys ? lerp(e.ys[i - 1], e.ys[i], t) : undefined };
  }
  return found;
}
