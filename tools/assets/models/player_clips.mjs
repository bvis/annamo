/* How the player stands, walks and runs, from the Microsoft Rocketbox library (MIT):
     node tools/assets/models/player_clips.mjs ROCKETBOX   (needs three; ROCKETBOX is a copy of the library)
   Every clip becomes 32 moments of one stride, on the bones of the first person in people.json. A moment holds the turn of
   each of the 22 bones and the place of the hips, so that src/player/gait.js can mix clips. All strides begin at the same foot. */
import { load, THREE } from './fbx.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const [, , library] = process.argv, FRAMES = 32;
const CLIPS = { idle: 'static/f_idle_breathe_01', walk: 'xy/f_walk_fast_01', run: 'xy/f_run_neutral', sprint: 'xy/f_run_fast_01' };
const side = s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map(b => `Bip01_${s}_${b}`);
const BONES = ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head', ...side('L'), ...side('R')];
const people = new URL('../../../public/models/people.json', import.meta.url), out = new URL('../../../public/models/playerClips.json', import.meta.url);
const { name } = JSON.parse(readFileSync(people)).people[0];

const body = load(`${library}/Assets/Avatars/Adults/${name}/Export/${name}.fbx`), every = [];
body.traverse(o => { if (o.isBone) every.push(o); });
body.updateMatrixWorld(true);
const by = Object.fromEntries(every.map(b => [b.name, b])), root = by.Bip01;
const still = BONES.map(n => by[n].getWorldQuaternion(new THREE.Quaternion()).invert()), hip = root.position.y;
const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), back = turn.clone().invert();
// Every clip was recorded on one skeleton. Standing on it gives the size of this body in comparison.
let scale;
const result = { frames: FRAMES, clips: {} };

for (const [key, file] of Object.entries(CLIPS)) {
  const clip = load(`${library}/Assets/Animations/all_animations_max_motextr_${file}.max.fbx`).animations[0], T = clip.duration, tracks = {};
  for (const t of clip.tracks) { const [n, p] = t.name.split('.'); (tracks[n] ??= {})[p] = t.createInterpolant(); }
  const at = (n, p, t) => tracks[n]?.[p] && Array.from(tracks[n][p].evaluate(t));
  scale ??= hip / at('Bip01', 'position', 0)[1];
  const first = at('Bip01', 'position', 0), last = at('Bip01', 'position', T), k = scale;
  const turns = new Int16Array(FRAMES * 22 * 4), hips = [];
  const q = new THREE.Quaternion(), p = new THREE.Vector3();
  for (let f = 0; f < FRAMES; f++) {
    const u = f / FRAMES, t = u * T;
    for (const b of every) {
      if (/Finger|Eye|Mouth|Lip|lip|Jaw|Cheek|brow|Nose|Tongue|Caninus|Mass/.test(b.name)) continue;
      const v = at(b.name, 'quaternion', t); if (v) b.quaternion.fromArray(v);
    }
    // Leave out the way covered: the game moves the person.
    const v = at('Bip01', 'position', t);
    root.position.set((v[0] - first[0] - (last[0] - first[0]) * u) * k, v[1] * k, (v[2] - first[2] - (last[2] - first[2]) * u) * k);
    body.updateMatrixWorld(true);
    BONES.forEach((n, i) => {
      by[n].getWorldQuaternion(q).multiply(still[i]).premultiply(turn).multiply(back).normalize();
      turns.set([q.x, q.y, q.z, q.w].map(x => Math.round(x * 32767)), (f * 22 + i) * 4);
    });
    p.setFromMatrixPosition(by.Bip01_Pelvis.matrixWorld).multiplyScalar(.01).applyQuaternion(turn);
    hips.push(...p.toArray().map(x => +x.toFixed(4)));
  }
  const stride = Math.hypot(last[0] - first[0], last[2] - first[2]) * k * .01;
  result.clips[key] = { stride: +(key === 'idle' ? 0 : stride).toFixed(3), time: +T.toFixed(3), hips, turns: Buffer.from(turns.buffer).toString('base64') };
  console.log(key, 'stride', stride.toFixed(2), 'speed', (stride / T).toFixed(2), 'scale', k.toFixed(3));
}
writeFileSync(out, JSON.stringify(result));
