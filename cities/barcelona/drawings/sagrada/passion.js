import { THREE, hash, lerp } from '../../../../src/shared/util.js';
import { V, faces, loft, ring, boxG, barG, lancet, slab, lettering } from './kit.js';
import { figure } from './towers.js';
/* The front of the Passion, towards +z: bare and angular. Six leaning columns like bones hold a gable, a row of eighteen thinner
   ones stands on it, and Subirachs' figures are cut in flat planes. */
const PALE = '#cdb18b', BONE = '#e6dccb', FIG = '#d9c4a0';
export function passion(K, z0) {
  // the wall behind the porch, and its doors
  K.at(0, 0, z0 + 2.4, 0, () => {
    const doors = [lancet(3.4, 0, 7, 10, -13), lancet(5.6, 0, 9, 13), lancet(3.4, 0, 7, 10, 13)];
    K.add('stone', slab([[-19, -.5], [19, -.5], [19, 26], [0, 31], [-19, 26]], doors.map(d => d.map(([x, y]) => [x, Math.max(0, y)])), 2.2).translate(0, 0, 1.8), PALE);
    for (const [x, w, h] of [[-13, 3.4, 10], [0, 5.6, 13], [13, 3.4, 10]]) {
      K.add('plain', boxG(w, h, .2, x, h / 2, .1), '#4c5a4a');
      for (let y = 1; y < h - 3; y += .55) K.add('gold', boxG(w - .7, .14, .08, x + (hash(y, x) - .5) * .3, y, .24), '#8d7c4e', true);
    }
    // figures in three rows, rising from the left and back again
    const group = (x, y, n, h, yaw = 0) => { K.add('stone', boxG(n * h * .42 + .8, .5, 2, x, y - .25, 2.6), PALE); for (let i = 0; i < n; i++) figure(K, x + (i - (n - 1) / 2) * h * .42, y, 2.8 + (i % 2) * .3, h * (.85 + hash(i, x) * .3), FIG, yaw + (hash(x, i) - .5) * .9, { angular: true }); };
    for (const [x, y, n] of [[-13, 11.5, 3], [-6, 3.2, 4], [6, 3.2, 3], [13, 11.5, 2], [-6.5, 14, 3], [6.5, 14, 4]]) group(x, y, n, 4.1);
    group(0, 17.5, 2, 4.6);
    // the crucified, and the column of the flogging
    K.add('plain', boxG(.6, 8, .6, 0, 24.5, 3.4), '#7a5a3c'); K.add('plain', boxG(5.4, .7, .7, 0, 27.3, 3.6), '#8d3a2a'); figure(K, 0, 22.5, 3.9, 4.6, '#e8d8ba', 0, { angular: true });
    for (let k = 0; k < 3; k++) K.add('stone', boxG(1.5 - k * .2, 2, 1.5 - k * .2, (k - 1) * .2, 1 + k * 2.05, 5.4), BONE);
    // the square of numbers, the veil, the lattice window
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K.add('stone', boxG(.42, .42, .25, 8.4 + i * .5, 7.4 + j * .5, 2.1), BONE, true);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) K.add('dark', boxG(.55, .55, .2, 16.2 + i * .75 - 1, 4 + j * .75, 1.92), '#2c2218', true);
  });
  // six great bones, leaning in
  for (const x of [-18, -11, -4, 4, 11, 18]) {
    const top = V(x * .9, 20.6 + (19 - Math.abs(x)) * .42, z0 + 8.6), foot = V(x * 1.16, 0, z0 + 14);
    const prof = [[0, 1.5], [.12, .95], [.5, .7], [.82, .9], [1, 1.9]];
    K.add('stone', loft(prof.map(([t, r]) => { const c = V().lerpVectors(foot, top, t); return ring(c.x, c.y, c.z, r, 6, Math.PI / 6, .75); })), PALE);
  }
  // the gable they hold, then its eighteen columns and the crest of white stones
  const roof = x => 31.5 - Math.abs(x) * .46;
  K.add('stone', slab([[-22, roof(22) - 1.4], [0, roof(0) - 1.4], [22, roof(22) - 1.4], [22, roof(22)], [0, roof(0)], [-22, roof(22)]], [], 10).translate(0, 0, z0 + 12), '#bd9f79');
  K.add('stone', slab([[-22.4, roof(22.4)], [0, roof(0)], [22.4, roof(22.4)], [22.4, roof(22.4) + .5], [0, roof(0) + .5], [-22.4, roof(22.4) + .5]], [], 11).translate(0, 0, z0 + 12.5), '#8f867a');
  const high = x => 7.6 - Math.abs(x) * .13;
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * 2.25, y0 = roof(x) + .4, h = high(x);
    K.add('stone', loft([[0, .62], [.2, .3], [.5, .22], [.8, .32], [1, .75]].map(([t, r]) => ring(x, y0 + t * h, z0 + 11.4, r, 7))), BONE);
  }
  for (let x = -20.4; x <= 20.5; x += 1.36) {
    const y = roof(x) + high(x) + .55;
    K.add('stone', boxG(1.2, 1.1, 1.3, x, y + .2, z0 + 11.4), BONE);
    K.add('stone', new THREE.ConeGeometry(.82, 1.1, 4).rotateY(Math.PI / 4).translate(x, y + 1.3, z0 + 11.4), BONE);
  }
  for (const s of [-1, 1]) K.sign(lettering(s < 0 ? 'IESUS NAZARENUS' : 'REX IUDAEORUM', { back: null, ink: '#6d5232' }), 20, 1.3, s * 10.4, roof(10.4) + high(10.4) + .72, z0 + 12.12, 0, -s * Math.atan(.59));
  const peak = roof(0) + high(0) + 1.6;
  K.add('stone', boxG(.7, 7, .7, 0, peak + 3.2, z0 + 11.4), BONE); K.add('stone', boxG(4.4, .7, .7, 0, peak + 4.6, z0 + 11.4), BONE);
  for (const s of [-1, 1]) figure(K, s * 2.2, peak - .4, z0 + 11.4, 2.6, BONE, -s * .6, { wings: true });
  // the one who goes up, on a bridge between the middle towers
  K.add('stone', slab([[-4.6, 59], [4.6, 59], [3, 57], [-3, 57]], [], 2.4).translate(0, 0, z0 + 2.6), '#d2bd98');
  figure(K, 0, 59, z0 + 2.2, 5, '#d9a93e', 0, { angular: false });
}

