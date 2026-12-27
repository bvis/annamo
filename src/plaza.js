const hash = (a, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

function pointInPoly(x, z, rings) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * Deterministic seated people on a single tile bench `[x, z, a, side]`.
 * Sits at local x = ±0.48 (clear of metalBench's center divider and inside wooden bench slats),
 * facing local -Z (`benchYaw = -a + (side > 0 ? 0 : Math.PI)`).
 */
export function benchSitters([x, z, a, side], ox, oz, rain = 0) {
  const seed = hash(ox + x, oz + z, 19);
  if (seed > .62 || rain > .2 + seed * .5) return [];
  const yaw = -a + (side > 0 ? 0 : Math.PI);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const slots = seed < .22 ? [[-.48, .13], [.48, -.13]] : [[seed < .42 ? -.46 : .46, 0]];
  const out = [];
  for (let i = 0; i < slots.length; i++) {
    const [lx, turn] = slots[i], lz = -.05;
    out.push({
      x: ox + x + lx * c + lz * s,
      z: oz + z - lx * s + lz * c,
      yaw: yaw + turn,
      seed: (hash(ox + x, oz + z, 23) + i*.47) % 1,
    });
  }
  return out;
}

/** A test for open pavement in a tile: paved, outside every building and clear of trees, tables, benches and fountains. */
export function openGround(tile) {
  const W = tile.W, things = W?.things ?? {};
  const benches = things.bench ?? [], founts = things.fount ?? [], tables = tile.tables ?? [], trees = W?.trees ?? [];

  // Precompute loose bounding boxes for units to skip pointInPoly quickly.
  const units = (W.units ?? []).map(u => {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    const outer = u.rings?.[0];
    if (!outer) return null;
    for (let i = 0; i < outer.length; i += 2) {
      const vx = outer[i], vz = outer[i + 1];
      if (vx < minX) minX = vx;
      if (vx > maxX) maxX = vx;
      if (vz < minZ) minZ = vz;
      if (vz > maxZ) maxZ = vz;
    }
    return { rings: u.rings, minX, maxX, minZ, maxZ };
  }).filter(Boolean);

  // The houses over each patch of 16 m, so that a point is held against its neighbors only.
  const near = new Map(), patch = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
  for (const u of units) for (let i = Math.floor(u.minX / 16); i <= Math.floor(u.maxX / 16); i++) for (let j = Math.floor(u.minZ / 16); j <= Math.floor(u.maxZ / 16); j++) {
    const k = i * 4096 + j; near.get(k)?.push(u) ?? near.set(k, [u]);
  }
  const inBuilding = (x, z) => {
    for (const u of near.get(patch(x, z)) ?? []) {
      if (x < u.minX || x > u.maxX || z < u.minZ || z > u.maxZ) continue;
      if (pointInPoly(x, z, u.rings)) return true;
    }
    return false;
  };

  // What stands in the way, with the room it needs, over each patch of 4 m.
  const blocked = new Map();
  for (const [x, z, r] of [...trees.map(t => [t[0], t[1], 1.6]), ...tables.map(t => [t[0], t[2], 2.2]), ...benches.map(b => [b[0], b[1], 1.7]), ...founts.map(f => [f[0], f[1], 1.5])])
    for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) {
      const k = i * 4096 + j; blocked.get(k)?.push([x, z, r]) ?? blocked.set(k, [[x, z, r]]);
    }
  const clear = (x, z) => {
    if (x < 4 || x > 396 || z < 4 || z > 396) return false;
    for (const [dx, dz] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
      if (!tile.paved(x + dx, z + dz)) return false;
    }
    for (const [u, v, r] of blocked.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)) ?? []) if (Math.hypot(u - x, v - z) < r) return false;
    return !(inBuilding(x, z) || inBuilding(x + .9, z) || inBuilding(x - .9, z) || inBuilding(x, z + .9) || inBuilding(x, z - .9));
  };

  return { clear, inBuilding };
}

/**
 * Finds deterministic open-plaza spots where pairs stand and chat, anchored near
 * fountains and benches on broad pavement and verified clear of buildings and furniture.
 */
export function plazaPairs(tile, maxPairs = 6) {
  const W = tile.W, things = W?.things ?? {};
  const benches = things.bench ?? [], founts = things.fount ?? [];
  if (!benches.length && !founts.length) return [];

  const { clear } = openGround(tile);

  const candidates = [];
  for (const [fx, fz, fa = 0] of founts) {
    const a = -fa + hash(fx, fz, 51) * Math.PI * 2;
    candidates.push([fx + Math.cos(a) * 2.6, fz + Math.sin(a) * 2.6, hash(fx, fz, 53)]);
  }
  for (const [bx, bz, ba, side] of benches) {
    const yaw = -ba + (side > 0 ? 0 : Math.PI);
    // Step 2.8 m in front of the bench (-Z local = (-sin(yaw), -cos(yaw))).
    const x = bx - Math.sin(yaw) * 2.8, z = bz - Math.cos(yaw) * 2.8;
    candidates.push([x, z, hash(bx, bz, 59)]);
  }

  const out = [];
  for (const [cx, cz, seed] of candidates) {
    if (out.length >= maxPairs) break;
    if (out.some(p => Math.hypot(p.cx - cx, p.cz - cz) < 14)) continue;
    if (!clear(cx, cz)) continue;
    const ang = seed * Math.PI * 2, sep = .54;
    const dx = Math.sin(ang) * sep, dz = Math.cos(ang) * sep;
    const x1 = cx - dx, z1 = cz - dz, x2 = cx + dx, z2 = cz + dz;
    if (!tile.paved(x1, z1) || !tile.paved(x2, z2)) continue;
    // Local -Z faces the partner: (-sin(yaw), -cos(yaw)) points toward partner.
    const yaw1 = Math.atan2(-(x2 - x1), -(z2 - z1)) + (seed - .5) * .24;
    const yaw2 = Math.atan2(-(x1 - x2), -(z1 - z2)) - (seed - .5) * .24;
    out.push({
      cx, cz, seed,
      a: { x: x1, z: z1, yaw: yaw1, seed: hash(cx, cz, 61) },
      b: { x: x2, z: z2, yaw: yaw2, seed: hash(cx, cz, 67) },
    });
  }
  return out;
}
