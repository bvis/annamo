/* A car as it looks from far off, where it is some 6 to 17 dots high: a silhouette drawn out to its width, windows, roof, wheels and lights
   as flat pieces. Nothing here is rounded, for nobody can tell, and dozens stand along every street. The front looks to -z; a silhouette is
   drawn front first, from -x. */
import { THREE, merge, tint } from '../shared/propGeometry.js';
const flat = (pts, w, color) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: false });
  return tint(g.translate(0, 0, -w / 2).rotateY(-Math.PI / 2), color);
};
const round = (r, n, x, y, z, color) => tint(new THREE.CircleGeometry(r, n).rotateY(Math.sign(x) * Math.PI / 2).translate(x, y, z), color);
const pane = (w, h, x, y, z, color) => tint(new THREE.PlaneGeometry(w, h).rotateY(z < 0 ? Math.PI : 0).translate(x, y, z), color);
export function farCar({ l = 4.2, h = 1.45, w = 1.76, hood = .95, tail = .35, belt = .88, van = 0 }) {
  const a = -l / 2, e = l / 2, end = van ? 0 : .35, B = belt + .05;
  const paint = [flat([[a, .25], [e, .25], [e + .05, .62], [e, B], [a + hood, B], [a + .12, belt - .16], [a - .05, .58]], w, '#fff'),
    flat([[a + hood + (van ? .38 : .72), h - .08], [a + hood + (van ? .46 : .9), h + .03], [e - tail - (van ? 0 : .44), h + .03], [e - tail - (van ? -.05 : .28), h - .08]], w - .26, '#fff')];
  if (van) paint.push(flat([[a + hood + 1.05, belt - .05], [e, belt - .05], [e - .03, h], [a + hood + 1.05, h]], w - .05, '#fff'));
  const glass = flat([[a + hood - .14, belt], [a + hood + (van ? .37 : .69), h - .03], [e - tail - end + .04, h - .03], [e - (van ? .02 : .05), belt]], w - .2, '#11161a');
  const fix = [a + .82, e - .78].flatMap(z => [-1, 1].flatMap(s => [
    tint(new THREE.CylinderGeometry(.32, .32, .2, 8, 1, true).rotateZ(Math.PI / 2).translate(s * (w / 2 - .09), .32, z), '#17181a'),
    round(.32, 8, s * (w / 2 + .01), .32, z, '#17181a'), round(.2, 6, s * (w / 2 + .02), .32, z, '#a7abae')]));
  for (const s of [-1, 1]) fix.push(pane(.34, .13, s * (w / 2 - .27), .66, a - .08, '#f4f6f2'), pane(.24, .15, s * (w / 2 - .2), .74, e + .07, '#a3161a'));
  fix.push(pane(w - .3, .16, 0, .4, a - .07, '#1b1c1e'), pane(w - .3, .16, 0, .4, e + .07, '#1b1c1e'), pane(.5, .11, 0, .42, a - .09, '#f0f0ea'), pane(.5, .11, 0, .5, e + .09, '#f0f0ea'));
  return { paint: merge(paint), fix: merge(fix), glass };
}
