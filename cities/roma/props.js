/* Street furniture of Rome, by the names src/nature/nature.js asks for. By eye, not measured. */
import { THREE, box, merge, rod, tint } from '../../src/shared/propGeometry.js';
import { turned, visors } from '../../src/street/streetFurniture.js';

/** The nasone: a cast-iron post with a cap, and a bent spout, the “nose”, that never stops running. Block its end and the water jumps from a hole on top. */
function nasone() {
  const iron = '#4a5350', dark = '#2f3634', nose = new THREE.CatmullRomCurve3([[0, .84, .13], [0, .85, .22], [0, .83, .29], [0, .76, .33], [0, .69, .335]].map(p => new THREE.Vector3(...p)));
  return merge([
    turned([[.2, 0], [.2, .1], [.175, .13], [.165, .17], [.152, .2], [.146, .92], [.165, .945], [.165, .985], [.15, 1], [.14, 1.05], [.1, 1.1], [.045, 1.13], [.04, 1.16], [0, 1.18]], iron, 18),
    ...[.26, .8].map(y => rod([0, y, 0], [0, y + .022, 0], .157, dark, .157, 18)),
    tint(new THREE.TubeGeometry(nose, 9, .021, 7), dark), rod([0, .84, .13], [0, .845, .16], .042, dark, .034, 10),
    box(.15, .13, .012, 0, .6, .148, dark), // the plate with the city's letters
    // the grating in its stone, where the water goes
    box(.46, .035, .42, 0, .0175, .4, '#9b958a'), box(.3, .012, .27, 0, .038, .4, '#1d2120'), ...Array.from({ length: 5 }, (_, i) => box(.026, .012, .27, (i - 2) * .058, .044, .4, iron)),
  ]);
}
const IRON = '#3b4441', STONE = '#d9cfba', pair = f => [-1, 1].flatMap(f);
/** A cast-iron post on a fluted foot. The arm curls up and over like a crook, and the lamp hangs from it as a bell. */
const crook = new THREE.CatmullRomCurve3([[0, 6.6, 0], [0, 7.4, .08], [0, 8.02, .5], [0, 8.1, 1.05], [0, 7.9, 1.5], [0, 7.68, 1.62]].map(p => new THREE.Vector3(...p)));
const curl = new THREE.CatmullRomCurve3([[0, 6.5, .05], [0, 6.9, .5], [0, 7.45, .72], [0, 7.62, .48], [0, 7.42, .34], [0, 7.28, .48]].map(p => new THREE.Vector3(...p)));
const lamp = () => merge([
  turned([[.2, 0], [.2, .12], [.16, .2], [.15, .85], [.18, .9], [.18, .98], [.11, 1.1], [.085, 1.3], [.075, 3.4], [.1, 3.45], [.1, 3.55], [.068, 3.62], [.055, 6.5], [.085, 6.56], [.085, 6.66], [.045, 6.74], [0, 6.75]], IRON, 10),
  tint(new THREE.TubeGeometry(crook, 14, .034, 6), IRON), tint(new THREE.TubeGeometry(curl, 14, .018, 5), IRON),
  turned([[.05, 7.72], [.09, 7.6], [.13, 7.52], [.3, 7.36], [.33, 7.28], [0, 7.3]].reverse(), IRON, 12).translate(0, 0, 1.62),
]);
/** The same outline for lamps farther off, where the flutes, the curl's roundness and the rings of the post are less than a dot. */
const lampFar = () => merge([
  turned([[.2, 0], [.15, .9], [.085, 1.3], [.06, 6.7]], IRON, 5),
  tint(new THREE.TubeGeometry(crook, 6, .034, 3), IRON), tint(new THREE.TubeGeometry(curl, 5, .018, 3), IRON),
  turned([[.09, 7.6], [.33, 7.28], [0, 7.3]].reverse(), IRON, 7).translate(0, 0, 1.62),
]);
const lampGlow = () => rod([0, 7.2, 1.62], [0, 7.29, 1.62], .16, '#fff', .27, 12);

/** A plain block of travertine on two feet, as in squares and along the river. */
const bench = () => merge([box(1.7, .13, .52, 0, .405, 0, STONE), box(1.62, .03, .46, 0, .325, 0, '#c4b99f'), ...pair(s => [box(.24, .32, .42, s * .55, .16, 0, '#cbc0a8')])]);

/** A slim dark frame with a roof of glass. The poster and the panes stay where src/street/shelterAds.js and src/nature/nature.js put them. */
const shelter = () => merge([
  box(4.1, .05, .07, 0, 2.53, .72, IRON), box(4.1, .05, .07, 0, 2.53, -.75, IRON), ...[-2.02, -1, 0, 1, 2.02].map(x => box(.05, .045, 1.5, x, 2.53, 0, IRON)), box(4, .014, 1.42, 0, 2.565, 0, '#a9bcbd'),
  ...pair(s => [box(.08, 2.53, .08, s * 1.83, 1.265, .62, IRON), rod([s * 1.83, 2.2, .62], [s * 1.83, 2.5, -.3], .025, IRON), box(.05, 2.4, .05, s * .62, 1.3, .62, IRON), box(.06, .46, .3, s * .9, .23, .3, IRON)]),
  ...[.15, 2.38].map(y => box(3.7, .04, .05, 0, y, .62, IRON)), box(2.3, .05, .36, 0, .475, .3, '#8b6b4a'),
  box(.11, 2.08, 1.24, -1.83, 1.26, 0, IRON), box(.117, 1.96, 1.18, -1.83, 1.26, 0, '#182326'),
  box(3.3, .2, .05, .3, 2.4, -.76, '#7b1f2b'), box(.5, .09, .012, -1, 2.4, -.79, '#e9e5d9'), box(.3, .09, .012, 1.6, 2.4, -.79, '#e0b040'), // the operator's dark red and yellow
]);

