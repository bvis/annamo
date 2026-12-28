import test from 'node:test';
import assert from 'node:assert/strict';
import {arrival} from '../src/player/arrival.js';

const block=(x,z,w,d,y)=>({y,ring:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]]});
// A street 20 m wide running north, with houses of 25 m on both sides on a slope.
const land=(x,z)=>30-z*.03;
const roofs=[];
for(let z=-700;z<700;z+=40) for(const x of [-60,-35,-10-0,10,35,60])
  roofs.push(block(x<0?x-15:x,z,x<0?15:20,36,land(x,z)+25));

for(const [name,yaw,at] of [['along the street',0,[0,5]],['facing a wall',Math.PI/2,[0,5]],['by a wall',0,[8.4,5]]])
  test('the flight comes down clear of roofs and ground, '+name,()=>{
    for(let a=0;a<6.28;a+=.5) {
      const from=[Math.sin(a)*650,land(0,0)+300,-Math.cos(a)*650];
      const to=[at[0],land(...at)+1.4,at[1]], path=arrival(from,to,yaw,roofs,land);
      let last=path(0), drop=0;
      assert.ok(Math.hypot(...last.map((v,i)=>v-from[i]))<1e-6);
      for(let i=1;i<=420;i++) { // seven seconds at sixty frames
        const t=i/420, p=path(t*t*t*(t*(t*6-15)+10));
        assert.ok(p[1]>land(p[0],p[2])+.9,`under the ground at ${i}`);
        for(const r of roofs) {
          const [[x0,z0],,[x1,z1]]=r.ring;
          if(p[0]>x0 && p[0]<x1 && p[2]>z0 && p[2]<z1) assert.ok(p[1]>r.y+3,`through a roof at ${i}`);
        }
        drop=Math.max(drop,last[1]-p[1]);
        last=p;
      }
      assert.ok(drop<1.75,`falls ${drop} m in one frame`);
      assert.ok(Math.hypot(...last.map((v,i)=>v-to[i]))<1e-6,'lands beside the rider');
    }
  });
