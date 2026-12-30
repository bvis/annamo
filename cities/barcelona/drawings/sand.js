import { Work, box, drum, rod, THREE, tint } from '../../../src/landmarks/kit.js';
import { insidePoints } from '../../../src/shared/ring.js';
import { hash } from '../../../src/shared/hash.js';
import { inTile } from './gorgSouthPlan.js';
import { CAMPS, COURTS, PLANKS, POST, SHOWERS, TOILETS, near } from './sandPlan.js';
/* What stands and who sits on the beaches of Badalona. What a beach here has follows Volta (github.com/jcllobet/volta, MIT, (c) 2026 jcllobet);
   drawn anew, sizes by eye. */
const STEEL = '#b9bebf', WHITE = '#eceeeb', RED = '#c8472a', WOOD = ['#9a8262', '#a58d6c', '#8d7657', '#b09a7a'], CLOTH = ['#d8d2c0', '#c8553d', '#3f7fa3', '#e0b04a', '#5f9184', '#e9e6dc'];
/** The sand of a tile as a test in the city's metres. */
function sandOf(t) {
  const list = (t.W.green ?? []).filter(([c]) => c === 'beach').map(([, p]) => p.map(r => { const o = []; let x = 0, z = 0; for (let i = 0; i < r.length - 1; i += 2) o.push([t.ox + (x += r[i]) / 10, t.oz + (z += r[i + 1]) / 10]); return o; }));
  return (x, z) => list.some(p => p.filter(r => insidePoints(r, x, z)).length % 2);
}
const shower = () => { const P = [box(2.6, .1, 2.6, 0, .05, 0, '#9b968a'), drum(.08, .07, 2.3, 0, .1, 0, STEEL, 10), drum(.085, .085, .2, 0, 1.6, 0, '#1b4c9a', 10)];
  for (let i = 0; i < 12; i++) P.push(box(.17, .04, 2.3, -1.1 + i * .2, .12, 0, ['#5b4a38', '#64523e', '#524232'][i % 3]));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .8, c = Math.cos(a), s = Math.sin(a); P.push(rod([0, 2.2, 0], [c * .42, 2.3, s * .42], .018, STEEL, .018, 4), drum(.075, .03, .06, c * .43, 2.23, s * .43, STEEL, 8), rod([c * .08, .5, s * .08], [c * .2, .44, s * .2], .014, STEEL, .014, 4)); } return P; };
