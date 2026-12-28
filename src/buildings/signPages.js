/* Pack a tile's shop lettering into <= 1 MB pages so warm() never stalls on a 6 MB single-frame GPU upload. */

/** Plan lettering atlas pages for a tile's sign rows: [[x, y, z, ...], ...]. */
export function planSignPages(rows, phone = false, maxBytes = 1e6) {
  if (!rows.length) return [];
  const baseSide = phone ? 190 : 280;
  const baseHeight = baseSide / 5;
  const perPage = Math.max(16, Math.floor(maxBytes / (baseSide * baseHeight)));
  const makePage = chunk => {
    const cols = Math.max(1, Math.ceil(Math.sqrt(chunk.length / 5)));
    const side = Math.min(baseSide, 5 * Math.floor(4096 / (cols * 5)));
    const height = side / 5;
    const lines = Math.ceil(chunk.length / cols);
    return { rows: chunk, cols, lines, side, height, width: cols * side, pixelHeight: lines * height };
  };
  if (rows.length <= perPage) return [makePage(rows)];
  // Group dense tiles by 200 m quadrant so each page is spatially local for frustum culling.
  const quads = [[], [], [], []];
  for (const r of rows) quads[(r[0] > 200 ? 1 : 0) + (r[2] > 200 ? 2 : 0)].push(r);
  const pages = [];
  for (const q of quads) {
    for (let i = 0; i < q.length; i += perPage) pages.push(makePage(q.slice(i, i + perPage)));
  }
  return pages;
}
