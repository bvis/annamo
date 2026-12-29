// The red shared bikes that stand in the docks.
import { noSnow } from '../shared/snowCover.js';
import { RETRO } from '../render/retro.js';
import { THREE, rod, box, ball, merge, tint } from '../shared/util.js';
const RED = '#d8232a', DARK = '#2a2c30', ALU = '#b9bdc0', RUB = '#141416', R = .34;
const wheelGeo = () => { const s = []; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, b = a + (i % 2 ? .35 : -.35), k = i % 4 < 2 ? .03 : -.03; s.push(rod([k, Math.sin(b) * .025, Math.cos(b) * .025], [0, Math.sin(a) * (R - .035), Math.cos(a) * (R - .035)], .0016, '#c9cccd', .0016, 3)); } return merge([tint(new THREE.TorusGeometry(R - .021, .021, 8, 40).rotateY(Math.PI / 2), RUB), tint(new THREE.TorusGeometry(R - .046, .011, 6, 40).rotateY(Math.PI / 2), ALU), rod([-.05, 0, 0], [.05, 0, 0], .03, ALU), ...s]); };
const frameGeo = () => merge([rod([0, .3, .08], [0, .72, -.41], .032, RED, .03), rod([0, .42, .02], [0, .83, -.37], .022, RED), rod([0, .3, .08], [0, .78, .23], .026, RED), rod([0, .68, -.42], [0, .9, -.36], .035, RED), ...[-1, 1].flatMap(s => [rod([s * .055, .3, .1], [s * .06, .34, .5], .012, RED), rod([s * .04, .7, .2], [s * .06, .34, .5], .01, RED)]), rod([0, .78, .23], [0, .93, .28], .015, ALU), tint(new THREE.SphereGeometry(.1, 12, 8).scale(1.1, .38, 1.35).translate(0, .955, .3), DARK), box(.1, .02, .13, 0, .952, .16, DARK), tint(new THREE.TorusGeometry(R + .035, .028, 4, 18, 2.3).rotateY(-Math.PI / 2).rotateX(-.35).translate(0, .34, .5), RED), box(.05, .035, .02, 0, .66, .84, '#ff2a1c'), box(.03, .13, .36, .075, .32, .28, DARK), tint(new THREE.CylinderGeometry(.09, .09, .012, 20).rotateZ(Math.PI / 2).translate(.075, .3, .08), DARK)]);
const forkGeo = () => { const b = []; for (let i = 0; i < 9; i++) { const x = -.17 + i * .0425; b.push(rod([x, .1, -.4], [x * 1.1, .29, -.42], .003, DARK, .003, 4), rod([x, .1, -.4], [x, .1, -.15], .003, DARK, .003, 4)); } for (const y of [.1, .2, .29]) b.push(rod([-.18, y, -.41], [.18, y, -.41], .005, DARK, .005, 4), rod([-.18, y, -.15], [-.18, y, -.41], .005, DARK, .005, 4), rod([.18, y, -.15], [.18, y, -.41], .005, DARK, .005, 4), rod([-.18, y, -.15], [.18, y, -.15], .005, DARK, .005, 4));
  for (const s of [-1, 1]) b.push(rod([0,.12,.016],[s*.12,.1,-.15],.011,DARK), rod([s*.058,-.46,-.15],[s*.12,.1,-.36],.007,ALU));
  return merge([...[-1, 1].flatMap(s => [rod([s * .055, -.08, -.04], [s * .058, -.46, -.15], .016, RED, .012), rod([s * .02, .26, .03], [s * .2, .29, .03], .013, ALU), rod([s * .2, .29, .03], [s * .3, .27, .1], .013, ALU), rod([s * .24, .282, .055], [s * .345, .262, .135], .02, DARK), rod([s * .25, .27, .02], [s * .34, .245, .075], .006, ALU, .004)]), box(.15, .03, .05, 0, -.08, -.04, RED), rod([0, .06, .01], [0, .27, .03], .017, ALU), rod([-.03, .26, .03], [.03, .26, .03], .024, ALU), box(.075, .055, .03, 0, .31, .0, '#24282a'), box(.06, .04, .004, 0, .312, .017, '#5a7d70'), tint(new THREE.SphereGeometry(.028, 12, 8, 0, 7, 0, 1.6).translate(.15, .3, .03), '#d6d8d8'), ball(.03, 0, .04, -.44, '#fff6dc', 1, 1, .7), tint(new THREE.TorusGeometry(R + .035, .026, 4, 16, 1.7).rotateY(-Math.PI / 2).rotateX(-.2).translate(0, -.46, -.15), RED), ...b]); };
/* The same bicycle in the 1990s look: eight-cornered wheels and square tubes. */
const plainWheel = () => merge([tint(new THREE.TorusGeometry(R - .025, .025, 3, 8).rotateY(Math.PI / 2), RUB), ...[0, 1, 2, 3].map(i => { const a = i * Math.PI / 4, y = Math.sin(a) * (R - .03), z = Math.cos(a) * (R - .03); return rod([0, -y, -z], [0, y, z], .007, ALU, .007, 3); })]);
const tube = (a, b, r, color) => rod(a, b, r, color, r, 4);
const plainFrame = () => merge([tube([0, .3, .08], [0, .72, -.41], .04, RED), tube([0, .42, .02], [0, .83, -.37], .03, RED), tube([0, .3, .08], [0, .78, .23], .035, RED), tube([0, .68, -.42], [0, .9, -.36], .04, RED),
  ...[-1, 1].flatMap(s => [tube([s * .055, .3, .1], [s * .06, .34, .5], .018, RED), tube([s * .04, .7, .2], [s * .06, .34, .5], .015, RED)]), box(.14, .07, .28, 0, .95, .27, DARK), box(.08, .05, .4, 0, .68, .5, RED), box(.03, .13, .36, .075, .32, .28, DARK)]);
const plainFork = () => merge([...[-1, 1].flatMap(s => [tube([s * .055, -.08, -.04], [s * .058, -.46, -.15], .022, RED), tube([s * .02, .26, .03], [s * .3, .27, .1], .018, ALU), tube([s * .24, .282, .055], [s * .345, .262, .135], .026, DARK)]),
  tube([0, .06, .01], [0, .27, .03], .024, ALU), box(.28, .12, .18, 0, .15, -.26, DARK)]);
let G; const geos = () => G ??= RETRO ? { wheel: plainWheel(), frame: plainFrame(), fork: plainFork() } : { wheel: wheelGeo(), frame: frameGeo(), fork: forkGeo() };
export const bikeMat = noSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .15 }));
/** Of the bikes in the docks alone, so that they can be taken away. */
export const dockedMat = bikeMat.clone();
export const parkedBike = () => { const g = geos(); return merge([g.frame, g.fork.clone().translate(0, .8, -.41), g.wheel.clone().translate(0, R, .5), g.wheel.clone().translate(0, R, -.56)]); };

export function ridingBike(){
  const g=geos();
  return [merge([g.frame,g.fork.clone().translate(0,.8,-.41)]),g.wheel,
    merge([box(.42,.43,.32,0,1.34,.4,'#148b85'),box(.43,.045,.33,0,1.24,.4,'#e6e4cc'),
      box(.44,.07,.34,0,1.54,.4,'#214745')])];
}
