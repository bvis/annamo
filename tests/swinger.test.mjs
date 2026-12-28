import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readClips} from '../src/player/gait.js';
import {BlockMap} from '../src/buildings/blocks.js';
import {Swing} from '../src/player/swing.js';
import * as THREE from 'three';
import {Swinger} from '../src/player/swinger.js';
import {SWINGER as RAGNO} from '../cities/roma/ragno.js';

const read=f=>JSON.parse(readFileSync('public/models/'+f)), deg=180/Math.PI;
const crowd={clips:readClips(read('playerClips.json')),list:[{joints:read('people.json').people[0].joints,lods:[new THREE.BoxGeometry()]}]};

/** Runs, climbs, swings, falls, pushes and lands for four minutes, and looks at every bone in every frame. */
test('no bone stretches and no foot folds, whatever Aranya does',()=>{
  const m=new BlockMap(), box=(a,b,c,d)=>[[a,b,c,b,c,d,a,d]]; for(let i=-1;i<40;i++) for(const s of [-1,1]) m.add(box(s<0?-60:10,-i*40-34,s<0?-10:60,-i*40),-6,18+(i*7+s+9)%5*1.5);
  const s=new Swing({ground:()=>0,near:(...a)=>m.near(...a)}); s.place(0,0,0,0); const body=new Swinger(new THREE.Group(),crowd), eye=new THREE.Vector3(0,5,9), {joints,turns,places}=body.gait;
  let seed=11; const r=()=>(seed=(seed*16807)%2147483647)/2147483647; let q={}, wall=0, air=0, worst={bone:0,ankle:0,toe:0,snap:0}, before; const rel=(a,b)=>a.clone().invert().multiply(b), one=new THREE.Quaternion();
  for(let i=0;i<60*240;i++) {
    if(i%1500===0) s.place(8,0,s.p[2],Math.PI/2); // now and then at the foot of a wall
    if(i%30===0) { const calm=i%1500<600; q={go:r()<.85?1:0,pace:r(),turn:r()<.6?0:r()*2-1,hold:!calm && r()<.45,haul:r()<.2,zip:!calm && r()<.08,push:!calm && r()<.1}; }; s.step(1/60,q); q.zip=q.push=false; s.events.length=0;
    if(s.wall) wall++; else if(!s.ground) air++;
    body.update({x:s.p[0],y:s.feet,z:s.p[2],yaw:s.yaw},1/60,s,eye,false);
    const now=[];
    for(const hip of [10,18]) {
      for(let j=hip;j<hip+3;j++) worst.bone=Math.max(worst.bone,Math.abs(places[j].distanceTo(places[j+1])-joints[j].distanceTo(joints[j+1])));
      const ankle=rel(turns[hip+1],turns[hip+2]), toe=rel(turns[hip+2],turns[hip+3]); now.push(ankle,toe);
      if(!s.ground && body.air>.95 || body.climb>.95) { worst.ankle=Math.max(worst.ankle,ankle.angleTo(one)*deg); worst.toe=Math.max(worst.toe,toe.angleTo(one)*deg); }
    }
    if(before) now.forEach((t,k)=>{ const a=t.angleTo(before[k])*deg; if(a>worst.snap){ worst.snap=a; worst.at=[i,k,s.ground,!!s.wall,s.lines.length,body.crouch,body.climb,body.air,body.sprint,s.speed].map(v=>typeof v==='number'?+v.toFixed(2):v).join(' '); } }); before=now;
  }
  if(process.env.SHOW) console.log(worst,{wall:wall/60,air:air/60});
  assert.ok(wall>600 && air>600); assert.ok(worst.bone<1e-3,`a bone is ${worst.bone} m off`); assert.ok(worst.ankle<50,`an ankle at ${worst.ankle}°`); assert.ok(worst.toe<45,`toes at ${worst.toe}°`); assert.ok(worst.snap<25,`a foot jumps by ${worst.snap}° in one frame`);
});

test('Ragno is one of the people in the street, dressed without a hole or a loose thread',()=>{
  const bytes=(s,T)=>new T(Uint8Array.from(Buffer.from(s,'base64')).buffer), p=read('people.json').people.find(p=>p.name===RAGNO.body), l=p.lods[0], g=new THREE.BufferGeometry();
  const put=(name,a,n,norm)=>g.setAttribute(name,new THREE.BufferAttribute(a,n,norm));
  put('position',Float32Array.from(bytes(l.p,Int16Array),v=>v/12000),3); put('normal',bytes(l.v,Int8Array),4,true); put('uv',bytes(l.u,Uint16Array),2,true); put('skinIndex',bytes(l.b,Uint8Array),4); put('skinWeight',bytes(l.a,Uint8Array),4,true); g.setIndex(new THREE.BufferAttribute(bytes(l.i,Uint16Array),1));
  const o=RAGNO.geometry({lods:[g]}), a=o.attributes, n=a.position.count; o.computeBoundingBox();
  for(const k in a) { assert.equal(a[k].count,n,k); assert.ok(a[k].array.every(Number.isFinite),k); }
  assert.ok(Math.max(...o.index.array)<n); assert.ok(o.boundingBox.min.y>-.01 && o.boundingBox.max.y<1.9);
  for(let i=0;i<n;i++) { let sum=0; for(let k=0;k<4;k++) { sum+=a.skinWeight.getComponent(i,k); assert.ok(a.skinIndex.getComponent(i,k)<p.joints.length); } assert.ok(Math.abs(sum-1)<.02,`corner ${i} hangs by ${sum}`); }
  const front=y=>{ let z=0; for(let i=0;i<g.attributes.position.count;i++) if(Math.abs(a.aRest.getY(i)-y)<.04 && Math.abs(a.aRest.getX(i))<.1) z=Math.min(z,a.position.getZ(i)); return z; };
  assert.ok(front(1.03)<front(1.35)-.08,'he has a belly');
});
