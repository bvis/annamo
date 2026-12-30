import { THREE, Sheet, Work, flat, box, rod, tint, hash } from '../../../src/landmarks/kit.js';
import { spot } from './sepulveda.js';
import { once } from '../../../src/landmarks/once.js';
/* What stands on the pavements of Carrer de Sepúlveda between Villarroel and Urgell and nowhere else: the signs of the bus lane and of the
   bays, the red parasol of the dumpling bar, the mirror by the garage, and the planted terrace of the bakery. Places in `s` and `w` as in sepulveda.js. */
const sans = (b = 700) => b + ' 1px Arial, Helvetica, sans-serif', POLE = '#a9adac';
const lane = once(() => { const s = new Sheet(1, 1.25, 180); s.r(0, 0, 1, 1.25, '#e9ecee').r(.025, .025, .95, 1.2, '#1f56a4').r(.12, .93, .5, .16, '#f2f4f5').r(.16, .985, .34, .07, '#1f56a4').r(.7, .93, .16, .16, '#f2f4f5').text('taxi', .5, .68, .27, '#f2f4f5', sans()).text('Laborables', .5, .43, .1, '#f2f4f5', sans(400)).text('de dilluns a divendres', .5, .31, .085, '#f2f4f5', sans(400), .86).text('7–22 h', .5, .15, .13, '#f2f4f5', sans()); return s; });
const park = once(() => { const s = new Sheet(.6, .85, 180); s.r(0, 0, .6, .85, '#eef0f1').r(.02, .27, .56, .56, '#1f56a4').text('P', .3, .55, .5, '#f5f6f7', sans()).r(.05, .15, .5, .03, '#30343a').r(.05, .08, .34, .03, '#30343a'); return s; });
const rules = once(() => { const s = new Sheet(.5, .8, 180); s.r(0, 0, .5, .8, '#eef0ef').r(.02, .66, .46, .12, '#2f94c4').text('ÀREA', .25, .72, .09, '#fff', sans()); disc(s, .25, .43, .15); for (let i = 0; i < 4; i++) s.r(.07, .2 - i * .05, .36 - i * .05, .02, '#44494e'); return s; });
const stop = once(() => { const s = new Sheet(.6, .6, 180); disc(s, .3, .3, .29); return s; });
/** The blue disc with its red ring and bar: no parking. */
function disc(s, x, y, r) { const g = s.g; g.fillStyle = '#c3272d'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#23519c'; g.beginPath(); g.arc(x, y, r * .78, 0, 7); g.fill(); g.strokeStyle = '#c3272d'; g.lineWidth = r * .2; g.beginPath(); g.moveTo(x - r * .55, y + r * .55); g.lineTo(x + r * .55, y - r * .55); g.stroke(); }

/** `ground(x, z)` is the height of the pavement there. */
export function sepulvedaStreet(group, ground) {
  const w = new Work([], 0), F = (s, k, yaw) => { const [x, z] = spot(s, k); return { x, z, yaw, y: ground(x, z) }; }, ACROSS = .785, LOOK = 2.356; // square to the street; and towards the drivers, who come from Villarroel
  const put = (f, ...p) => w.put(f, p.flat(2), f.y);
  const sign = (s, k, sheet, y, pole = 0, round = false) => { const f = F(s, k, LOOK), W = sheet.W, H = sheet.H; if (pole) put(f, rod([0, -.1, 0], [0, pole, 0], .035, POLE)); if (round) put(f, tint(new THREE.CylinderGeometry(W / 2, W / 2, .025, 20).rotateX(Math.PI / 2).translate(0, y + H / 2, .05), '#9ea2a1')); else put(f, box(W, H, .03, 0, y + H / 2, .05, '#9ea2a1')); w.hang(f, sheet, -W / 2, W / 2, f.y + y, f.y + y + H, .07); };
  sign(28.6, -6, lane(), 2.5, 3.8); sign(27.5, 5.6, park(), 3); sign(42.2, 5.75, park(), 2.4, 3.3); sign(56.8, 5.7, rules(), 2.6); sign(80.8, 5.7, rules(), 2.6); sign(65.2, -6, stop(), 2.5, 3.1, true); sign(92.9, -5.95, stop(), 2.5, 3.1, true);
  // the mirror that lets the garage look down the street
  { const f = F(75.6, -5.95, ACROSS - Math.PI / 2 - .6); put(f, rod([0, -.1, 0], [0, 2.9, 0], .035, POLE), tint(new THREE.CylinderGeometry(.36, .36, .05, 24).rotateX(Math.PI / 2).translate(0, 2.7, .06), '#c8502d'), tint(new THREE.SphereGeometry(.31, 18, 8).scale(1, 1, .22).translate(0, 2.7, .08), '#b9c6cd')); }
  // the parasol: a square of red cloth with its name on the valance, a table under it
  { const f = F(73.2, -7.3, ACROSS), a = 1.85, y = 2.55, top = 3.25, red = '#b3202b', name = new Sheet(a * 2, .32, 96); name.r(0, 0, a * 2, .32, red).text('ZHANG  ·  Dumpling bar', a, .17, .2, '#f3e9dc', sans(), 3.2);
    const c = [[-a, y, -a], [a, y, -a], [a, y, a], [-a, y, a]]; put(f, rod([0, 0, 0], [0, top, 0], .035, '#d9d9d4'), box(.7, .09, .7, 0, .05, 0, '#5c5f60'), box(.8, .04, .8, 0, .74, .55, '#6b4a34'), box(.06, .74, .06, 0, .37, .55, '#2c2d2f'));
    c.forEach((p, i) => { const q = c[(i + 1) % 4], n = [0, 1, 2, 3][i], N = [[0, .93, -.35], [.35, .93, 0], [0, .93, .35], [-.35, .93, 0]][n]; put(f, flat([q, p, [0, top, 0]], N, red), flat([p, q, [0, top, 0]], N.map(v => -v), '#8d1a23')); w.hang({ x: f.x, z: f.z, yaw: f.yaw + i * Math.PI / 2 }, name, -a, a, f.y + y - .3, f.y + y + .01, a + .005); w.hang({ x: f.x, z: f.z, yaw: f.yaw + i * Math.PI / 2 }, inside(), a, -a, f.y + y - .3, f.y + y + .01, a - .005); });
    for (const [x, z] of [[-.75, .55], [.75, .55], [0, 1.25], [0, -.2]]) put(f, box(.36, .04, .36, x, .46, z, '#2f3032'), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([p, q]) => rod([x + p * .15, 0, z + q * .15], [x + p * .15, .46, z + q * .15], .014, '#2f3032'))); }
  // the bakery's hedge: dark troughs along the kerb, thick with green
  for (const [a, b] of [[82.1, 85.2], [86.8, 91.6]]) for (let s = a, i = 0; s < b - .5; s += 1.05, i++) { const f = F(s + .5, -6.05, ACROSS); put(f, box(1, .5, .4, 0, .25, 0, '#34302c')); for (let k = 0; k < 11; k++) { const h = hash(i, k, a), g = .15 + h * .1; put(f, tint(new THREE.IcosahedronGeometry(g, 1).scale(1.1, 1.25, .85).translate(-.45 + k * .09, .6 + hash(k, i, 3) * .62, (hash(i, k, 8) - .5) * .26), ['#4a663a', '#587542', '#3d5733', '#6b834b'][h * 4 | 0])); } }
  w.thin = true; w.done(group);
}
const inside = once(() => { const s = new Sheet(.5, .3, 64); s.r(0, 0, .5, .3, '#8d1a23'); return s; });
/** Where it goes: see src/landmarks/pieces.js. */
export const PIECE = { tiles: new Set(['-1_0']), street: (g, t, at) => sepulvedaStreet(g, at.height) };
