// Pilot and wing as one mass. Speeds are relative to the air, in m/s.
const gravity = 9.81, trim = 12, glideAngle = -Math.atan(.1);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/** Check terrain ahead in the direction of the run. A bridge, a kerb, or a
 * single cliff sample followed by level ground doesn't make a launch site. */
export function downhill(p, terrain, open) {
  const dx = Math.sin(p.yaw), dz = -Math.cos(p.yaw), top = terrain(p.x, p.z);
  if (!open(p.x,p.z) || !Number.isFinite(p.y) || Math.abs(p.y - top) > 2) return false;
  for (const [distance, drop] of [[8, .6], [25, 4], [60, 12], [140, 27]]) {
    const x = p.x + distance * dx, z = p.z + distance * dz;
    if (!open(x, z) || top - terrain(x, z) < drop) return false;
  }
  return true;
}

/** Pick a downhill heading for a map click using only the terrain grid.
 * Detailed walls and decks become available once the destination loads. */
export function slopeHeading(x, z, terrain, open) {
  if (!open(x,z)) return null;
  const y = terrain(x,z);
  let best = null, steepest = 0;
  for (let i = 0; i < 32; i++) {
    const yaw = i * Math.PI / 16;
    if (!downhill({ x, y, z, yaw }, terrain, open)) continue;
    const drop = y - terrain(x + 60 * Math.sin(yaw), z - 60 * Math.cos(yaw));
    if (drop > steepest) { best = yaw; steepest = drop; }
  }
  return best;
}

/** Bounded columns of warm air in sunshine. Their centres stay put so a
 * pilot can circle in one, and their lift fades at both ends. */
export function thermal(x, z, height, hour, rain) {
  if (height < 15 || height > 650 || hour < 7 || hour > 19) return 0;
  const dx = x - Math.round(x / 590) * 590;
  const dz = z - Math.round((z - 250) / 590) * 590 - 250;
  const core = Math.max(0, 1 - (dx * dx + dz * dz) / 12544);
  const sun = Math.sin((hour - 7) * Math.PI / 12) * (1 - rain);
  return 3.8 * sun * core ** 2 * Math.min(1, (height - 15) / 35, (650 - height) / 150);
}

export class Glide {
  speed = 10;
  angle = .16;
  bank = 0;
  stalled = false;

  /** Positive pitch input pulls up. Lift bends the velocity vector, drag
   * removes energy, and gravity trades altitude for airspeed. */
  step(p, dt, turn, pitch, windX = 0, windZ = 0, up = 0) {
    for (let left = dt; left > 1e-8;) {
      const t = Math.min(left, 1 / 120);
      left -= t;
      this.bank += (.93 * turn - this.bank) * (1 - Math.exp(-3.5 * t));
      const v = this.speed, a = this.angle;
      const weight = gravity * Math.cos(a);
      // Trim toward a 10:1 glide. Pulling hard at low speed exceeds
      // maximum lift, and the nose drops until airspeed recovers.
      const demand = weight + 1.35 * (v - trim) + pitch * 7 - 14 * (a - glideAngle);
      if (v < 8.5 && pitch > .45) this.stalled = true;
      if (v > 10 || pitch < .15) this.stalled = false;
      const lift = clamp(demand, 0, v * v * (this.stalled ? .046 : .137));
      const drag = .0034 * v * v + .73 * (lift / v) ** 2;
      const acceleration = -gravity * Math.sin(a) - drag;
      this.speed = Math.max(1, v + t * acceleration);
      this.angle = clamp(a + t * (lift * Math.cos(this.bank) - weight) / v, -1.35, 1.1);
      p.yaw += t * lift * Math.sin(this.bank) / Math.max(3, v * Math.cos(a));
      const forward = this.speed * Math.cos(this.angle);
      p.vy = this.speed * Math.sin(this.angle) + up;
      p.x += (forward * Math.sin(p.yaw) + windX) * t;
      p.z += (-forward * Math.cos(p.yaw) + windZ) * t;
      p.y += p.vy * t;
    }
    p.v = this.speed;
    p.lean = this.bank;
    p.pitch = this.angle + .1 + .09 * pitch;
  }
}