/** Three lights for those on foot too: red, yellow, green. */
const signal = () => merge([...visors([3.22, 2.95, 2.68]), rod([0, 0, 0], [0, 3.35, 0], .055, '#8b9190'), rod([0, 0, 0], [0, .5, 0], .08, '#8b9190', .075), box(.29, .86, .2, 0, 2.95, .1, '#1d2320')]);
const walk = () => merge([...visors([2.68, 2.43, 2.18]), rod([0, 0, 0], [0, 2.85, 0], .05, '#8b9190'), box(.26, .8, .2, 0, 2.43, .1, '#1d2320')]);
const men = [['#ff3a28', 2.68], ['#35ff86', 2.18]];

/** The big street containers: a dark body that narrows upwards, with the color of what goes in on its front. Glass goes into a green bell. */
function bin(color, kind) {
  if (kind === 4) return merge([turned([[.5, .06], [.62, .1], [.66, .5], [.62, 1.05], [.46, 1.45], [.2, 1.62], [0, 1.65]], color, 16), rod([0, .02, 0], [0, .1, 0], .5, '#2b2f30', .5, 12), ...pair(s => [rod([0, 1.22, s * .5], [0, 1.24, s * .6], .13, '#17191a', .13, 10)]), tint(new THREE.TorusGeometry(.11, .02, 5, 10).translate(0, 1.73, 0), '#9aa0a1'), box(.34, .3, .02, 0, .7, .655, '#e9e5d9')]);
  const hull = new THREE.Shape(); hull.moveTo(-.55, .1); hull.lineTo(.58, .1); hull.lineTo(.6, .95); hull.lineTo(.42, 1.6); hull.quadraticCurveTo(0, 1.76, -.42, 1.6); hull.lineTo(-.58, .95); hull.closePath();
  const slope = (w, h, d, y, z, c) => box(w, h, d, 0, 0, 0, c).rotateX(-.27).translate(0, y, z);
  return merge([tint(new THREE.ExtrudeGeometry(hull, { depth: 1.3, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -.65).rotateY(-Math.PI / 2), '#4b5153'),
    slope(1.02, .56, .03, 1.27, .525, color), slope(.6, .24, .03, 1.3, .535, '#17191a'), box(1.02, .2, .02, 0, .82, .6, color), box(.3, .3, .02, 0, .5, .595, '#d9d6cc'),
    box(1.34, .1, 1.16, 0, .05, 0, '#2b2f30'), ...pair(s => [box(.05, .1, .7, s * .67, 1.05, 0, '#9aa0a1')])]);
}

/** The basket after the old cast-iron one: ribs, a rim and a low lid, with a pale shield for the city's letters. */
const basket = () => merge([turned([[.17, 0], [.2, .03], [.2, .08], [.215, .12], [.24, .74], [.27, .77], [.27, .82], [.2, .84], [.2, .7], [0, .7]], IRON, 16),
  ...Array.from({ length: 14 }, (_, i) => rod([0, .13, .219], [0, .73, .243], .013, '#2f3634', .013, 4).rotateY((i + .5) * Math.PI / 7)), box(.13, .16, .012, 0, .5, .25, '#b9b4a4'), box(.09, .025, .006, 0, .5, .258, '#4a5350'),
  ...pair(s => [rod([s * .22, .8, 0], [s * .22, 1, 0], .012, IRON)]), turned([[.27, .98], [.26, 1.02], [.12, 1.08], [0, 1.09]], IRON, 16)]);

/** Bollards in the order of src/street/streetPosts.js: the dark iron post with a ball on top, plain steel that sinks into the ground, and the colonnotto, a stub of
    travertine worn round at the top. The ones mapped as rock are the granite ones round St Peter's Square. The other kinds are never asked for here. */
const bollards = () => {
  const post = turned([[.075, -.1], [.075, .05], [.055, .09], [.045, .13], [.042, .74], [.058, .76], [.058, .79], [.032, .81], [.058, .85], [.062, .89], [.04, .935], [0, .95]], IRON, 12);
  const steel = merge([turned([[.1, -.1], [.1, .56], [.092, .6], [0, .605]], '#9aa0a1', 14), rod([0, .47, 0], [0, .53, 0], .102, '#d8d5c8', .102, 14)]);
  const stub = color => turned([[.2, -.1], [.2, .1], [.17, .16], [.145, .68], [.125, .76], [.07, .81], [0, .82]], color, 9);
  return [post, steel, post, post, stub('#a9a49c'), stub(STONE), post];
};

/** By the names that src/nature/nature.js asks for. */
export const PROPS = { bollards, fountain: nasone, lamp, lampFar, lampGlow, bench, shelter, signal, walk, men, bin, basket };
