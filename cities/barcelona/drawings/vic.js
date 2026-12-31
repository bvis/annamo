/* What is drawn by hand in Vic, the town with a world of its own (public/towns/vic): the arcades of the Plaça Major, the cathedral of Sant
   Pere and the Roman temple. Outlines and heights are the land registry's and the laser survey's; the temple's measures are those of the
   Patronat d'Estudis Osonencs (19 by 10 by 11.5 m, a podium of 1.5 m, seven steps, eight columns, the portico to the east). The looks are
   drawn from memory and published descriptions, and are estimates. */
import { Sheet, Work, THREE, front, box, drum, tint, GLASS } from '../../../src/landmarks/kit.js';
import { once, columns } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
import { FRONTS } from './vicPlan.js';

const done = (g, w) => { w.done(g); g.updateMatrixWorld(true); };

// ---- the arcades of the Plaça Major: stone piers and round arches, dim behind, each house its own color
const BAY = 3.4, TALL = 4.8;
const arcade = c => once(() => {
  const s = new Sheet(BAY, TALL, 90);
  s.stone(c, .8, .38, 'rgba(60,40,20,.25)');
  s.fill(.38, .1, 2.64, 3.95, 'round', '#d8c6a0').fill(.5, .1, 2.4, 3.83, 'round', '#3a2e24');
  s.r(.85, .1, 1.7, 2.3, '#54412f').r(1, .2, 1.4, 2.05, GLASS).r(1.66, .2, .08, 2.05, '#54412f').r(.5, .1, 2.4, .12, '#8b7a62');
  s.r(0, 2.6, .5, .22, '#d8c6a0').r(2.9, 2.6, .5, .22, '#d8c6a0').r(0, 4.45, BAY, .35, '#d8c6a0').r(0, 4.37, BAY, .08, 'rgba(40,22,8,.35)');
  return s;
});
const ARCADES = ['#c9a878', '#b9906a', '#d3bd92', '#a98668', '#c7b394'].map(arcade);
const PLAZA = { x: 7745, z: -60950 };
function arches(g) {
  const w = new Work([], 0), ground = H(PLAZA.x, PLAZA.z); // a spot's group stands on its own ground
  FRONTS.forEach(([x0, z0, x1, z1], i) => {
    const F = front(x0, z0, x1, z1), n = Math.max(1, Math.round(F.w / BAY)), k = F.w / n, c = Math.cos(F.yaw), s = Math.sin(F.yaw);
    for (let j = 0; j < n; j++) {
      const a = -F.w / 2 + j * k, m = a + k / 2, y = H(F.x + m * c + s, F.z - m * s + c) - ground - .15;
      w.hang(F, ARCADES[i % ARCADES.length](), a, a + k, y, y + TALL, .2);
      w.put(F, [box(.42, 2.65, .34, a + .02, y + 1.33, .3, '#cdb78e'), box(.6, .2, .48, a + .02, y + 2.72, .33, '#e0d0aa'), box(k, .24, .7, m, y + TALL + .06, .4, '#d8c6a0')]);
    }
  });
  done(g, w);
}

