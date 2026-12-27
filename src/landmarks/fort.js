import { H } from '../land.js';
/* Montjuïc Castle as a place to walk in: outline from OpenStreetMap contributors (ODbL), no graphics here. Heights are metres above the sea. */
export const OUTLINE = [[412.5, 2019.2], [408.9, 2027.4], [283.7, 2068.9], [285.2, 2070.2], [319.1, 2100.4], [337.9, 2093.7], [364.8, 2141.3], [351.4, 2153.3], [356.2, 2175.2], [360.4, 2199.8], [487.5, 2110.2], [497.3, 2119.5], [554.9, 2097.1], [521.8, 2065.3], [505.2, 2071.8], [488.9, 2044], [468.8, 2009.3], [483.7, 1998.2], [472.5, 1955.4], [397.2, 1998.2], [394.6, 2000.4], [396, 2003.7], [412.2, 2002.3], [413.5, 2011.1]];
/** The square fort in the middle, its courtyard, and the way in: 5 m wide, through the side that looks at the outer gate. */
export const KEEP = [[491.7, 2089.9], [452.5, 2022.5], [374.2, 2058.1], [422.9, 2141.3]], PATIO = [[434.3, 2111.1], [405.8, 2062.7], [438.4, 2047.9], [463.1, 2089.7]];
const mid = (p, q, t = .5) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], LEN = Math.hypot(48.7, 83.2);
export const PASS = { x: 398.55, z: 2099.7, yaw: Math.atan2(-83.2 / LEN, 48.7 / LEN), w: 5, l: 25, h: 5.2 };
export const GATE = { a: [337.9, 2093.7], b: [364.8, 2141.3], w: 6 }, DECK = 183.9;
const at = (F, a, d) => [F.x + a * Math.cos(F.yaw) + d * Math.sin(F.yaw), F.z - a * Math.sin(F.yaw) + d * Math.cos(F.yaw)];
/** The square fort with its passage cut open: one line round the outside, in, round the courtyard and out. */
export const CUT = (() => { const e = PASS.w / 2, a = at(PASS, -e, 0), b = at(PASS, e, 0), hit = s => { const [x, z] = at(PASS, s, 0), [dx, dz] = [-Math.sin(PASS.yaw), -Math.cos(PASS.yaw)], [p, q] = PATIO, ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex, t = ((p[0] - x) * ez - (p[1] - z) * ex) / D; return [x + dx * t, z + dz * t]; };
  return [KEEP[0], KEEP[1], KEEP[2], a, hit(-e), PATIO[1], PATIO[2], PATIO[3], PATIO[0], hit(e), b, KEEP[3]]; })();
export const gate = (() => { const { a, b, w } = GATE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = w / l / 2; return [mid(a, b, .5 - k), mid(a, b, .5 + k)]; })();
/** How high the ramparts stand. The work in the south-west is lower. */
export const crest = (x, z) => x < 372 && z > 2137 ? 182 : 185.4;
const within = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** The ground within the walls was levelled: it climbs from the gate to the square fort. */
export const deck = (x, z) => { const d = Math.hypot(x - 351.3, z - 2117.5), g = H(x, z); return Math.max(g, Math.min(DECK, crest(x, z) - 1.4, Math.max(H(351.3, 2117.5), 180) + d * .14)); };
export const fort = (x, z) => x > 283 && x < 555 && z > 1955 && z < 2200 && within(OUTLINE, x, z) ? deck(x, z) : -Infinity;
export const inFort = (x, z) => within(CUT, x, z);
const split = ([a, b, c, d]) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 12); return Array.from({ length: n }, (_, i) => [a + (c - a) * i / n, b + (d - b) * i / n, a + (c - a) * (i + 1) / n, b + (d - b) * (i + 1) / n]); };
export const FORT_WALLS = [...OUTLINE.flatMap((p, i) => { const q = OUTLINE[(i + 1) % OUTLINE.length]; return p[0] === GATE.a[0] && p[1] === GATE.a[1] ? [[...p, ...gate[0]], [...gate[1], ...q]] : [[...p, ...q]]; }), ...CUT.map((p, i) => [...p, ...CUT[(i + 1) % CUT.length]])].flatMap(split);
