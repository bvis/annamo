import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {crossings,progress,lane} from '../src/shared/streets.js';
import {bend,streetPoses,variants,POSE_COUNT,WAIT_UMBRELLA,UMBRELLA,poseRow} from '../src/people/poses.js';
import {grip} from '../src/people/umbrella.js';

test('zebra crossings wait through vehicle green and clear on red',()=>{
  const bars=Array.from({length:18},(_,i)=>[i,-2,i,2]);
  assert.equal(crossings(bars,[[0,0,.7,1]]).length,0);
  const [p]=crossings(bars,[[0,0,.7,2]]);
  assert.equal(p.start,16);
  for(const [time,u] of [[15,0],[32,1],[49,1],[66,0],[68,0]])
    assert.equal(progress(time,p.start,p.L),u);
  assert.ok(progress(24,p.start,p.L)>.4);
});
test('joint solver and crowd texture match the bundled skeletons',()=>{
  const a=new Vector3(), b=new Vector3(0,-.7,0);
  const m=bend(a,b,new Vector3(0,0,-1),.43,.44);
  assert.ok(Math.abs(a.distanceTo(m)-.43)<1e-6 && Math.abs(b.distanceTo(m)-.44)<1e-6);
  const {people,frames}=JSON.parse(readFileSync('public/models/people.json'));
  const poses=streetPoses(new Float32Array(),people,frames);
  assert.equal(poses.length,POSE_COUNT*variants*frames*22*12);
  assert.ok(poses.every(Number.isFinite));
  // WAIT_UMBRELLA places the right hand at the umbrella grip without stretching arm bones.
  const crowdCount=people.length-1;
  assert.equal(poseRow(UMBRELLA,0,crowdCount),2*(crowdCount+1)+POSE_COUNT*variants);
  assert.equal(poseRow(WAIT_UMBRELLA,0,crowdCount),2*(crowdCount+1)+WAIT_UMBRELLA*variants);
  for(let w=0;w<variants;w++){
    const J=people[w].joints.map(v=>new Vector3(...v));
    const at=((WAIT_UMBRELLA*variants+w)*frames)*22*12;
    const joint=j=>{ const o=at+j*12, p=J[j]; return new Vector3(...[0,4,8].map(r=>poses[o+r]*p.x+poses[o+r+1]*p.y+poses[o+r+2]*p.z+poses[o+r+3])); };
    const [s,e,h]=[15,16,17].map(joint);
    assert.ok(Math.abs(s.distanceTo(e)-J[15].distanceTo(J[16]))<.004);
    assert.ok(Math.abs(e.distanceTo(h)-J[16].distanceTo(J[17]))<.004);
    assert.ok(h.distanceTo(grip(people[w].joints))<.02);
  }
});

test('central Barcelona tiles contain usable lanes and signalled crossings',()=>{
  let riders=0,walks=0;
  const decode=line=>{
    const xy=[0,0];
    return line.map((v,i)=>(xy[i%2]+=v*.1));
  };
  for(const name of ['0_0','0_-1','-1_0','-1_-1']){
    const tile=JSON.parse(readFileSync('public/world/'+name+'.json'))[name];
    const signals=tile.things.signal.map(([x,z,...rest])=>[x*.1,z*.1,...rest]);
    const paths=crossings(tile.bars.map(decode),signals);
    for(const p of paths) assert.ok(p.L/1.36+.6<18);
    walks+=paths.length;
    riders+=tile.cycle.map(decode).map(lane).filter(Boolean).length;
  }
  assert.ok(walks>0 && riders>0);
});

import {DODGE,SIT} from '../src/people/poses.js';

test('bench wrists rest near the thighs and every walker has a landing pose',()=>{
  const {people,frames}=JSON.parse(readFileSync('public/models/people.json'));
  const poses=streetPoses(new Float32Array(),people,frames);
  const jump=streetPoses(new Float32Array(),people,frames,true);
  const count=people.length-1;
  assert.equal(jump.length,count*frames*264);
  assert.ok(jump.every(Number.isFinite));
  function height(data,w,f,j){
    const o=(w*frames+f)*264+12*j+4;
    return people[w].joints[j].reduce((v,x,i)=>v+x*data[o+i],data[o+3]);
  }
  for(let w=0;w<count;w++){
    assert.equal(poseRow(DODGE,w,count),poseRow(UMBRELLA,w,count)+count);
    assert.ok(height(jump,w,4,0)<height(jump,w,0,0)-.09);
    assert.ok(height(jump,w,23,0)<height(jump,w,31,0)-.09);
    if(w<variants) for(const j of [9,17]){
      const wrist=height(poses,SIT*variants+w,0,j);
      assert.ok(wrist>.59 && wrist<.68);
    }
  }
});