// ---- the Roman temple
const SAND = '#c6a671', PALE = '#d9c296', OLD = '#a88a5c';
function temple(g) {
  const at = { x: 8009.8, z: -60806, yaw: Math.PI / 2 }, w = new Work([], 0); // z runs to the front, east
  const P = [box(10, 1.5 + .6, 13.4, 0, .45, -2.8, SAND), box(10.4, .22, 13.8, 0, 1.4, -2.8, PALE)];
  for (let i = 0; i < 7; i++) P.push(box(9.4, 1.5 - i * .214, .38, 0, (1.5 - i * .214) / 2, 4.09 + i * .38, PALE));
  // the cella, its door, and the columns: six before it and one more on either side
  P.push(box(9.6, 7.1, 9.4, 0, 1.5 + 3.55, -4.6, SAND), box(2.4, 4.4, .16, 0, 3.7, .14, '#3b2e22'), box(3, .35, .3, 0, 6.05, .2, PALE));
  for (const x of [-4.4, 4.4]) P.push(box(.7, 7.1, .3, x, 5.05, .2, PALE), ...columns(1, x, x, 1.5, 7.1, .4, 1.75, PALE));
  P.push(...columns(5, -4.4, 2.64, 1.5, 7.1, .4, 3.55, PALE), ...columns(1, 4.4, 4.4, 1.5, 7.1, .4, 3.55, OLD));
  P.push(box(10, .55, 13.4, 0, 8.87, -2.8, PALE), box(9.7, .5, 13.1, 0, 9.4, -2.8, SAND), box(10.6, .2, 14, 0, 9.73, -2.8, PALE));
  const gable = new THREE.Shape([new THREE.Vector2(-5.2, 0), new THREE.Vector2(5.2, 0), new THREE.Vector2(0, 1.75)]);
  P.push(tint(new THREE.ExtrudeGeometry(gable, { depth: 13.6, bevelEnabled: false }).translate(0, 9.83, -9.6), SAND));
  for (const s of [-1, 1]) P.push(box(5.6, .14, 14.2, 0, 0, 0, '#b06a45').rotateZ(-s * Math.atan2(1.75, 5.2)).translate(s * 2.66, 10.8, -2.8));
  w.put(at, P);
  done(g, w);
}

