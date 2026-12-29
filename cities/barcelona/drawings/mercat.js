import { Sheet, GLASS, THREE, box, tint, front, hash } from '../../../src/landmarks/kit.js';
import { once, walls } from '../../../src/landmarks/shapes.js';
/* The market of Sant Adrià de Besòs (Manrique Planas and Àgata Vila, 2016): a box of wooden boards held over the square by two rooms of rough
   concrete and six splayed piers, the glazed hall set back beneath it, four long skylights on the roof. Plan and heights after the architects'
   drawings, the fronts after photographs. The volume in the tile is the ground floor alone, so that one can walk under the box.
   Everything is given in the units of that plan, and `at` lays it on the map. */
const at = ([x, y]) => [4639.666 + x * .038303 + y * .039537, -5538.622 - x * .039569 + y * .040035];
const BOX = [[325, 135], [1330, 135], [1222, 1010], [448, 882]], HALL = [[441, 318], [1240, 318], [1240, 770], [1100, 770], [1100, 862], [537, 862], [537, 770], [441, 770]];
const ROOMS = [[[328, 138], [1235, 138], [1235, 268], [1313, 268], [1305, 318], [357, 318]], [[432, 770], [537, 770], [537, 892], [450, 878]], [[1100, 770], [1240, 770], [1250, 805], [1238, 898], [1100, 898]]];
const PIERS = [[686, 898, 0], [839, 923, 0], [992, 949, 0], [1146, 975, 0], [395, 541, -.16], [1278, 541, .12]], TOP = 9.8, SOFFIT = 4.8;
const boards = once(() => { const s = new Sheet(6, 3, 110); s.tall = true; for (let i = 0; i < 24; i++) for (let k = 0; k < 2; k++) { s.r(k * 3, i * .125, 3, .125, `hsl(${22 + hash(i, k, 2) * 6},${42 + hash(i, k, 3) * 8}%,${34 + hash(i, k) * 6}%)`); s.r(k * 3, i * .125, 3, .022, '#57301b'); } return s.r(0, 0, .03, 3, '#6b3d22'); });
const slats = once(() => { const s = new Sheet(3.6, 2.1, 110); s.tall = true; s.r(0, 0, 3.6, 2.1, '#241711'); for (let i = 0; i < 9; i++) { const y = i * 2.1 / 9; s.r(0, y, 3.6, .15, `hsl(23,45%,${35 + hash(i, 5) * 6}%)`).r(0, y, 3.6, .02, '#4d2a18'); for (let x = i % 2 * .45; x < 3.6; x += .9) s.r(x, y + .15, .12, .09, '#6d3f25'); } return s; });
const rough = once(() => { const s = new Sheet(6, 4.8, 70).r(0, 0, 6, 4.8, '#a39e92'); for (let x = 0; x < 6; x += .2) s.r(x, 0, .2, 4.8, `rgba(${hash(x, 1) > .5 ? '255,250,235' : '60,52,40'},${hash(x, 2) * .11})`).r(x, 0, .012, 4.8, 'rgba(60,54,44,.3)'); return s.stains(14, .07); });
const glazed = once(() => { const s = new Sheet(8, 4.8, 80).r(0, 0, 8, 4.8, GLASS); for (let x = 0; x < 8; x += 1) s.r(x, 0, .09, 4.8, '#24282b'); return s.r(0, 0, 8, .12, '#24282b').r(0, 2.6, 8, .1, '#24282b').room(.09, .12, 7.82, 2.48, 1); });

export function mercat(w) {
  const mid = at([835, 540]), ring = r => r.map(at), Y = 0;
  /** What each side of the box wears: [sheet, from, to, foot, head], in metres from its left end as one looks at it. */
  const side = (a, b, list) => { let F = front(...at(a), ...at(b)); if ((F.x - mid[0]) * Math.sin(F.yaw) + (F.z - mid[1]) * Math.cos(F.yaw) < 0) F = front(...at(b), ...at(a));
    for (const [sheet, u0, u1, y0, y1] of list(F.w)) { const l = u1 - u0, h = y1 - y0, uv = [0, 0, l / sheet.W, h / sheet.H]; w.hang(F, sheet, u0 - F.w / 2, u1 - F.w / 2, y0, y1, 0, uv); } };
  const B = boards(), S = slats();
  side(BOX[3], BOX[2], W => [[B, 0, 2.2, 2.5, 4.6], [S, 2.2, 22.5, 2.5, 4.6], [B, 22.5, 28, 3.95, 4.6], [S, 28, W, 3.95, 4.6], [B, 0, 28, 4.6, TOP], [S, 28, W - 1.4, 4.6, 8.3], [B, 28, W - 1.4, 8.3, TOP], [B, W - 1.4, W, 4.6, TOP]]);
  side(BOX[0], BOX[3], W => [[B, 0, W, 4.6, TOP], [B, 0, 3, 2.5, 4.6], [S, 3, W - 2.2, 2.5, 4.6], [B, W - 2.2, W, 2.5, 4.6]]);
  side(BOX[2], BOX[1], W => [[B, 0, W, 4.6, TOP], [S, 0, W - 6, 3.95, 4.6], [B, W - 6, W, 3.95, 4.6]]);
  side(BOX[1], BOX[0], W => [[B, 0, W, 3.95, TOP]]);
  const slab = (r, y, t, c) => w.add(tint(new THREE.ExtrudeGeometry(new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: t, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), c));
  slab(ring(BOX.map(([x, y]) => [835 + (x - 835) * .994, 540 + (y - 540) * .994])), SOFFIT, .4, '#aaa59a'); w.cap(ring(BOX), TOP - .35, '#aca79c');
  for (const r of ROOMS) walls(w, ring(r), rough(), Y - .6, SOFFIT); walls(w, ring(HALL), glazed(), Y, SOFFIT);
  const yaw = front(...at([441, 862]), ...at([1100, 862])).yaw, turn = Math.sign((at([600, 900])[0] - at([600, 800])[0]) * Math.sin(yaw) + (at([600, 900])[1] - at([600, 800])[1]) * Math.cos(yaw)) < 0 ? yaw + Math.PI : yaw;
  for (const [x, y, q] of PIERS) { const [X, Z] = at([x, y]), s = new THREE.Shape([[-.6, -.6], [.6, -.6], [1.25, SOFFIT], [-1.05, SOFFIT]].map(p => new THREE.Vector2(...p)));
    w.put({ x: X, z: Z, yaw: turn - q }, [tint(new THREE.ExtrudeGeometry(s, { depth: .45, bevelEnabled: false }).translate(0, 0, -.225).rotateY(-Math.PI / 2), '#a8a396')]); }
  for (const x of [605, 768, 912, 1075]) { const [X, Z] = at([x, 551]); w.put({ x: X, z: Z, yaw: turn }, [box(1.9, 2, 17, 0, TOP + .7, 0, '#d3d3cf'), box(2.3, .14, 17.3, 0, TOP + 1.75, 0, '#8d9294')]); }
}
