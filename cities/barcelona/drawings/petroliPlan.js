/* The Pont del Petroli in Badalona: where one walks and what holds one back. No graphics here. The axis and the width come from OpenStreetMap,
   the round platform from the town's description of its restoration of 2026: 13 m across, with a hole of 4.2 m in the middle. */
export const PIER = { a: [7141.4, -6591.9], c: [7344.6, -6462.3], half: 1.6, y: 4.55, R: 6.5, r: 2.1 };
const L = Math.hypot(PIER.c[0] - PIER.a[0], PIER.c[1] - PIER.a[1]), ux = (PIER.c[0] - PIER.a[0]) / L, uz = (PIER.c[1] - PIER.a[1]) / L;
/** The middle of the platform; z runs out to sea, x across. */
export const HEAD = { x: PIER.c[0], z: PIER.c[1], yaw: Math.atan2(ux, uz) };
export const LONG = L;
/** Where the deck meets the ring. */
export const MOUTH = Math.sqrt(PIER.R ** 2 - PIER.half ** 2);
const at = (s, d) => [PIER.a[0] + ux * s - uz * d, PIER.a[1] + uz * s + ux * d];
/** The deck of the pier, or -Infinity. `y`: whoever stands well below it is on the beach or in a boat. */
export function pier(x, z, y) {
  if (x < 7134 || x > 7352 || z < -6599 || z > -6455 || y !== undefined && y < PIER.y - 1.6) return -Infinity;
  const X = x - PIER.a[0], Z = z - PIER.a[1], s = X * ux + Z * uz, d = Z * ux - X * uz, far = Math.hypot(x - PIER.c[0], z - PIER.c[1]);
  return s > -1 && s < L - MOUTH + .2 && Math.abs(d) < PIER.half || far < PIER.R && far > PIER.r - .1 ? PIER.y : -Infinity;
}
/** The line of the railings, on both sides from `from` metres on, round the platform and round its hole: [[x, z], ...] each. */
export function rails(from = 3.5) {
  const e = PIER.half - .06, open = Math.asin(PIER.half / PIER.R), n = 36, ring = (r, a0, a1, m) => Array.from({ length: m + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / m; return at(L - Math.cos(a) * r, Math.sin(a) * r); });
  return [...[-e, e].map(d => Array.from({ length: 16 }, (_, i) => at(from + (L - MOUTH - from) * i / 15, d))), ring(PIER.R - .08, open, Math.PI * 2 - open, n), ring(PIER.r + .06, 0, Math.PI * 2, 18)];
}
export const PIER_WALLS = rails().flatMap(l => l.slice(1).map((p, i) => Object.assign([...l[i], ...p], { lo: PIER.y - .4, hi: PIER.y + 1.1 })));