// ---- the cathedral
const stone = once(() => { const s = new Sheet(6, 6, 80); s.tall = true; return s.stone('#c2a67c', .8, .4, 'rgba(60,40,20,.28)', 0, 0, 6, 6, .1); });
/** The neoclassical front of 1803: white stone, pilasters, three doors, a round window and a balustrade. 40 m wide. */
const facade = once(() => {
  const s = new Sheet(40, 22, 48), W = '#e4ddcd', T = '#f1ecdf', D = '#c3baa6';
  s.stone(W, 1.6, .7, 'rgba(90,75,50,.18)', 0, 0, 40, 22, .04).r(0, 0, 40, 1.2, D);
  for (const x of [.6, 9.4, 13.2, 25.4, 29.2, 38]) s.r(x, 1.2, 1.4, 17.3, T).r(x + 1.4, 1.2, .2, 17.3, 'rgba(40,25,10,.25)').r(x - .25, 1.2, 1.9, .9, D).r(x - .25, 17.6, 1.9, .9, D);
  s.band(11.2, .6, T).band(18.6, .9, T, 1.1);
  const door = (x, w, h) => { s.r(x - w / 2 - .5, 1.2, w + 1, h + .5, D).fill(x - w / 2, 1.2, w, h, 'flat', '#4a3222').r(x - .06, 1.2, .12, h, '#2a1b10').shape([[x - w / 2 - .9, h + 1.7], [x + w / 2 + .9, h + 1.7], [x, h + 3.2]], D).r(x - w / 2 - .9, h + 1.55, w + 1.8, .25, T); };
  door(20, 4.2, 6.4); door(5.5, 2.6, 4.6); door(34.5, 2.6, 4.6);
  s.fill(18.9, 12.2, 2.2, 4.6, 'round', D).fill(19.3, 12.5, 1.4, 3.9, 'round', '#9c917c'); // Saint Peter in the niche
  s.disc(19.99, 15.4, .38, '#d8d0bd').r(19.6, 12.5, .8, 2.6, '#d8d0bd');
  for (const x of [5.5, 34.5]) s.win(x - 1.1, 12.8, 2.2, 3.6, { top: 'round', edge: T, bar: '#6a5a45' });
  s.rose(20, 20.2, 1.35, T, 12);
  for (let x = .4; x < 40; x += .65) s.r(x, 21.1, .22, .7, T);
  return s.r(0, 21.8, 40, .2, T).r(0, 20.9, 40, .2, T);
});
/** The Romanesque bell tower of Abbot Oliba's time: 46 m, its windows in pairs under little arches. */
const belfry = once(() => {
  const s = new Sheet(8.4, 46, 40);
  s.stone('#b79c72', .55, .3, 'rgba(50,32,16,.3)', 0, 0, 8.4, 46, .14);
  [[12, 0], [17.6, 1], [23.2, 2], [28.8, 2], [34.4, 3], [40, 3]].forEach(([y, n]) => {
    s.r(0, y - .8, 8.4, .3, '#cbb48a');
    for (let x = .2; x < 8.2; x += .66) s.fill(x + .06, y - .8 - .52, .52, .5, 'round', '#8a7150');
    const k = n < 1 ? [3.95] : n < 2 ? [2.6, 5.3] : n < 3 ? [2.1, 4, 5.9] : [1.6, 3.9, 6.2];
    for (const x of k) s.win(x, y, .9, n < 1 ? 1.4 : 2.3, { top: 'round', edge: '#d8c49a', rim: .14, glass: '#2b231b', bar: null, sill: 0 });
  });
  return s;
});
export function cathedral(w, units) {
  const top = u => u.h > 50 ? 0 : u.area > 2000 ? 19 : Math.min(17, Math.max(5, u.h));
  for (const u of units) {
    const y = u.base - w.base, hi = top(u);
    if (hi) { w.clad([u], stone(), () => hi, { from: (_, lo) => lo < .3 ? -4 : lo }); if (u.area <= 2000) w.cap(u.ring, y + hi - .03, '#a86445', u.holes); else w.ridge(u, y + hi, 4.2, '#b2623d'); continue; }
    // the tower stands on the registry's 8 m square
    for (let i = 0; i < 4; i++) w.hang({ x: u.x, z: u.z, yaw: i * Math.PI / 2 + .05 }, belfry(), -4.1, 4.1, y, y + 46, 4.1);
    w.put({ x: u.x, z: u.z, yaw: .05 }, [box(9, .5, 9, 0, y + 46.2, 0, '#cbb48a'), drum(5.6, .3, 2.2, 0, y + 46.4, 0, '#a86445', 4, Math.PI / 4), drum(.08, .08, 2.4, 0, y + 48.4, 0, '#3a3a3a', 5)]);
  }
  // the front, to the west, on the Plaça de la Catedral
  const F = front(7800.2, -60675, 7802.2, -60715), y = H(7799, -60695) - w.base - .2, gable = new THREE.Shape([new THREE.Vector2(-7.5, 0), new THREE.Vector2(7.5, 0), new THREE.Vector2(0, 3.6)]);
  w.hang(F, facade(), -20, 20, y, y + 22, .35);
  w.put(F, [box(40, 22, .6, 0, y + 11, 0, '#d9d1bf'), tint(new THREE.ExtrudeGeometry(gable, { depth: .8, bevelEnabled: false }).translate(0, y + 22, -.3), '#e4ddcd'), box(15.6, .35, 1.1, 0, y + 22.1, .1, '#f1ecdf'),
    ...[-19.6, -7.6, 7.6, 19.6].flatMap(x => [box(.7, .7, .7, x, y + 22.35, 0, '#e4ddcd'), drum(.3, .04, 1.2, x, y + 22.7, 0, '#e4ddcd', 8)])]);
}

const TEMPLE = [8000.8, -60812.2, 8018.8, -60799.8];
export const PIECE = {
  spots: [{ ...PLAZA, build: arches }, { x: 8009.8, z: -60806, build: temple }],
  walls: [[TEMPLE[0], TEMPLE[1], TEMPLE[2], TEMPLE[1]], [TEMPLE[2], TEMPLE[1], TEMPLE[2], TEMPLE[3]], [TEMPLE[2], TEMPLE[3], TEMPLE[0], TEMPLE[3]], [TEMPLE[0], TEMPLE[3], TEMPLE[0], TEMPLE[1]]],
  taken: (x, z) => x > TEMPLE[0] && x < TEMPLE[2] && z > TEMPLE[1] && z < TEMPLE[3],
};
