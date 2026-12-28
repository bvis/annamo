import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chase} from '../src/people/chase.js';

const walker=()=>({x:0,z:-5,tone:1,ph:0});
const bike={x:0,z:0,h:0,yaw:0};
const open={out(){}};
test('nearby pedestrian pursues, recoils once, recovers and leaves rider unharmed',()=>{
  const q=walker(), rider={...bike};
  let hits=0;
  const step=()=>chase(q,rider,.02,open,()=>hits++);
  for(let i=0;i<60;i++) step();
  assert.equal(hits,1);
  assert.ok(q.lift>0);
  for(let i=0;i<25;i++) step();
  assert.ok(q.z < -3);
  assert.equal(hits,1);
  assert.deepEqual(rider,bike);
  for(let i=0;i<100;i++) step();
  assert.equal(hits,2);
});
test('pursuit respects walls and releases distant walkers',()=>{
  const q=walker(), wall={out(p){p.z=Math.min(-2,p.z)}};
  for(let i=0;i<100;i++) chase(q,bike,.03,wall,assert.fail);
  assert.equal(q.z,-2);
  assert.equal(chase(q,{...bike,x:70},.02,open,assert.fail),false);
  assert.equal(q.hunt,false);
});
test('jumping avoids impact even on exact overlap',()=>{
  const q={...walker(),z:0};
  chase(q,{...bike,h:1.6},.016,open,assert.fail);
  assert.ok(Number.isFinite(q.x+q.z+q.yaw));
});

import {readFileSync} from 'node:fs';
import {reachTable} from '../src/people/reach.js';
test('every reaching pose preserves the shoulder pivot and arm length',()=>{
  const {people,frames,table}=JSON.parse(readFileSync('public/models/people.json'));
  const src=new Float32Array(Uint8Array.from(Buffer.from(table,'base64')).buffer);
  const poses=reachTable(src,people,frames);
  assert.deepEqual(poses.subarray(0,src.length),src);
  for(let w=0;w<people.length-1;w++) for(let f=0;f<frames;f++) for(const j of [7,15]){
    function point(b,offset){
      const p=people[w].joints[b];
      return [0,1,2].map(r=>{
        const i=offset+((w*frames+f)*22+b)*12+r*4;
        return p[0]*poses[i]+p[1]*poses[i+1]+p[2]*poses[i+2]+poses[i+3];
      });
    }
    const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    const a=point(j,0),b=point(j,src.length),hand=point(j+2,src.length);
    assert.ok(distance(a,b)<.00001);
    assert.ok(Math.abs(distance(a,point(j+2,0))-distance(b,hand))<.00001);
    assert.ok(hand[2]<b[2]-.2);
  }
});