const bins = () => [['#d9a514', '#b98a0c', -.34], ['#4a4d4f', '#3a3d3f', .34]].flatMap(([c, d, x]) => [drum(.21, .27, .84, x, .08, 0, c, 10), drum(.28, .19, .18, x, .92, 0, d, 10), ...[-1, 1].map(s => box(.28, .1, .04, x, 1, s * .22, '#141517'))]).concat(box(1.2, .04, .05, 0, .86, 0, STEEL), drum(.03, .03, 1.1, 0, 0, 0, STEEL, 6));
const cabin = () => [box(2.5, .12, 1.7, 0, .06, 0, '#8f948f'), box(2.3, 2.3, 1.5, 0, 1.27, 0, WHITE), box(2.5, .1, 1.7, 0, 2.47, 0, '#8fa3a8'), box(.85, 1.95, .05, -.4, 1.1, .76, '#3f7fa3'), box(.05, .16, .08, -.08, 1.15, .8, STEEL), box(.7, .3, .03, .65, 1.9, .765, '#26343c')];
/** The first aid post: a hut on splayed legs, stairs behind, a flag. */
const post = () => {
  const Y = 1.7, P = [box(3.5, .4, 3.3, 0, Y - .2, 0, RED), box(3.6, .05, 3.4, 0, Y + .03, 0, '#d9dcd8'), box(2, 2, .06, 0, Y + 1.05, -1.3, WHITE), box(3, .1, 2.9, 0, Y + 2.15, -.35, WHITE)];
  for (const x of [-1, 1]) { P.push(box(.06, 2, 1.8, x, Y + 1.05, -.4, WHITE), box(.08, .8, 1.2, x, Y + 1.35, -.4, '#26343c'), box(.6, .9, .05, x * .68, Y + .5, .5, WHITE), rod([x * .5, Y, -1.6], [x * .5, 0, -3.5], .04, WHITE, .04, 5), rod([x * .5, Y + 1, -1.6], [x * .5, 1, -3.5], .025, STEEL, .025, 4));
    for (const z of [-1, 1]) P.push(rod([x * 1.8, 0, z * 1.7], [x * 1.3, Y - .3, z * 1.2], .06, WHITE, .05, 6), rod([x * 1.7, Y, z * 1.6], [x * 1.7, Y + 1, z * 1.6], .025, STEEL, .025, 4));
    P.push(rod([x * 1.7, Y + 1, -1.6], [x * 1.7, Y + 1, 1.6], .025, STEEL, .025, 4)); }
  for (let i = 0; i < 7; i++) P.push(box(.95, .04, .24, 0, Y - .15 - i * .22, -1.8 - i * .24, '#a9aeae'));
  return P.concat(rod([-1.6, Y, 1.5], [-1.6, Y + 3.4, 1.5], .025, STEEL, .02, 5), box(.9, .6, .02, -1.13, Y + 3, 1.5, '#1f8a4c'));
};
/** The net and its poles; the lines are ribbons laid on the sand, `y` tells how high that lies beside the middle. */
const court = y => { const P = []; for (const x of [-4.7, 4.7]) P.push(drum(.06, .05, 2.7, x, -.2 + y(x, 0), 0, '#3f6fa0', 8)); for (const [h, t] of [[1.45, .07], [2.42, .09]]) P.push(box(9.3, t, .03, 0, h, 0, WHITE));
  for (let x = -4.4; x < 4.5; x += .4) P.push(box(.025, .95, .02, x, 1.93, 0, '#4a5054')); for (let h = 1.65; h < 2.4; h += .2) P.push(box(9, .025, .02, 0, h, 0, '#4a5054'));
  for (let k = -7; k <= 7; k += 2) for (const x of [-4, 4]) P.push(box(.08, .05, 2, 0, 0, 0, '#2f66a8').rotateX(-Math.atan2(y(x, k + 1) - y(x, k - 1), 2)).translate(x, y(x, k) + .04, k)); for (let k = -3; k <= 3; k += 2) for (const z of [-8, 8]) P.push(box(2, .05, .08, 0, 0, 0, '#2f66a8').rotateZ(Math.atan2(y(k + 1, z) - y(k - 1, z), 2)).translate(k, y(k, z) + .04, z)); return P; };
