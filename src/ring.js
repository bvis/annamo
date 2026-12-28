/* Outlines on the ground as flat lists [x, z, x, z, ...]. */
/** Whether a place lies inside one. */
export const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
/** Whether it lies inside the first of several outlines and in none of the others, which are holes. */
export function within(rings, x, z) { let c = false; for (const r of rings) if (inside(r, x, z)) c = !c; return c; }
/** inside() for an outline kept as points: [[x, z], [x, z], ...]. */
export const insidePoints = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** Its area, below zero when it runs the other way round. */
export const area = r => { let a = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; };
/** It measured along its longest side: the way that side runs, and how far along (a) and across (b) each corner lies. */
export function lengthwise(r) {
  let angle = 0, longest = 0;
  for (let i = 0; i < r.length; i += 2) { const dx = r[(i + 2) % r.length] - r[i], dz = r[(i + 3) % r.length] - r[i + 1], l = Math.hypot(dx, dz); if (l > longest) { longest = l; angle = Math.atan2(dz, dx); } }
  const c = Math.cos(angle), s = Math.sin(angle), a = [], b = [];
  for (let i = 0; i < r.length; i += 2) { a.push(r[i] * c + r[i + 1] * s); b.push(-r[i] * s + r[i + 1] * c); }
  return { angle, c, s, a, b };
}
