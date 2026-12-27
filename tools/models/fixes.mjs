/* What each car needs beyond the general mending in polish.mjs. Lengths in metres, ahead is -z. lamp: tells a white (1) or red (2) lamp by the
   middle of a triangle; coat: what should have been painted; drop: pieces to leave out; patches: polygons laid on the body, see patch(). */
const white = c => Math.min(...c.c) > 235;
const GRILLE = [0, 90, 0, 6], HEAD = [0, 24, 0, 1], TAIL = [0, 34, 0, 2], PAINT = [255, 77, 26, 0], DARK = { m: [0, 110, 0, 0], c: [40, 40, 43] }, SIDE = Math.PI / 2, BACK = Math.PI;
const rect = (a, y, b, z) => [[a, y], [b, y], [b, z], [a, z]];
/** Height to distance, from a few measured points. */
const along = t => (_, y) => across(t, y);
const across = (t, y) => { let i = 0; while (i < t.length - 2 && y > t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
/** A torn door joint: closed with paint, and a thin straight line where the doors meet. */
const joint = (z, y0, y1, side, half = .1, sides) => [{ poly: rect(z - half, y0, z + half, y1), turn: SIDE, m: PAINT, deep: along(side.map(([y, d]) => [y, d + .005])), step: .1, sides }, { poly: rect(z - .004, y0, z + .004, y1), turn: SIDE, ...DARK, deep: along(side.map(([y, d]) => [y, d + .007])), step: .1, sides }];
export const FIXES = {
  quatre: {
    drop: (x, y, z, k) => k === 'trim' && (Math.abs(x) > .6 && z > .45 && z < .66 && y > .3 && y < .72 || Math.abs(x) > .63 && Math.abs(z) < .1 && y > .8 && y < .95 || Math.abs(x) < .2 && z > 1.6 && y > .48 && y < .69),
    patches: [{ poly: rect(0, .47, .2, .69), turn: BACK, m: PAINT, deep: along([[.45, 1.745], [.69, 1.675]]) }],
  },
};