const plank = l => Array.from({ length: Math.ceil(l / .16) }, (_, i) => box(1.8, .04, .145, 0, .05, i * .16 + .08, WOOD[hash(i, 3) * 4 | 0]));
/** A low chair, somebody's bag, and a parasol of eight panels in two colors. */
const chair = (x, c) => [box(.56, .03, .5, x, .4, .05, c), box(.56, .62, .03, x, .72, -.24, c), ...[-.29, .29].flatMap(d => [rod([x + d, 0, -.3], [x + d, .62, .3], .014, STEEL, .014, 3), rod([x + d, 0, .3], [x + d, 1.02, -.27], .014, STEEL, .014, 3)])];
const shade = c => { const g = new THREE.ConeGeometry(1.15, .42, 8, 1, true).toNonIndexed(), n = g.attributes.position.count, C = new Float32Array(n * 3), a = new THREE.Color(c), b = new THREE.Color('#efeadd'); tint(g, c); for (let i = 0; i < n; i++) (Math.floor(i / (n / 8)) % 2 ? a : b).toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const under = g.clone().scale(-1, 1, 1); return [g.translate(0, 2.15, 0), under.translate(0, 2.13, 0), rod([0, -.1, 0], [0, 2.3, 0], .02, WHITE, .02, 5)]; };
/** `summer`: with parasols, and many more people. */
export function beach(g, t, ground, summer) {
  const w = new Work([], 0), here = ([x, z]) => inTile(t, x, z), at = (x, z, yaw = 0) => ({ x, z, yaw }), y = (x, z) => ground(x, z), onSand = sandOf(t);
  const stop = (x, z, r) => { for (const [a, b, c, d] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) t.solid.push(Object.assign([x + a, z + b, x + c, z + d], { low: true })); };
  SHOWERS.forEach(([x, z], i) => {
    for (const d of [-1.6, 1.6]) { const X = x + d * .6, Z = z - d * .8; if (here([X, Z])) { w.put(at(X, Z, .65), shower(), y(X, Z)); stop(X, Z, .12); } }
    const X = x + 6 * .55, Z = z - 6 * .83; if (here([X, Z])) { w.put(at(X, Z, .98), bins(), y(X, Z)); stop(X, Z, .5); }
  });
  for (const p of TOILETS) if (here(p)) { w.put(at(...p, .98), cabin(), y(...p)); stop(...p, 1.1); }
  if (here(POST)) { w.put(at(...POST, .98), post(), y(...POST)); stop(...POST, 1.6); }
  for (const p of COURTS) if (here(p)) { const c = Math.cos(-.7), k = Math.sin(-.7), h = y(...p); w.put(at(...p, -.7), court((u, v) => y(p[0] + u * c + v * k, p[1] - u * k + v * c) - h), h); }
  for (const [a, b, c, d] of PLANKS) { const l = Math.hypot(c - a, d - b), ux = (c - a) / l, uz = (d - b) / l; for (let s = 0; s < l + 16; s += 2) { const x = a + ux * s, z = b + uz * s; if (!here([x, z]) || s > l && !onSand(x, z)) continue; const h = y(x, z), k = y(x + ux * 2, z + uz * 2); if (h < 1.2) break; w.put(at(x, z, Math.atan2(ux, uz)), plank(2).map(q => q.rotateX(-Math.atan2(k - h, 2))), h); } }
  t.sandFolk = [];
  for (const c of CAMPS) {
    if (!here([c.x, c.z]) || !summer && !c.cool || !onSand(c.x, c.z) || y(c.x, c.z) < 1.1 || near(c.x, c.z, [...SHOWERS, ...TOILETS, POST], 5) || near(c.x, c.z, COURTS, 11)) continue;
    if (Math.abs((c.x - 7181) * .54 + (c.z + 6567) * -.84) < 7 && c.x > 7120 && c.x < 7350 || PLANKS.some(([a, b, d, e]) => { const l = Math.hypot(d - a, e - b), q = (c.x - a) * (d - a) / l + (c.z - b) * (e - b) / l; return q > -2 && q < l + 18 && Math.abs((c.x - a) * (e - b) / l - (c.z - b) * (d - a) / l) < 2.5; })) continue;
    const h = y(c.x, c.z), sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), P = []; for (let i = 0; i < c.chairs; i++) { const u = c.chairs > 1 ? i * 1.1 - .55 : 0; P.push(...chair(u, CLOTH[(c.color + i * 2) % 6])); t.sandFolk.push({ x: c.x + u * cos, z: c.z - u * sin, y: h - .05, yaw: c.yaw + Math.PI, seed: (c.seed + i * .37) % 1, i }); }
    P.push(box(.34, .3, .22, c.chairs > 1 ? 1.15 : .7, .15, .1, CLOTH[(c.color + 1) % 6])); if (c.parasol && summer) P.push(...shade(CLOTH[c.color === 0 || c.color === 5 ? 2 : c.color]).map(q => q.translate(0, 0, -.55))); w.put(at(c.x, c.z, c.yaw), P, h);
  }
  w.done(g);
}
/** The tiles with a beach of Badalona. */
export const BEACH = new Set(['17_-17', '18_-17', '18_-18', '18_-19', '19_-19']);
/** Where it goes: see src/landmarks/pieces.js. */
export const PIECE = { tiles: BEACH, street: (g, t, at) => beach(g, t, at.street, at.season === 'summer') };
