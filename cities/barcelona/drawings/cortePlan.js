/* El Corte Inglés on Plaça de Catalunya. Outline from the city's map; heights and windows measured in two street photographs, whose cameras
   were worked out from that outline. Both put a storey at 3.9 m and agree on every row of windows. No graphics here. */
export const STORE = 4184755, PROW = 1820727, CANOPY = 8796186; // its numbers on the map: the body, the round end by the Ronda, the canopy
/** The foot of the walls, from the Ronda de Sant Pere round the plaza to Carrer de Fontanella; the street is on the right-hand side. */
export const FACE = [[891, -705.8], [820.5, -670.4], [818.7, -669.1], [816.1, -666.6], [814.1, -663.2], [813.4, -661.4], [812.9, -659.4], [812.7, -657.4], [812.7, -655.4], [812.9, -653.5], [814.1, -649.9], [816.2, -646.5], [845.1, -615.7], [853.4, -606.8], [870.1, -589], [874.5, -586.4], [878, -585.4], [881.5, -585.1], [885.8, -585.7], [890.1, -587.7], [893, -590], [894.5, -591.8], [906.9, -611], [916.8, -626.2]];
/** The two upper parts that stand back from it: the restaurant floor over the Ronda, and the louvers over Fontanella. */
export const UPPER = [[836, -675.5], [831.5, -673.2], [822.7, -668.5], [820, -666.3], [818.3, -664.3], [817.1, -661.9], [816.3, -659.4], [816, -657.3], [816.1, -654.7], [816.7, -652.1], [817.7, -649.6], [819.2, -647.4], [824.6, -641.7], [846.8, -617.2]];
export const LOUVERS = [[853.9, -607.3], [859.7, -601.3], [869.8, -590.7], [871.4, -589.2], [873.7, -587.6], [875.8, -586.7], [878.5, -586], [880.7, -585.8], [884, -586.1], [886.7, -586.8], [889.2, -588.1], [891.9, -590.1], [893.7, -592.2], [895.2, -594.9], [896.3, -598.2], [896.6, -601], [896.5, -603.2], [896.2, -604.9], [895.7, -606.6], [894.8, -608.6], [893.6, -610.6], [892.2, -612.3], [889.3, -614.7]];
/** A line to walk along: metres from its start (or from point `zero`), and `out` metres towards the street. */
export class Way {
  constructor(points, zero = 0) {
    this.p = points; const n = points.length, l = [], N = []; this.s = [0];
    for (let i = 0; i + 1 < n; i++) { const [a, b] = points[i], [c, d] = points[i + 1], k = Math.hypot(c - a, d - b); l.push([(c - a) / k, (d - b) / k]); this.s.push(this.s[i] + k); }
    const z = this.s[zero]; this.s = this.s.map(v => v - z);
    for (let i = 0; i < n; i++) { const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 2, i)], x = -(a[1] + b[1]), y = a[0] + b[0], k = 2 / (x * x + y * y); N.push([x * k, y * k]); } // mitred, so that offsets keep their distance
    this.dir = l; this.n = N;
  }
  get from() { return this.s[0]; }
  get to() { return this.s.at(-1); }
  leg(s) { let i = 0; while (i < this.dir.length - 1 && s >= this.s[i + 1]) i++; return i; }
  at(s, out = 0, i = this.leg(s)) { const t = (s - this.s[i]) / (this.s[i + 1] - this.s[i]), a = this.p[i], b = this.p[i + 1], m = this.n[i], n = this.n[i + 1]; return [a[0] + (b[0] - a[0]) * t + (m[0] + (n[0] - m[0]) * t) * out, a[1] + (b[1] - a[1]) * t + (m[1] + (n[1] - m[1]) * t) * out]; }
  /** Pieces between two places, cut at the corners and at every `step` metres from the first: [start, end, leg]. */
  cuts(a, b, step = 1e9) { const o = []; let s = a; while (s < b - 1e-6) { const i = this.leg(s + 1e-6), e = Math.min(b, i < this.dir.length - 1 ? this.s[i + 1] : b, a + (Math.floor((s - a) / step + 1e-6) + 1) * step); if (e - s > .01) o.push([s, e, i]); s = e; } return o; }
}
export const face = new Way(FACE, 11); // counted from where the round end meets the plaza
/** Height of the wall over the street, from place to place. */
export const TOPS = [[face.from, -64, 20.6], [-64, -39, 23.7], [-39, 15.4, 31.3], [15.4, face.s[12], 35.1], [face.s[12], face.s[13], 44.1], [face.s[13], 73.5, 30.4], [73.5, 77, 22.5], [77, face.s[22], 18.5]];
export const STOREY = 3.92, FIRST = 30.1, SLIT = [.72, 2.55]; // the head of the topmost row of windows, and how wide and high they are
/** Windows: where, and in which rows, counted from the top. From the photographs between -21 and 85; round the corners an estimate after the same pattern. */
export const WINDOWS = [[-21, 1, 6], [-17, 1, 6], [-13.9, 1, 6], [-11.5, 2, 6], [-7.9, 1, 6], [-3.8, 2, 7], [6.3, 2, 7], [9.2, 2, 7], [16.6, 2, 3], [19.4, 3, 4], [27.5, 2, 2], [35.2, 3, 3], [39.7, 3, 3], [42.9, 2, 3], [42.9, 7, 7], [50.7, 1, 3], [55.7, 2, 7], [61.5, 2, 7], [64.6, 3, 6], [68, 4, 4], [69.7, 5, 7], [76, 7, 7], [81, 5, 7], [85, 6, 7],
  [-26, 1, 6], [-33, 2, 7], [-47, 3, 7], [-53, 4, 7], [-60, 3, 7], [-70, 4, 7], [-79, 4, 7], [-87, 5, 7], [-95, 4, 7], [-102, 5, 7], [100, 5, 7], [107, 6, 7], [114, 5, 7], [122, 5, 7]].flatMap(([s, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => [s, FIRST - STOREY * (a + i - 1)]));
/** Nobody walks through the shop windows under the canopy. */
export const STORE_WALLS = face.cuts(face.from, face.to, 12).map(([a, b, i]) => [...face.at(a, 0, i), ...face.at(b, 0, i)]);
