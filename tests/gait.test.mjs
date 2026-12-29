import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Gait,readClips,mix,strideAt} from '../src/player/gait.js';
import {grip} from '../src/people/umbrella.js';

const read=f=>JSON.parse(readFileSync('public/models/'+f));
const data=read('playerClips.json'), joints=read('people.json').people[0].joints;
const TOES=[13,21], dt=1/60;
const walker=()=>new Gait(readClips(data),joints);
/** Moves for some seconds and calls back with the place of every joint on the ground. */
function go(g,seconds,how,see=()=>{}) {
  for(let i=0;i<seconds/dt;i++) {
    g.at=(g.at??0)+(how.v??0)*dt;
    g.step(dt,how); g.pose(how.grip);
    see(g.places.map(p=>new Vector3(p.x,p.y,p.z-g.at)));
  }
}

test('the shares of the movements always add up and the stride grows with speed',()=>{
  let before=0;
  for(let v=0;v<=5;v+=.05) {
    assert.ok(Math.abs(mix(v).reduce((a,b)=>a+b)-1)<1e-9);
    const s=strideAt(v); assert.ok(s>=before-1e-9 && s>.3); before=s;
  }
  assert.equal(mix(0)[0],1);
  assert.ok(mix(1.55)[1]>.99);
});
test('strides in the code match the recorded ones',()=>{
  assert.deepEqual(Object.values(data.clips).map(c=>+c.stride.toFixed(2)),[0,1.59,2.64,3.78]);
});
test('a foot on the ground stays where it is, walking and running',()=>{
  for(const [v,most] of [[1.55,.1],[-1.55,.1],[3,.16],[5,.16]]) {
    const g=walker(); go(g,1.5,{v});
    let slid=0, time=0, low=9, last; const seen=[];
    go(g,3,{v},p=>seen.push(TOES.map(j=>p[j])));
    for(const p of seen) low=Math.min(low,p[0].y,p[1].y);
    for(const p of seen) { if(last) for(const k of [0,1]) if(p[k].y<low+.006 && last[k].y<low+.006) { slid+=Math.hypot(p[k].x-last[k].x,p[k].z-last[k].z); time+=dt; } last=p; }
    const share=slid/time/Math.abs(v);
    if(process.env.SHOW) console.log(v,share,low,time);
    assert.ok(time>.05 && share<most,`at ${v} m/s the foot slides at ${share.toFixed(2)} of the speed`);
    assert.ok(low>-.03 && low<.04,`lowest toe at ${low}`);
  }
});
test('nothing jumps when starting, running, hopping, turning and stopping',()=>{
  const g=walker(); let last, worst=0;
  const see=()=>{ const now=g.places.map(p=>p.clone()); if(last) now.forEach((p,i)=>worst=Math.max(worst,p.distanceTo(last[i])/dt)); last=now; };
  for(const how of [{v:0},{v:1.55},{v:5},{v:5,air:true},{v:5,rate:2.35},{v:0},{v:0,rate:-2.35},{v:-1.55},{v:0,umbrella:true,grip:grip(joints)},{v:0,grip:grip(joints)}]) go(g,.9,how,see);
  if(process.env.SHOW) console.log('fastest joint',worst);
  assert.ok(worst<13,`a joint moved at ${worst.toFixed(1)} m/s`);
});
test('standing is still, turning on the spot takes steps, and the hand reaches the umbrella',()=>{
  const g=walker(), reach=j=>{ let a=9,b=-9; return [p=>{a=Math.min(a,p[j].z);b=Math.max(b,p[j].z);},()=>b-a]; };
  let [see,span]=reach(13); go(g,2,{},see); assert.ok(span()<.03);
  [see,span]=reach(13); go(g,2,{rate:2.35},see); if(process.env.SHOW) console.log('turn',span()); assert.ok(span()>.12);
  go(g,2,{umbrella:true,grip:grip(joints)});
  assert.ok(g.places[17].distanceTo(grip(joints))<.03);
});
