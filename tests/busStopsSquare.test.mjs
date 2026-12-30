import test from 'node:test';
import assert from 'node:assert/strict';
import { squares } from './support.mjs';

// tools/passes/clear_lanes.py turns every shelter along the street it serves. Cut corners once left them diagonal.
const T = 400, tiles = squares();
const streets = [];
for (const [name, t] of tiles) {
  const [i, j] = name.split('_').map(Number);
  for (const e of t.edges ?? []) {
    if (e[8]) continue;
    let x = i * T + e[5][0] / 10, z = j * T + e[5][1] / 10;
    for (let k = 2; k < e[5].length; k += 2) { const dx = e[5][k] / 10, dz = e[5][k + 1] / 10; streets.push([x, z, dx, dz]); x += dx; z += dz; }
  }
}
const near = (x, z) => streets.filter(([a, b, dx, dz]) => { const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t) < 25; });
const apart = (a, b) => { const d = (((a - b) % Math.PI) + Math.PI) % Math.PI; return Math.min(d, Math.PI - d); };
test('bus shelters stand along a street, not across it', () => {
  let all = 0; const skew = [];
  for (const [name, t] of tiles) {
    const [i, j] = name.split('_').map(Number);
    for (const [x, z, a] of t.things?.bus ?? []) {
      const X = i * T + x / 10, Z = j * T + z / 10, by = near(X, Z); if (!by.length) continue;
      all++; if (!by.some(([, , dx, dz]) => apart(a, Math.atan2(dz, dx)) < .18)) skew.push([Math.round(X), Math.round(Z)]);
    }
  }
  assert.ok(all > 1000, `${all} looked at`);
  assert.ok(skew.length <= 5, JSON.stringify(skew));
});
