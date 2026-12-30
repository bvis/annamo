import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ragdoll} from '../src/player/ragdoll.js';
import {Gait,readClips} from '../src/player/gait.js';

const read=f=>JSON.parse(readFileSync('public/models/'+f));
const clips=readClips(read('playerClips.json')), joints=read('people.json').people[0].joints;

function thrown(v,walls) {
  const g=new Gait(clips,joints); g.pose();
  const doll=new Ragdoll(joints,g.places,g.turns,v), how={floor:()=>0,walls,yaw:0};
  let worst=0, low=9, seconds=0, last;
  while(!doll.done && seconds<10) {
    doll.step(1/60,how); seconds+=1/60;
    for(let j=1;j<22;j++) if(doll.places[j].y<low) { low=doll.places[j].y; globalThis.L=[j,seconds,!!doll.up]; }
    for(const j of [8,9,11,12,16,17,19,20]) worst=Math.max(worst,Math.abs(doll.places[j].distanceTo(doll.places[j-1])-g.joints[j].distanceTo(g.joints[j-1])));
    if(last) doll.places.forEach((p,j)=>assert.ok(p.distanceTo(last[j])<.7,`joint ${j} jumps at ${seconds.toFixed(2)} s`));
    last=doll.places.map(p=>p.clone());
  }
  return {doll,worst,low,seconds,g};
}

test('a thrown body flies on, lies down and stands up again without stretching or sinking',()=>{
  const {doll,worst,low,seconds,g}=thrown([0,0,-6]);
  assert.ok(doll.done && seconds>2 && seconds<6,`up after ${seconds} s`);
  assert.ok(doll.at.z<-1.5,`flew ${-doll.at.z} m`);
  if(process.env.SHOW) console.log(low,L); assert.ok(worst<1e-6,`a bone is ${worst} m off`); assert.ok(low>-.12,`a joint ${low} m under the street`);
  assert.ok(Math.abs(doll.places[0].y-g.places[0].y)<.05 && doll.places[5].y>1.4,'standing again');
});
test('a wall stops it',()=>{
  const wall=(p,r)=>{ if(p.z>=-1+r) return false; p.z=-1+r; return true; };
  const {doll}=thrown([0,0,-8],wall);
  assert.ok(doll.at.z>-1);
});
