export const SHEET = 2048;   // the side of public/signs.webp
/** From the square's rows to plates with a place, a way to look and a cell of a sheet. */
export function placeSigns(rows, height, faces, cells) {
  const usual = [], named = [], poles = [], arms = [];
  for (const [X, Z, kind, top, ...s] of rows) {
    const x = X * .1, z = Z * .1, g = height(x, z), off = [0, .045, .1, .08, .03, .05, .03][kind];
    if (kind === 1 || kind === 5) poles.push([x, g - .1, z, 0, [1, top * .01 + .14, 1]]); else if (kind === 3 && top > 330) poles.push([x, g + 3.2, z, 0, [1, top * .01 - 3.16, 1]]);
    for (let i = 0; i < s.length; i += 3) {
      const y = g + s[i] * .01, yaw = s[i + 1] * .01, f = s[i + 2], nx = Math.sin(yaw), nz = Math.cos(yaw);
      const put = (list, [w, h, ...c], a, side = 0) => list.push([x + Math.sin(a) * off + Math.cos(a) * side, y, z + Math.cos(a) * off - Math.sin(a) * side, a, w, h, ...c]);
      if (f >= 0) { const [w, h, u, v, pw, ph] = faces[f]; put(usual, [w, h, u / SHEET, 1 - (v + ph) / SHEET, (u + pw) / SHEET, 1 - v / SHEET], yaw); if (kind === 6) arms.push([x - nx * .015, y, z - nz * .015, yaw, 1]); continue; }
      const c = cells?.[-1 - f]; if (!c) continue;
      if (c.length > 1) { put(named, c[0], yaw, .51); put(named, c[1], yaw + Math.PI, -.51); } else { const way = c.way ?? 0; put(named, c[0], yaw, kind === 3 ? way * .52 : 0); if (kind === 3 && way) arms.push([x, y, z, yaw, 1]); }
    }
  }
  return { usual, named, poles, arms };
}
